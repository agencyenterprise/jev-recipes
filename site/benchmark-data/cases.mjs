import { developmentCases } from '../development-cases.mjs';
import { changedCases } from './compare.mjs';
import { recordId } from './schema.mjs';

export async function caseChanges(comparison, records) {
  const { id, before, after } = comparison;
  const source = id.startsWith('pinned-') ? 'pinned' : 'historical';
  const baseline = recipesById(records, source, before);
  const candidate = recipesById(records, source, after);
  const recipes = [];
  for (const recipe of comparison.recipes) {
    const first = baseline.get(recipe.id);
    const changes = [...changedCases(first, candidate.get(recipe.id))];
    if (!changes.length) continue;
    const ids = await matchingCaseIds(first);
    if (ids) {
      for (const entry of changes) entry.id = ids[entry.number - 1];
    }
    recipes.push({ id: recipe.id, changes });
  }
  return { id, before, after, recipes };
}

function recipesById(records, source, version) {
  const id = recordId({ source, version });
  const record = records.find((record) => recordId(record) === id);
  return new Map(record.recipes.map((recipe) => [recipe.id, recipe]));
}

async function matchingCaseIds({ id, datasetFingerprint, outcomes }) {
  const dataset = await developmentCases(id).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (dataset?.fingerprint === datasetFingerprint && dataset.ids.length === outcomes.length)
    return dataset.ids;
}
