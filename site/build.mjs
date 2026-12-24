import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from './catalog.mjs';
import { writeDownloads } from './downloads.mjs';
import { siteOrigin } from './pages.mjs';

const root = fileURLToPath(new URL('./', import.meta.url));
const origin = siteOrigin(process.env.SITE_URL);

const build = await loadAstro();
const catalog = await loadCatalog(origin);
await build({
  root,
  site: origin,
  logLevel: 'warn',
  compressHTML: false,
  build: { inlineStylesheets: 'never' },
  vite: {
    build: { assetsInlineLimit: 0 },
    resolve: { dedupe: ['astro'] },
    plugins: [catalogModule(catalog)],
  },
});
await writeDownloads(catalog, origin);
console.log(`Built the Astro site with ${catalog.recipes.length} recipes.`);

async function loadAstro() {
  if (!existsSync(new URL('./node_modules/astro/package.json', import.meta.url))) {
    console.log('Installing the locked site dependencies in site/node_modules.');
    execSync('npm ci --ignore-scripts --include=dev --no-audit --no-fund', {
      cwd: root,
      stdio: 'inherit',
    });
  }
  return (await import('astro')).build;
}

function catalogModule({ recipes, docs, showcases, latestUpdate, latestRecipeUpdate }) {
  const pages = {
    recipes: recipes.map(({ detail, guide }) => ({ ...detail, guide })),
    docs: docs.map(({ name, title, body, updatedAt }) => ({ name, title, body, updatedAt })),
    showcases,
    latestUpdate,
    latestRecipeUpdate,
  };
  return {
    name: 'jev-catalog',
    resolveId(id) {
      if (id === 'virtual:jev-catalog') return '\0' + id;
    },
    load(id) {
      if (id === '\0virtual:jev-catalog') return `export default ${JSON.stringify(pages)};`;
    },
  };
}
