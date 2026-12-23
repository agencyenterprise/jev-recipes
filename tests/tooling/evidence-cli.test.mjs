import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { listRecipes } from '../../dist/catalog/index.js';
import { commandArgumentsSchema } from '../../dist/cli/schema.js';

test('evidence counts installed recipes and groups only current measurements', () => {
  const recipes = listRecipes();
  const summary = evidence();
  assert.equal(summary.recipes, recipes.length);
  assert.equal(total(summary.coverage), recipes.length);
  for (const kind of ['fixture', 'earlier', 'unknown']) {
    const matches = recipes.filter(({ evidence }) => evidence.kind === kind);
    assert.equal(summary.coverage[kind], matches.length);
  }
  assert.equal(total(summary.currentBySplit), summary.coverage.current);
  assert.equal(total(summary.currentByLabelSource), summary.coverage.current);
  assert.equal(
    summary.experimental,
    recipes.filter(({ evidence }) => evidence.experimental).length,
  );
  assert.match(summary.next, /evidence <recipe>/);
});

test('evidence gives the scope and limitations of a development measurement', () => {
  const report = evidence('route', { kind: 'synthetic', measurement: developmentMeasurement });
  assert.equal(report.recipe, 'route');
  assert.equal(report.freshness, 'current');
  assert.equal(report.measurement.split, 'development');
  const { ready, failed, review, cases, labels } = report.measurement;
  assert.equal(ready + review + failed, cases);
  assert.equal(review, 2);
  assert.equal(labels['author-synthetic'], cases);
  assert.ok(report.limitations.length > 0);
  assert.match(report.warnings.join(' '), /Development cases/);
  assert.match(report.next, /held-out/);
  assert.equal(report.inputSchema, undefined);
});

test('earlier measurements are reported only as historical evidence', () => {
  const earlier = evidence('route', { kind: 'earlier', measurement: developmentMeasurement });
  assert.equal(earlier.freshness, 'earlier');
  assert.equal(earlier.measurement, null);
  assert.equal(earlier.historicalMeasurement.cases, developmentMeasurement.cases);
  assert.match(earlier.warnings.join(' '), /earlier recipe or scoring revision/);
});

test('offline fixtures never appear as measurements', () => {
  const fixture = evidence('route', { kind: 'fixture', measurement: null });
  assert.equal(fixture.freshness, 'fixture');
  assert.equal(fixture.measurement, null);
  assert.equal(fixture.historicalMeasurement, undefined);
  assert.match(fixture.warnings.join(' '), /Accuracy is unknown/);
});

test('evidence rejects unknown names and extra arguments', () => {
  for (const args of [['../route'], ['route', 'rerank'], ['route', '--compare']]) {
    assert.equal(commandArgumentsSchema.safeParse(['evidence', ...args]).success, false);
  }
});

const developmentMeasurement = {
  split: 'development',
  cases: 10,
  ready: 7,
  failed: 1,
  provenance: [{ method: 'author-synthetic', cases: 10 }],
};

function evidence(recipe, sample) {
  const cli = fileURLToPath(new URL('../../dist/cli/index.js', import.meta.url));
  const blockFetch = 'data:text/javascript,globalThis.fetch = () => process.exit(2)';
  const command = ['--import', blockFetch];
  if (sample) command.push('--import', catalogWithEvidence(recipe, sample));
  command.push(cli, 'evidence');
  if (recipe) command.push(recipe);
  return JSON.parse(execFileSync(process.execPath, command, { env: {}, encoding: 'utf8' }));
}

function catalogWithEvidence(recipe, sample) {
  const metadata = new URL('../../dist/catalog/generated/metadata.js', import.meta.url);
  const setup = `
    import { recipeMetadata } from ${JSON.stringify(metadata.href)};
    const recipe = recipeMetadata.find(({ id }) => id === ${JSON.stringify(recipe)});
    recipe.evidence = ${JSON.stringify(sample)};
  `;
  return 'data:text/javascript,' + encodeURIComponent(setup);
}

function total(counts) {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}
