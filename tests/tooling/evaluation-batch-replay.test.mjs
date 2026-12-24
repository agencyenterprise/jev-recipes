import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compare, evaluate, readRun, replay } from '../../dist/evaluation/index.js';

test('a reviewed batch can contain correct, wrong and unlabeled ready tickets', async () => {
  const { input, response } = JSON.parse(
    await readFile(new URL('../../recipes/route-many/demo.json', import.meta.url), 'utf8'),
  );
  const batch = {
    id: 'mixed',
    input,
    expected: {
      'items.0.suggestedRoute': 'billing',
      'items.1.suggestedRoute': null,
      'items.3.suggestedRoute': null,
    },
    rationale: 'The second ticket should be reviewed. The third has no label.',
  };
  const run = await evaluate('route-many', [batch], {
    mode: 'fixture',
    client: { systemOne: async () => response },
  });
  assert.equal(run.report.ready, 0);
  assert.equal(run.report.review, 1);
  assert.equal(run.report.items, 3);
  assert.equal(run.report.correctItems, 2);
  assert.deepEqual(run.report.tickets, {
    total: 4,
    ready: 3,
    review: 1,
    failed: 0,
    correctReady: 1,
    wrongReady: 1,
    unknownReady: 1,
  });
  const stricter = await replay(run, { minConfidence: 0.95 });
  assert.deepEqual(stricter.report.tickets, {
    total: 4,
    ready: 1,
    review: 3,
    failed: 0,
    correctReady: 1,
    wrongReady: 0,
    unknownReady: 0,
  });
  const threshold = run.report.thresholds.find((entry) => entry.minConfidence === 0.95);
  assert.deepEqual(threshold.tickets, stricter.report.tickets);
  const comparison = compare(run, stricter);
  assert.equal(comparison.delta.review, 0);
  assert.equal(comparison.changed.length, 1);
  assert.equal(comparison.changed[0].id, batch.id);
  assert.ok(comparison.changed[0].changedFields.includes('items'));
});

test('replaying an unchanged failed batch preserves its error and reports no changes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'jev-batch-replay-'));
  const releaseFirstBatch = Promise.withResolvers();
  const secondBatchStarted = Promise.withResolvers();
  let providerCalls = 0;

  try {
    const archive = join(directory, 'original');
    const pending = evaluate(
      'route-many',
      [
        {
          id: 'invoices',
          input: {
            requests: [
              { id: 'first', text: 'Invoice A' },
              { id: 'second', text: 'Invoice B' },
            ],
            routes: { billing: 'Invoices' },
            batchSize: 1,
          },
          expected: { 'items.0.suggestedRoute': 'billing' },
          rationale: 'Offline failure replay regression.',
        },
      ],
      {
        mode: 'fixture',
        out: archive,
        client: {
          async systemOne(request) {
            providerCalls++;
            if (request.state.requests[0].id === 'first') {
              await releaseFirstBatch.promise;
              throw new Error('First batch failed');
            }
            secondBatchStarted.resolve();
            throw new Error('Second batch failed');
          },
        },
      },
    );

    await secondBatchStarted.promise;
    await new Promise((resolve) => setImmediate(resolve));
    releaseFirstBatch.resolve();
    await pending;

    const original = await readRun(archive);
    const replayed = await replay(original);

    assert.equal(original.rows[0].error, 'First batch failed');
    assert.deepEqual(original.report.tickets, {
      total: 2,
      ready: 0,
      review: 0,
      failed: 2,
      correctReady: 0,
      wrongReady: 0,
      unknownReady: 0,
    });
    assert.deepEqual(replayed.report.tickets, original.report.tickets);
    for (const threshold of replayed.report.thresholds)
      assert.deepEqual(threshold.tickets, original.report.tickets);
    assert.equal(replayed.rows[0].error, original.rows[0].error);
    assert.deepEqual(compare(original, replayed).changed, []);
    assert.deepEqual(
      original.rows[0].exchanges.map((exchange) => exchange.error),
      ['First batch failed', 'Second batch failed'],
    );
    assert.deepEqual(replayed.rows[0].exchanges, original.rows[0].exchanges);
    assert.equal(providerCalls, 2);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
