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

test('evidence route gives the scope and limitations of a development measurement', () => {
  const report = evidence('route');
  assert.equal(report.freshness, 'current');
  assert.equal(report.measurement.split, 'development');
  const { ready, failed, review, cases, labels } = report.measurement;
  assert.equal(ready + review + failed, cases);
  assert.equal(total(labels), cases);
  assert.ok(labels['author-synthetic'] > 0);
  assert.ok(report.limitations.length > 0);
  assert.match(report.warnings.join(' '), /Development cases/);
  assert.match(report.next, /held-out/);
  assert.equal(report.inputSchema, undefined);
});

test('earlier and fixture evidence never appear as current measurements', () => {
  const earlier = evidence('tool-call-gate');
  assert.equal(earlier.freshness, 'earlier');
  assert.equal(earlier.measurement, null);
  assert.ok(earlier.historicalMeasurement.cases > 0);
  assert.match(earlier.warnings.join(' '), /earlier recipe or scoring revision/);
  const fixture = evidence('action-compare');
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

function evidence(...args) {
  const cli = fileURLToPath(new URL('../../dist/cli/index.js', import.meta.url));
  const blockFetch = 'data:text/javascript,globalThis.fetch = () => process.exit(2)';
  const command = ['--import', blockFetch, cli, 'evidence', ...args];
  return JSON.parse(execFileSync(process.execPath, command, { env: {}, encoding: 'utf8' }));
}

function total(counts) {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}
