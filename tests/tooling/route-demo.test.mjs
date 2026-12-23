import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { commandArgumentsSchema } from '../../dist/cli/schema.js';

test('demo route --compare distinguishes a tentative suggestion from no match offline', () => {
  const demo = runDemo('route', '--compare');
  assert.equal(demo.mode, 'demo');
  assert.equal(demo.recipe, 'route');
  assert.match(demo.note, /No model was called/);
  assert.equal(demo.minConfidence, 0.8);
  assert.deepEqual(Object.keys(demo.routes), ['billing', 'technical']);
  assert.deepEqual(
    demo.cases.map(({ label, status, route, suggestedRoute }) => [
      label,
      status,
      route,
      suggestedRoute,
    ]),
    [
      ['Clear match', 'ready', 'billing', 'billing'],
      ['Low confidence', 'review', null, 'technical'],
      ['No matching route', 'review', null, null],
    ],
  );
  const [clear, tentative, unmatched] = demo.cases;
  assert.ok(clear.confidence >= demo.minConfidence);
  assert.ok(tentative.confidence < demo.minConfidence);
  assert.ok(unmatched.confidence >= demo.minConfidence);
  assert.equal(new Set(demo.cases.map(({ request }) => request)).size, 3);

  const original = runDemo('route');
  assert.equal(original.result.route, clear.route);
  assert.equal(original.result.confidence, clear.confidence);
  assert.equal(original.cases, undefined);
});

test('demo route-many --compare shows misrouted tickets inside cases held for review', () => {
  const demo = runDemo('route-many', '--compare');
  assert.equal(demo.cases, 87);
  assert.equal(demo.tickets, 217);
  assert.deepEqual(demo.thresholds, [
    { minConfidence: 0.8, ready: 174, wrongReady: 3, review: 43 },
    { minConfidence: 0.9, ready: 164, wrongReady: 2, review: 53 },
    { minConfidence: 0.95, ready: 153, wrongReady: 2, review: 64 },
  ]);
  assert.equal(demo.at90Percent.readyCases, 43);
  assert.equal(demo.at90Percent.wrongReadyCases, 0);
  assert.deepEqual(
    demo.at90Percent.wrongReadyTickets.map(({ assigned, expected }) => [assigned, expected]),
    [
      ['account', 'sales'],
      ['network', 'software'],
    ],
  );
});

test('demo --compare only accepts supported recipes', () => {
  for (const recipe of ['all', 'rerank', 'tool-call-gate']) {
    assert.equal(commandArgumentsSchema.safeParse(['demo', recipe, '--compare']).success, false);
  }
});

function runDemo(...args) {
  const cli = fileURLToPath(new URL('../../dist/cli/index.js', import.meta.url));
  const blockFetch = 'data:text/javascript,globalThis.fetch = () => process.exit(2)';
  const command = ['--import', blockFetch, cli, 'demo', ...args];
  return JSON.parse(execFileSync(process.execPath, command, { env: {}, encoding: 'utf8' }));
}
