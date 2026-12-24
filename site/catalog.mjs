import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listRecipes, describeRecipe } from '../dist/catalog/index.js';
import { loadEvaluationRecipe } from '../dist/evaluation/dataset.js';
import { updateLedgerPath } from '../scripts/lib/page-dates.mjs';
import { siteDocPath, siteDocs } from './pages.mjs';
import { absoluteMarkdown, guideSections, markdownTitle, renderMarkdown } from './markdown.mjs';
import { showcasePages } from './showcase.mjs';
import { records } from './benchmark-data/index.mjs';
import { recipeBenchmarks } from './benchmark-data/compare.mjs';
import { markdownResources, recipeResources } from './recipe-resources.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

export async function loadCatalog(origin) {
  const collections = await readJson('evals/featured.json');
  const ledger = await readJson(updateLedgerPath);
  const catalog = listRecipes();
  validateLinks(catalog, collections);
  const benchmarks = recipeBenchmarks(records);
  const recipes = [];
  for (const recipe of catalog) {
    const updatedAt = pageDate(ledger, `recipes/${recipe.id}`);
    recipes.push(
      await loadRecipe(recipe, collections, updatedAt, origin, benchmarks.get(recipe.id)),
    );
  }
  const docs = await Promise.all(siteDocs.map((name) => loadDoc(name, ledger, origin)));
  const showcases = await Promise.all(showcasePages.map((page) => loadShowcase(page, ledger)));
  const latestUpdate = lastModification([...recipes, ...docs, ...showcases]);
  const latestRecipeUpdate = lastModification(recipes);
  return { collections, recipes, docs, showcases, latestUpdate, latestRecipeUpdate };
}

function lastModification(pages) {
  return pages
    .map((page) => page.updatedAt)
    .sort()
    .at(-1);
}

async function loadShowcase(page, ledger) {
  const updatedAt = pageDate(ledger, page.path.slice(1, -1));
  if (!page.simulation) return { ...page, updatedAt };
  const recording = await page.simulation.replay();
  return { ...page, updatedAt, recording };
}

function validateLinks(recipes, collections) {
  const known = new Set(recipes.map((recipe) => recipe.id));
  for (const id of Object.values(collections).flat())
    if (!known.has(id)) throw new Error(`Unknown featured recipe: ${id}`);
  for (const recipe of recipes)
    for (const { id } of recipe.related ?? [])
      if (!known.has(id)) throw new Error(`Unknown related recipe: ${id}`);
}

async function loadRecipe(recipe, collections, updatedAt, origin, benchmarks = []) {
  const { id } = recipe;
  const detail = {
    ...describeRecipe(id),
    ...recipe,
    collection: Object.keys(collections).find((name) => collections[name].includes(id)) ?? null,
    ...(await evidenceFor(recipe)),
    ...recipeResources(id, origin),
    benchmarks,
    updatedAt,
    functionName: await recipeFunction(id),
    fixture: await runFixture(id),
  };
  if (detail.report) detail.links.report = `${origin}/reports/${id}.json`;
  const path = `recipes/${id}/README.md`;
  const readme = await readText(path);
  const guide = renderMarkdown(guideSections(readme), path);
  const markdown = `${absoluteMarkdown(readme, path, origin).trim()}\n\n${markdownResources(detail)}\n`;
  return { id, updatedAt, detail, guide, markdown };
}

async function evidenceFor(recipe) {
  const report = await readJson(`evals/results/${recipe.id}.json`).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  const evidenceDetails = recipe.evidence;
  const evidence =
    evidenceDetails.measurement && evidenceDetails.kind !== 'earlier'
      ? 'measured'
      : evidenceDetails.kind;
  const measured =
    report && evidenceDetails.measurement
      ? {
          cases: report.cases,
          accuracy: report.accuracy,
          ready: report.ready ?? null,
          readyAccuracy: report.readyAccuracy ?? null,
          review: report.review ?? null,
          failed: report.failed ?? null,
          model: report.model,
          split: report.evidence?.split ?? null,
          date: report.evidence?.evaluatedAt ?? null,
          acceptance: report.acceptance?.label ?? null,
          acceptanceMet: report.acceptance?.met ?? null,
        }
      : null;
  return { evidence, evidenceDetails, report, measured };
}

async function recipeFunction(id) {
  const module = await import(new URL(`../dist/recipes/${id}/index.js`, import.meta.url));
  const name = Object.keys(module).find((key) => typeof module[key] === 'function');
  if (!name) throw new Error(`Missing function export for ${id}.`);
  return name;
}

async function runFixture(id) {
  const { input, response } = await readJson(`recipes/${id}/demo.json`);
  const recipe = await loadEvaluationRecipe(id);
  const options = { client: { systemOne: async () => structuredClone(response) } };
  const result = await recipe.run(input, options);
  const policies = {};
  if (Object.hasOwn(recipe.inputSchema.shape, 'minConfidence')) {
    for (const minConfidence of [0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1])
      policies[minConfidence] = await recipe.run({ ...input, minConfidence }, options);
  }
  return { input, result, policies };
}

async function loadDoc(name, ledger, origin) {
  const path = siteDocPath(name);
  const markdown = await readText(path);
  return {
    name,
    title: markdownTitle(markdown),
    body: renderMarkdown(markdown, path),
    markdown: absoluteMarkdown(markdown, path, origin),
    updatedAt: pageDate(ledger, `docs/${name}`),
  };
}

function pageDate(ledger, path) {
  if (!ledger[path])
    throw new Error(`Missing update date for ${path}. Refresh the documentation first.`);
  return ledger[path].updatedAt;
}

function readText(path) {
  return readFile(join(root, path), 'utf8');
}

async function readJson(path) {
  return JSON.parse(await readText(path));
}
