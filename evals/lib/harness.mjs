import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  loadEvaluationRecipe,
  readEvaluationCases,
  validateCases,
} from '../../dist/evaluation/dataset.js';

export const projectRoot = fileURLToPath(new URL('../../', import.meta.url));

export { comparableDecision } from '../../dist/evaluation/comparison.js';

export async function listRecipeIds() {
  const entries = await readdir(join(projectRoot, 'recipes'), { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

export async function listGoldenRecipeIds() {
  const entries = await readdir(join(projectRoot, 'evals'), { withFileTypes: true });
  const ids = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      if ((await stat(goldenCasesPath(entry.name))).isFile()) ids.push(entry.name);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return ids.sort();
}

export async function loadValidatedCases(id) {
  const recipe = await loadEvaluationRecipe(id);
  return validateCases(recipe, await readGoldenCases(id));
}

export function readGoldenCases(id, root = projectRoot) {
  return readEvaluationCases(goldenCasesPath(id, root));
}

function goldenCasesPath(id, root = projectRoot) {
  return join(root, 'evals', id, 'cases.jsonl');
}

export async function loadRecipe(id) {
  const module = await import(pathToFileURL(join(projectRoot, 'dist/recipes', id, 'index.js')));
  const exports = Object.entries(module);
  const [, run] = exports.find(([, value]) => typeof value === 'function');
  const [, inputSchema] = exports.find(([name]) => name.endsWith('InputSchema'));
  const fixture = JSON.parse(await readFile(join(projectRoot, 'recipes', id, 'demo.json'), 'utf8'));
  return { id, run, inputSchema, fixture };
}

export function fixtureClient(response) {
  return { systemOne: async () => structuredClone(response) };
}

export function hasReviewAnywhere(value) {
  if (Array.isArray(value)) return value.some(hasReviewAnywhere);
  if (value && typeof value === 'object') {
    return Object.entries(value).some(([name, field]) =>
      name === 'status' ? field === 'review' : hasReviewAnywhere(field),
    );
  }
  return false;
}

export function pick(record, names) {
  return Object.fromEntries(names.map((name) => [name, record[name]]));
}

export function deepEqual(first, second) {
  if (Object.is(first, second)) return true;
  if (typeof first !== 'object' || typeof second !== 'object' || !first || !second) return false;
  if (Array.isArray(first) !== Array.isArray(second)) return false;
  const firstKeys = Object.keys(first);
  const secondKeys = Object.keys(second);
  if (firstKeys.length !== secondKeys.length) return false;
  return firstKeys.every((key) => deepEqual(first[key], second[key]));
}

export async function mapWithConcurrencyLimit(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(lanes);
  return results;
}

export function requireApiKey() {
  if (process.env.TYPESAFE_API_KEY) return;
  console.error('TYPESAFE_API_KEY is not set. Live evals need an API key; see .env.example.');
  process.exit(1);
}
