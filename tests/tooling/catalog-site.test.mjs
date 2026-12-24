import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { listRecipes } from '../../dist/catalog/index.js';
import { run } from '../../scripts/lib/process.mjs';
import { recipePage, siteDocs, siteOrigin } from '../../site/pages.mjs';
import { escapeHtml } from '../../site/render.js';
import { examples } from '../../site/examples-data.mjs';
import { benchmarks } from '../../site/benchmark-data/index.mjs';
import { canonicalAddress, matchesTag, publicFileHeaders } from '../../site/delivery.mjs';

async function checkPage(path) {
  const page = await readFile(`site/dist${path}index.html`, 'utf8');
  const origin = siteOrigin(process.env.SITE_URL);
  assert.ok(page.includes(`rel="canonical" href="${origin}${path}"`), path);
  const schema = JSON.parse(
    page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  );
  assert.ok(schema['@graph'].some((node) => node.url === origin + path));
  for (const [, href] of page.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = new URL(href.replaceAll('&amp;', '&'), origin + path);
    if (url.origin !== origin) continue;
    const target = resolve('site/dist', '.' + url.pathname);
    assert.ok(target.startsWith(resolve('site/dist')), href);
    assert.ok(await stat(target), `${path} -> ${href}`);
  }
  const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, `${path} has duplicate anchor IDs`);
  for (const [, anchor] of page.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.includes(anchor), `${path} has a broken local anchor: #${anchor}`);
  }
  return page;
}

