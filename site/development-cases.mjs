import { isDeepStrictEqual } from 'node:util';
import { datasetFingerprints } from '../dist/evaluation/dataset.js';
import { loadValidatedCases } from '../evals/lib/harness.mjs';

const datasets = new Map();

export function developmentCases(id) {
  if (!datasets.has(id)) datasets.set(id, readDataset(id));
  return datasets.get(id);
}

async function readDataset(id) {
  const cases = await loadValidatedCases(id);
  const development = cases.filter((entry) => entry.split === 'development');
  const starters = selectExamples(id, development);
  return {
    template: starters.map(templateLine).join('\n') + '\n',
    fingerprint: datasetFingerprints(development).datasetFingerprint,
    ids: development.map((entry) => entry.id).sort(),
  };
}

function selectExamples(id, cases) {
  const [first, ...others] = cases;
  if (!first) throw new Error(`No development cases for the ${id} evaluation template.`);
  const alternative = others.find(({ expected }) => !isDeepStrictEqual(expected, first.expected));
  return others.length ? [first, alternative ?? others[0]] : [first];
}

function templateLine({ id, input, expected, rationale }) {
  return JSON.stringify({ id, input, expected, rationale });
}
