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

export function recipeBenchmarks(records) {
  const newestFirst = records
    .filter((record) => record.source === 'pinned' && record.scope === 'catalog')
    .sort(
      (a, b) =>
        b.version.date.localeCompare(a.version.date) || recordId(a).localeCompare(recordId(b)),
    );
  const groups = new Map();
  for (const record of newestFirst) {
    for (const recipe of record.recipes) {
      if (!groups.has(recipe.id))
        groups.set(recipe.id, { recipe, revision: record.scoringRevision, rows: new Map() });
      const { recipe: latest, revision, rows } = groups.get(recipe.id);
      const { model, date } = record.version;
      if (rows.has(model) || revision !== record.scoringRevision) continue;
      if (sameExperiment(latest, recipe)) rows.set(model, modelAccuracy(model, date, recipe));
    }
  }

  const tables = new Map();
  for (const [id, { rows }] of groups) {
    const ordered = [...rows.values()].sort((a, b) =>
      a.model.localeCompare(b.model, 'en', { numeric: true }),
    );
    tables.set(id, ordered);
  }
  return tables;
}

function modelAccuracy(model, date, recipe) {
  const { correct, ready, wrongReady } = counts(recipe.outcomes);
  const cases = recipe.outcomes.length;
  return {
    model,
    date,
    cases,
    accuracy: correct / cases,
    readyAccuracy: ready ? (ready - wrongReady) / ready : null,
    reviewRate: (cases - ready) / cases,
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