test('the static catalog contains valid source entries, executable fixtures, and related contracts', async () => {
  await run(process.execPath, ['site/build.mjs'], { stdio: ['ignore', 'pipe', 'pipe'] });
  const catalog = JSON.parse(await readFile('site/dist/catalog.json', 'utf8'));
  assert.equal(catalog.recipes.length, listRecipes().length);
  const evidenceByRecipe = new Map(listRecipes().map((recipe) => [recipe.id, recipe.evidence]));
  const index = await checkPage('/recipes/');
  const homepage = await checkPage('/');
  const dashboard = await readFile('site/dist/admin/analytics/index.html', 'utf8');
  assert.ok(dashboard.includes('noindex,nofollow'));
  assert.ok(dashboard.includes('id="report"'));
  assert.ok(!dashboard.includes('data-analytics-origin'));
  assert.ok(!homepage.includes('/admin/analytics'));
  assert.ok(homepage.includes('data-event="install_copied"'));
  assert.ok(index.includes('data-event="recipe_selected"'));
  assert.ok(homepage.includes('href="/docs/changelog/"'));
  assert.match(homepage, /<a [^>]*href="#explorer"[^>]*>Explore<\/a>/);
  const github = homepage.match(
    /<a [^>]*href="https:\/\/github\.com\/agencyenterprise\/jev-recipes"[^>]*>GitHub/,
  );
  assert.match(github?.[0] ?? '', /target="_blank"/);
  assert.match(github[0], /noopener/);
  assert.ok(!homepage.includes('<!-- ROUTE_POLICY_TABLE -->'));
  const sitemap = await readFile('site/dist/sitemap.xml', 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(new Set(urls).size, catalog.recipes.length + 4 + siteDocs.length + examples.length);
  assert.equal(sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g).length, urls.length);
  for (const name of siteDocs) {
    const doc = await checkPage(`/docs/${name}/`);
    assert.ok(doc.includes('<h1>'), name);
    if (name === 'changelog') assert.ok(doc.includes('/blob/main/CHANGELOG.md'));
    assert.ok(!(await readFile(`site/dist/docs/${name}.md`, 'utf8')).includes('](../'), name);
  }
  const llms = await readFile('site/dist/llms.txt', 'utf8');
  const llmsFull = await readFile('site/dist/llms-full.txt', 'utf8');
  assert.ok(llms.includes('/typesafeai-benchmark/index.json'));
  assert.ok(llms.includes('/docs/changelog.md'));
  assert.ok(llms.includes('/catalog.json'));
  await checkShowcases(homepage, urls, llms);
  assert.ok(homepage.includes('Jeff Patterson'));
  assert.ok(
    (await readFile('site/dist/robots.txt', 'utf8')).includes(
      `Sitemap: ${siteOrigin(process.env.SITE_URL)}/sitemap.xml`,
    ),
  );
  for (const entry of catalog.recipes) {
    const detail = JSON.parse(await readFile(`site/dist/recipes/${entry.id}.json`, 'utf8'));
    assert.equal(detail.id, entry.id);
    assert.deepEqual(entry.evidenceDetails, evidenceByRecipe.get(entry.id));
    assert.deepEqual(detail.evidenceDetails, evidenceByRecipe.get(entry.id));
    assert.equal(detail.evidence, entry.evidence);
    assert.ok(detail.functionName);
    assert.ok(detail.inputSchema.properties);
    assert.ok(detail.resultSchema.properties || detail.resultSchema.anyOf, entry.id);
    assert.equal(detail.fixture.result.model, 'demo-fixture');
    const page = await checkPage(`/recipes/${entry.id}/`);
    assert.ok(page.includes(`data-recipe="${entry.id}"`), entry.id);
    for (const event of ['code_copied', 'ai_prompt_copied', 'evaluation_downloaded'])
      assert.ok(page.includes(`data-event="${event}"`), entry.id);
    assert.deepEqual(entry.links, detail.links);
    assert.ok(page.includes('id="integration-prompt"'));
    assert.ok(page.includes('id="evaluate"'));
    assert.ok(page.includes(entry.links.schema));
    assert.match(detail.updatedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(page.includes(`"dateModified":"${detail.updatedAt}"`));
    assert.ok(llms.includes(`${siteOrigin(process.env.SITE_URL)}/recipes/${entry.id}/index.md`));
    const markdown = await readFile(`site/dist/recipes/${entry.id}/index.md`, 'utf8');
    assert.ok(!markdown.includes('](../'), entry.id);
    assert.ok(llmsFull.includes(markdown.trim()), entry.id);
    assert.ok(index.includes(`href="./${entry.id}/"`));
    assert.ok(urls.includes(`${siteOrigin(process.env.SITE_URL)}/recipes/${entry.id}/`));
    assert.ok(page.includes(escapeHtml(detail.description)));
    assert.ok(page.includes(escapeHtml(detail.evidenceDetails.label)));
    assert.ok(page.includes(escapeHtml(JSON.stringify(detail.fixture.result, null, 2))));
    for (const limitation of detail.limitations) assert.ok(page.includes(escapeHtml(limitation)));
    for (const related of detail.related)
      assert.ok(catalog.recipes.some((recipe) => recipe.id === related.id));
  }
  const route = JSON.parse(await readFile('site/dist/recipes/route.json', 'utf8'));
  await checkResources(route);
  for (const [threshold, result] of Object.entries(route.fixture.policies)) {
    assert.ok(
      homepage.includes(
        `<th scope="row">${Math.round(Number(threshold) * 100)}%</th><td>${escapeHtml(result.status)}</td><td>${escapeHtml(result.route ?? 'None; review required')}</td>`,
      ),
      `Homepage confidence table must match the executed policy at ${threshold}`,
    );
  }
  const escaped = recipePage(
    { ...route, description: '</script><script>alert("x")</script>' },
    'https://example.com',
  );
  assert.ok(!escaped.includes('<script>alert'));
  assert.ok(escaped.includes('&lt;/script&gt;'));
  const schema = JSON.parse(
    escaped.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  );
  assert.equal(
    schema['@graph'].find((node) => node['@type'] === 'TechArticle').description,
    '</script><script>alert("x")</script>',
  );
  assert.equal(route.fixture.policies['1'].status, 'review');
  const first = await readFile('site/dist/catalog.json', 'utf8');
  await run(process.execPath, ['site/build.mjs'], { stdio: ['ignore', 'pipe', 'pipe'] });
  assert.equal(await readFile('site/dist/catalog.json', 'utf8'), first);
});

async function checkResources(recipe) {
  const read = (url) => readFile('site/dist' + new URL(url).pathname, 'utf8');
  const { links, id, inputSchema, resultSchema, fixture } = recipe;
  const schema = JSON.parse(await read(links.schema));
  assert.deepEqual(schema, { id, input: inputSchema, result: resultSchema });
  const evidence = JSON.parse(await read(links.evaluation));
  assert.deepEqual(evidence.evidence, recipe.evidenceDetails);
  assert.deepEqual(evidence.benchmarks, recipe.benchmarks);
  const examples = JSON.parse(await read(links.examples));
  assert.deepEqual(examples.offline.result, fixture.result);
  const cases = (await read(links.cases))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.ok(cases.length > 0 && cases.length <= 2);
  for (const entry of cases)
    assert.deepEqual(Object.keys(entry).sort(), ['expected', 'id', 'input', 'rationale']);
}

async function checkShowcases(homepage, urls, llms) {
  const benchmarkPath = '/typesafeai-benchmark/';
  const examplesPath = '/typesafeai-examples/';
  const paths = [
    benchmarkPath,
    examplesPath,
    ...examples.map((example) => examplesPath + example.id + '/'),
  ];
  for (const path of paths) {
    const url = siteOrigin(process.env.SITE_URL) + path;
    assert.ok(urls.includes(url), path);
    assert.ok(llms.includes(url), path);
  }
  for (const path of [benchmarkPath, examplesPath]) assert.ok(homepage.includes(`href=".${path}"`));
  const chart = await checkPage(benchmarkPath);
  const index = JSON.parse(await readFile('site/dist/typesafeai-benchmark/index.json', 'utf8'));
  assert.equal(index.comparisons.length, benchmarks.length);
  for (const { model, snapshot, url } of index.models) {
    const data = JSON.parse(await readFile('site/dist' + new URL(url).pathname, 'utf8'));
    assert.equal(data.model, model);
    assert.equal(data.id, snapshot);
    assert.equal(data.totals.ready + data.totals.review + data.totals.failed, data.totals.cases);
    assert.ok(data.recipes.every((recipe) => !('outcomes' in recipe)));
  }
  assert.ok(chart.indexOf('Frequently asked questions') > chart.indexOf('Download data'));
  for (const snapshot of benchmarks) {
    const json = benchmarkPath + snapshot.id + '.json';
    assert.ok(chart.includes(`data-pair="${snapshot.id}"`));
    assert.deepEqual(JSON.parse(await readFile('site/dist' + json, 'utf8')), snapshot);
    const changes = index.comparisons.find((pair) => pair.id === snapshot.id).changes;
    const details = JSON.parse(await readFile('site/dist' + new URL(changes).pathname, 'utf8'));
    assert.equal(details.id, snapshot.id);
    if (snapshot === benchmarks[0]) {
      assert.ok(chart.includes(`href="${json}"`));
      for (const { id } of snapshot.recipes) assert.ok(chart.includes(`href="/recipes/${id}/"`));
    }
  }
  const directory = await checkPage(examplesPath);
  const authority = await checkPage(examplesPath + 'agent-authority/');
  assert.ok(authority.includes('data-simulation="agent-authority"'));
  for (const mode of ['unrestricted', 'shadow', 'enforced'])
    assert.ok(authority.includes(`value="${mode}"`));
  assert.ok(authority.includes('data-reset'));
  for (const example of examples) {
    const path = examplesPath + example.id + '/';
    assert.ok(directory.includes(`href="${path}"`));
    const detail = await checkPage(path);
    for (const page of [directory, detail]) {
      assert.ok(page.includes(escapeHtml(example.title)));
      assert.ok(page.includes(escapeHtml(example.model)));
      for (const recipe of example.recipes) assert.ok(page.includes(`href="/recipes/${recipe}/"`));
    }
    for (const scenario of example.scenarios)
      assert.ok(detail.includes(escapeHtml(scenario.outcome)));
  }
}

test('delivery preserves canonical paths, local previews and conditional requests', () => {
  const origin = 'https://example.com';
  const url = new URL('/recipes/route/?q=billing', origin);
  assert.equal(canonicalAddress(origin, 'www.example.com', url), url.href);
  assert.equal(canonicalAddress(origin, 'example.com', url), null);
  assert.equal(canonicalAddress(origin, 'localhost:4173', url), null);
  const file = { size: 123, mtimeMs: 1000 };
  const page = publicFileHeaders(url.pathname, file, false);
  assert.match(page['cache-control'], /s-maxage=300/);
  assert.match(publicFileHeaders('/_astro/app.abc.js', file, false)['cache-control'], /immutable/);
  assert.equal(publicFileHeaders('/catalog.json', file, true)['cache-control'], 'no-cache');
  assert.ok(matchesTag(`"older", ${page.etag}`, page.etag));
  assert.ok(!matchesTag(page.etag, publicFileHeaders('/', { ...file, mtimeMs: 2000 }).etag));
});

test('site URLs must be deployment origins', () => {
  assert.equal(siteOrigin('https://example.com/'), 'https://example.com');
  assert.equal(siteOrigin('http://localhost:4173'), 'http://localhost:4173');
  for (const value of [
    'javascript:alert(1)',
    'https://example.com/path',
    'https://user:password@example.com',
    'https://example.com/?query=1',
    'https://example.com/#fragment',
  ])
    assert.throws(() => siteOrigin(value));
});
