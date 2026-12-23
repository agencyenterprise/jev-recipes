import { comparisonId, recordId } from './schema.mjs';

export function compareModels(first, second) {
  if (
    recordId(first) === recordId(second) ||
    first.source !== second.source ||
    first.split !== second.split ||
    first.scoringRevision !== second.scoringRevision
  )
    return null;
  const before = new Map(first.recipes.map((recipe) => [recipe.id, recipe]));
  const after = new Map(second.recipes.map((recipe) => [recipe.id, recipe]));
  const ids = new Set([...before.keys(), ...after.keys(), ...first.excluded, ...second.excluded]);
  const excluded = [];
  const recipes = [];
  for (const id of [...ids].sort()) {
    const baseline = before.get(id);
    const candidate = after.get(id);
    if (sameExperiment(baseline, candidate)) recipes.push(compareRecipe(baseline, candidate));
    else excluded.push(id);
  }
  if (!recipes.length) return null;
  return {
    id: comparisonId(first.source, first.version, second.version),
    before: first.version,
    after: second.version,
    split: first.split,
    scoringRevision: first.scoringRevision,
    excluded,
    recipes,
    tickets: recipes.some((recipe) => recipe.id === 'route-many')
      ? compareTickets(first, second)
      : [],
  };
}

function sameExperiment(before, after) {
  return (
    before &&
    after &&
    before.outcomes.length === after.outcomes.length &&
    before.recipeFingerprint === after.recipeFingerprint &&
    before.datasetFingerprint === after.datasetFingerprint &&
    before.inputFingerprint === after.inputFingerprint &&
    before.answerKeyFingerprint === after.answerKeyFingerprint &&
    before.policyFingerprint === after.policyFingerprint
  );
}

function compareRecipe(first, second) {
  const before = first.outcomes;
  const after = second.outcomes;
  const changes = { gains: 0, losses: 0, becameReady: 0, becameReview: 0 };
  for (const [index, initial] of before.entries()) {
    const final = after[index];
    if (initial === final || initial === 'failed' || final === 'failed') continue;
    if (isCorrect(initial) !== isCorrect(final)) changes[isCorrect(final) ? 'gains' : 'losses']++;
    if (isReady(initial) !== isReady(final))
      changes[isReady(final) ? 'becameReady' : 'becameReview']++;
  }
  return {
    id: first.id,
    cases: before.length,
    before: counts(before),
    after: counts(after),
    ...changes,
  };
}

function counts(outcomes) {
  return {
    correct: outcomes.filter(isCorrect).length,
    ready: outcomes.filter(isReady).length,
    wrongReady: outcomes.filter((result) => result === 'wrong-ready').length,
    failed: outcomes.filter((result) => result === 'failed').length,
  };
}

function isCorrect(result) {
  return result.startsWith('correct-');
}

function isReady(result) {
  return result.endsWith('-ready');
}

function compareTickets(first, second) {
  const thresholds = new Map(second.tickets.map(({ cutoff, counts }) => [cutoff, counts]));
  const matches = [];
  for (const { cutoff, counts: before } of first.tickets) {
    const after = thresholds.get(cutoff);
    if (!after || before.ready + before.review !== after.ready + after.review) continue;
    matches.push({ cutoff, before, after });
  }
  return matches;
}
