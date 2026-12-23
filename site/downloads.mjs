import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { benchmarks } from './benchmark-data/index.mjs';
import { description, maintainer, sitemap, source } from './pages.mjs';

const output = fileURLToPath(new URL('./dist/', import.meta.url));

export async function writeDownloads(catalog, origin) {
  const { collections, recipes, docs, showcases, latestUpdate } = catalog;
  const entries = recipes.map((recipe) => recipe.detail);
  await write('catalog.json', searchIndex(entries, collections));
  for (const { id, detail, markdown } of recipes) {
    await write(`recipes/${id}.json`, JSON.stringify(detail));
    await write(`recipes/${id}/index.md`, markdown);
    if (detail.report) await write(`reports/${id}.json`, prettyJson(detail.report));
  }
  for (const doc of docs) await write(`docs/${doc.name}.md`, doc.markdown);
  for (const comparison of benchmarks)
    await write(`typesafeai-benchmark/${comparison.id}.json`, prettyJson(comparison));

  const paths = [
    { path: '/', updatedAt: latestUpdate },
    { path: '/recipes/', updatedAt: latestUpdate },
    ...showcases,
    ...docs.map((doc) => ({ path: `/docs/${doc.name}/`, updatedAt: doc.updatedAt })),
    ...recipes.map((recipe) => ({ path: `/recipes/${recipe.id}/`, updatedAt: recipe.updatedAt })),
  ];
  await write('sitemap.xml', sitemap(paths, origin));
  await write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
  const index = modelIndex(origin, docs, showcases, entries);
  await write('llms.txt', index);
  await write(
    'llms-full.txt',
    [index, ...recipes.map((recipe) => recipe.markdown)].join('\n---\n'),
  );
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
    }),
  );

  return JSON.stringify({ recipes: listings, collections });
}

function modelIndex(origin, docs, showcases, entries) {
  return `# Jev recipes

> ${description}

jev-recipes is an MIT-licensed npm package (\`npm install jev-recipes\`) for Node.js 22.23.4 or newer. Each recipe asks Jev one bounded question and returns a typed decision with explicit uncertainty. Maintained by ${maintainer.name} (${maintainer.url}). Source: ${source}

## Docs

${docs.map((doc) => `- [${doc.title}](${origin}/docs/${doc.name}.md)`).join('\n')}

## Benchmark and examples

${showcases.map((page) => `- [${page.title.split(' | ')[0]}](${origin}${page.path})`).join('\n')}

## Recipes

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
