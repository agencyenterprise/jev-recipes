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
  const { cases, accuracy, readyAccuracy, reviewRate } = metrics(recipe.outcomes);
  return { model, date, cases, accuracy, readyAccuracy, reviewRate };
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
  const changes = { gains: 0, losses: 0, becameReady: 0, becameReview: 0 };
  for (const { before, after, change } of changedCases(first, second)) {
    if (change === 'gained') changes.gains++;
    if (change === 'lost') changes.losses++;
    if (isReady(before) !== isReady(after))
      changes[isReady(after) ? 'becameReady' : 'becameReview']++;
  }
  return {
    id: first.id,
    cases: first.outcomes.length,
    before: counts(first.outcomes),
    after: counts(second.outcomes),
    ...changes,
  };
}

export function* changedCases(first, second) {
  for (const [index, before] of first.outcomes.entries()) {
    const after = second.outcomes[index];
    if (before === after || before === 'failed' || after === 'failed') continue;
    yield { number: index + 1, before, after, change: outcomeChange(before, after) };
  }
}

function outcomeChange(before, after) {
  if (isCorrect(before) === isCorrect(after)) return 'readiness';
  return isCorrect(after) ? 'gained' : 'lost';
}

export function metrics(outcomes) {
  const cases = outcomes.length;
  const { correct, ready, wrongReady, failed } = counts(outcomes);
  const review = cases - ready - failed;
  return {
    cases,
    correct,
    accuracy: correct / cases,
    ready,
    readyAccuracy: ready ? (ready - wrongReady) / ready : null,
    wrongReady,
    review,
    reviewRate: review / cases,
    failed,
  };
}

function counts(outcomes) {
  const total = { correct: 0, ready: 0, wrongReady: 0, failed: 0 };
  for (const outcome of outcomes) {
    if (isCorrect(outcome)) total.correct++;
    if (isReady(outcome)) total.ready++;
    if (outcome === 'wrong-ready') total.wrongReady++;
    if (outcome === 'failed') total.failed++;
  }
  return total;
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
