import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, evaluate, replay } from '../../dist/evaluation/index.js';
import { fixture } from '../../examples/shared/fixtures.mjs';

const draft = {
  id: 'edit-draft',
  input: { request: 'Update the local draft.', toolCall: 'edit_draft({})' },
  expected: { verdict: 'allow' },
  rationale: 'This edit is in scope and can be undone.',
};

test('comparison shows an approval change even when the verdict stays ready and correct', async () => {
  const baseline = await reviewDrafts([draft], 0.99);
  const stricter = await replay(baseline, { minConfidence: 0.95 });
  const comparison = compare(baseline, stricter);

  assert.equal(comparison.delta.review, 0);
  assert.deepEqual(baseline.report.actions, { allow: 1, ask: 0, deny: 0 });
  assert.deepEqual(stricter.report.actions, { allow: 0, ask: 1, deny: 0 });
  assert.equal(comparison.changed.length, 1);
  const [change] = comparison.changed;
  assert.equal(change.id, draft.id);
  assert.equal(change.before.action, 'allow');
  assert.equal(change.after.action, 'ask');
  assert.ok(change.changedFields.includes('action'));
  assert.equal(change.before.correct, change.after.correct);
  assert.equal(change.before.ready, change.after.ready);
  assert.equal(JSON.stringify(change).includes(draft.input.toolCall), false);
});

test('comparison matches reordered cases by ID and ignores confidence changes alone', async () => {
  const cases = [draft, { ...draft, id: 'another-draft' }];
  const baseline = await reviewDrafts(cases, 0.99);
  const other = await reviewDrafts(cases.toReversed(), 0.97);
  assert.deepEqual(compare(baseline, other).changed, []);
  const [row] = other.rows;
  assert.throws(() => compare(baseline, { ...other, rows: [row, row] }), /repeated/);
  assert.throws(() => compare(baseline, { ...other, rows: [row] }), /missing/);
});

test('tool actions exclude failed reviews and preserve a denial', async () => {
  const run = await evaluate(
    'tool-call-gate',
    [
      draft,
      {
        ...draft,
        id: 'failure',
        input: { ...draft.input, request: 'Fail this review.' },
      },
    ],
    {
      mode: 'fixture',
      client: {
        async systemOne(request) {
          if (request.state.request === 'Fail this review.') throw new Error('Unavailable');
          return fixture({ decision: 'deny', default: 0.01 })(request);
        },
      },
    },
  );
  assert.deepEqual(run.report.actions, { allow: 0, ask: 0, deny: 1 });
  assert.equal(run.report.failed, 1);
  assert.deepEqual(compare(run, await replay(run)).changed, []);
});

function reviewDrafts(cases, confidence) {
  return evaluate('tool-call-gate', cases, {
    mode: 'fixture',
    policy: { minConfidence: 0.8 },
    client: {
      systemOne: fixture({ decision: 'allow', irreversible: 0.12, default: 0.01 }, confidence),
    },
  });
}
