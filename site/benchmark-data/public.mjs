import { metrics } from './compare.mjs';
import { recordId } from './schema.mjs';

export function benchmarkDownloads(records, comparisons, origin) {
  const directory = origin + '/typesafeai-benchmark/';
  const snapshots = records.map(publicSnapshot).sort(byModelAndRun);
  const latest = new Map();
  for (const snapshot of snapshots) {
    if (!latest.has(snapshot.model)) latest.set(snapshot.model, snapshot);
  }

  const index = {
    schemaVersion: 1,
    guide: directory,
    models: [...latest.values()].map(({ model, id }) => ({
      model,
      snapshot: id,
      url: directory + model + '.json',
    })),
    snapshots: snapshots.map(({ recipes, tickets, ...summary }) => ({
      ...summary,
      recipeCount: recipes.length,
      url: directory + summary.id + '.json',
    })),
    comparisons: comparisons.map(({ id, before, after, split, scoringRevision }) => ({
      id,
      before,
      after,
      split,
      scoringRevision,
      url: directory + id + '.json',
      changes: directory + id + '.changes.json',
    })),
  };
  return { index, snapshots, latest };
}

function byModelAndRun(first, second) {
  return (
    second.model.localeCompare(first.model, 'en', { numeric: true }) ||
    Number(second.scope === 'catalog') - Number(first.scope === 'catalog') ||
    Number(second.source === 'pinned') - Number(first.source === 'pinned') ||
    second.date.localeCompare(first.date)
  );
}

function publicSnapshot(record) {
  const { source, version, split, scoringRevision, excluded, recipes, tickets } = record;
  return {
    schemaVersion: 1,
    id: recordId(record),
    ...version,
    source,
    scope: record.scope ?? 'subset',
    split,
    scoringRevision,
    excluded,
    totals: metrics(recipes.flatMap(({ outcomes }) => outcomes)),
    recipes: recipes.map(({ outcomes, ...identity }) => ({ ...identity, ...metrics(outcomes) })),
    tickets,
  };
}
