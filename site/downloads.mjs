import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { benchmarks, records } from './benchmark-data/index.mjs';
import { benchmarkDownloads } from './benchmark-data/public.mjs';
import { caseChanges } from './benchmark-data/cases.mjs';
import { developmentCases } from './development-cases.mjs';
import { recipeDocuments } from './recipe-resources.mjs';
import { description, maintainer, sitemap, source } from './pages.mjs';

const output = fileURLToPath(new URL('./dist/', import.meta.url));

export async function writeDownloads(catalog, origin) {
  const { collections, recipes, docs, showcases, latestUpdate } = catalog;
  const entries = recipes.map((recipe) => recipe.detail);
  await write('catalog.json', searchIndex(entries, collections));
  for (const recipe of recipes) await writeRecipe(recipe);
  for (const doc of docs) await write(`docs/${doc.name}.md`, doc.markdown);
  await writeBenchmarks(origin);

  const paths = [
    { path: '/', updatedAt: latestUpdate },
    { path: '/recipes/', updatedAt: catalog.latestRecipeUpdate },
    ...showcases,
    ...docs.map((doc) => ({ path: `/docs/${doc.name}/`, updatedAt: doc.updatedAt })),
    ...recipes.map((recipe) => ({ path: `/recipes/${recipe.id}/`, updatedAt: recipe.updatedAt })),
  ];
  await write('sitemap.xml', sitemap(paths, origin));
  await write(
    'robots.txt',
    `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`,
  );
  const index = modelIndex(origin, docs, showcases, entries);
  await write('llms.txt', index);
  await write(
    'llms-full.txt',
    [index, ...recipes.map((recipe) => recipe.markdown)].join('\n---\n'),
  );
}

async function writeRecipe({ id, detail, markdown }) {
  const path = `recipes/${id}`;
  await write(path + '.json', JSON.stringify(detail));
  await write(path + '/index.md', markdown);
  const { template } = await developmentCases(id);
  await write(path + '/cases.jsonl', template);
  for (const [name, data] of Object.entries(recipeDocuments(detail))) {
    await write(`${path}/${name}.json`, prettyJson(data));
  }
  if (detail.report) await write(`reports/${id}.json`, prettyJson(detail.report));
}

async function writeBenchmarks(origin) {
  const { index, snapshots, latest } = benchmarkDownloads(records, benchmarks, origin);
  const directory = 'typesafeai-benchmark/';
  await write(directory + 'index.json', prettyJson(index));
  for (const snapshot of snapshots) {
    const data = prettyJson(snapshot);
    await write(directory + snapshot.id + '.json', data);
    if (snapshot === latest.get(snapshot.model))
      await write(directory + snapshot.model + '.json', data);
  }
  for (const comparison of benchmarks) {
    const path = directory + comparison.id;
    await write(path + '.json', prettyJson(comparison));
    await write(path + '.changes.json', JSON.stringify(await caseChanges(comparison, records)));
  }
}

function searchIndex(entries, collections) {
  const listings = entries.map(
    ({
      id,
      title,
      description,
      useWhen,
      tags,
      category,
      collection,
      evidence,
      evidenceDetails,
      links,
    }) => ({
      id,
      title,
      description,
      useWhen,
      tags,
      category,
      collection,
      evidence,
      evidenceDetails,
      links,
    }),
  );

  return JSON.stringify({ recipes: listings, collections });
}

function modelIndex(origin, docs, showcases, entries) {
  return `# Jev recipes

> ${description}

jev-recipes is an MIT-licensed npm package (\`npm install jev-recipes\`) for Node.js 22.23.4 or newer. Each recipe asks Jev one bounded question and returns a typed decision with explicit uncertainty. Maintained by ${maintainer.name} (${maintainer.url}). Source: ${source}

## Docs

- [Searchable recipe catalog with per-recipe resource links](${origin}/catalog.json)
- [Model snapshots, comparisons and case changes](${origin}/typesafeai-benchmark/index.json)
${docs.map((doc) => `- [${doc.title}](${origin}/docs/${doc.name}.md)`).join('\n')}

## Benchmark and examples

${showcases.map((page) => `- [${page.title.split(' | ')[0]}](${origin}${page.path})`).join('\n')}

## Recipes

Each guide links to its input and result schemas, offline example, evaluation and labeled case template. A saved example illustrates behavior. Check the model, date, split and label provenance before relying on a measured result.

${entries.map((entry) => `- [${entry.title}](${origin}/recipes/${entry.id}/index.md): ${entry.description} Evidence: ${entry.evidenceDetails.label}.`).join('\n')}

## Optional

- [Recipe catalog (HTML)](${origin}/recipes/)
- [Complete recipe guides in one file](${origin}/llms-full.txt)
`;
}

function prettyJson(data) {
  return JSON.stringify(data, null, 2) + '\n';
}

async function write(path, content) {
  const file = join(output, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}
