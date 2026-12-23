import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { compare, evaluate, freezePolicy, readRun, replay } from '../../dist/evaluation/index.js';
import { parseRun } from '../../dist/evaluation/archive.js';
import { replayResponses } from '../../dist/evaluation/engine.js';

const fixture = JSON.parse(
  await readFile(new URL('../../recipes/route/demo.json', import.meta.url), 'utf8'),
);
const entry = {
  id: 'billing',
  input: fixture.input,
  expected: { suggestedRoute: 'billing' },
  rationale: 'The request asks about an invoice.',
};
const client = { systemOne: async () => structuredClone(fixture.response) };
const reserved = {
  ...entry,
  id: 'held-out',
  split: 'held-out',
  input: { ...entry.input, request: 'Please correct the VAT on my invoice.' },
};

test('archives preserve responses, replay policies offline, and never overwrite a run', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-archive-'));
  try {
    const out = join(root, 'first');
    const run = await evaluate('route', [entry], { client, out, mode: 'fixture' });
    assert.equal(run.report.correct, 1);
    assert.equal(run.rows[0].exchanges.length, 1);
    assert.deepEqual(run.rows[0].exchanges[0].response, fixture.response);
    assert.equal((await stat(out)).mode & 0o777, 0o700);
    const saved = await readRun(out);
    const replayed = await replay(saved, { minConfidence: 1 }, join(root, 'second'));
    assert.equal(replayed.report.review, 1);
    assert.equal(replayed.report.failed, 0);
    assert.deepEqual(replayed.report.usage, run.report.usage);
    assert.equal(compare(run, replayed).delta.review, 1);
    let calls = 0;
    await assert.rejects(
      evaluate('route', [entry], {
        out,
        client: {
          systemOne() {
            calls++;
            throw new Error('Must not call');
          },
        },
      }),
      /EEXIST/,
    );
    assert.equal(calls, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('the entire dataset is validated before calls, including cases outside the selected split', async () => {
  let calls = 0;
  const never = {
    systemOne() {
      calls++;
      throw new Error('Must not call');
    },
  };
  for (const bad of [
    { ...entry, id: 'invalid', input: { ...entry.input, request: '' } },
    { ...entry, id: 'invalid', expected: { 'unknown.field': true } },
    { ...entry, id: 'invalid', expected: { confidence: 1 } },
    { ...entry, id: 'invalid', expected: { suggestedRoute: false } },
    { ...entry, id: 'invalid', expected: {} },
    entry,
  ])
    await assert.rejects(
      evaluate('route', [entry, { ...bad, split: 'held-out' }], { client: never }),
    );
  assert.equal(calls, 0);
  await assert.rejects(evaluate('route', [entry], { client: never, concurrency: 0 }));
  await assert.rejects(evaluate('route', [entry], { client: never, maxCases: 0 }));
});

test('provider failure, wrong answer, and mandatory review are separate outcomes', async () => {
  const run = await evaluate(
    'route',
    [
      entry,
      { ...entry, id: 'wrong', input: { ...entry.input, request: 'Wrong' } },
      {
        ...entry,
        id: 'review',
        input: { ...entry.input, request: 'Review' },
        expected: { suggestedRoute: null },
      },
      { ...entry, id: 'failure', input: { ...entry.input, request: 'Failure' } },
    ],
    {
      client: {
        async systemOne(request) {
          if (request.state.request === 'Failure') throw new Error('Unavailable');
          const response = structuredClone(fixture.response);
          response.answers.route.choice =
            request.state.request === 'Review'
              ? '__review__'
              : request.state.request === 'Wrong'
                ? 'technical'
                : 'billing';
          response.answers.route.probabilities = Object.fromEntries(
            Object.keys(request.questions.route.criteria).map((key) => [
              key,
              key === response.answers.route.choice ? 1 : 0,
            ]),
          );
          return response;
        },
      },
    },
  );
  assert.equal(run.report.completed, 3);
  assert.equal(run.report.correct, 2);
  assert.equal(run.report.wrong, 1);
  assert.equal(run.report.failed, 1);
  assert.equal(run.report.review, 1);
  assert.equal(run.report.accuracy, 0.5);
  assert.equal(run.report.readyAccuracy, 0.5);
  assert.equal(run.report.usage.failedRequests, 1);
  assert.equal(run.report.cost, null);
  assert.equal((await replay(run)).report.failed, 1);
});

test('request limits cap actual calls and credential-bearing errors are redacted', async () => {
  let calls = 0;
  const run = await evaluate('route', [entry, { ...entry, id: 'second' }], {
    maxRequests: 1,
    client: {
      async systemOne() {
        calls++;
        throw new Error('HTTP Bearer confidential-key rejected');
      },
    },
  });
  assert.equal(calls, 1);
  assert.equal(run.report.failed, 2);
  assert.doesNotMatch(JSON.stringify(run), /confidential-key/);
});

test('held-out runs require a development policy and cannot tune thresholds', async () => {
  const development = await evaluate('route', [entry], { client });
  await assert.rejects(evaluate('route', [reserved], { client, split: 'held-out' }), /frozen/);
  const run = await evaluate('route', [reserved], {
    client,
    split: 'held-out',
    policy: freezePolicy(development),
  });
  assert.deepEqual(run.thresholds, []);
  assert.equal(run.report.suggestedMinConfidence, null);
  await assert.rejects(replay(run, { minConfidence: 0.5 }), /held-out/);
  assert.equal((await replay(run)).report.correct, 1);
});

test('held-out archive and replay reject split changes, searches and lost policy data', async () => {
  const development = await evaluate('route', [entry], { client, mode: 'fixture' });
  const policy = freezePolicy(development);
  const run = await evaluate('route', [reserved], {
    client,
    mode: 'fixture',
    split: 'held-out',
    policy,
  });
  const relabeled = { ...run, split: 'development' };
  assert.throws(() => freezePolicy(relabeled), /development run/);
  await assert.rejects(replay(relabeled, { minConfidence: 0.99 }), /split/);
  const differentPolicy = freezePolicy(await replay(development, { minConfidence: 0.99 }));
  for (const [changes, error] of [
    [{ split: 'development' }, /split/],
    [{ cases: [{ ...reserved, split: 'development' }] }, /split/],
    [{ thresholds: [0.8, 0.95] }, /threshold search/],
    [{ rows: [{ ...run.rows[0], decisions: development.rows[0].decisions }] }, /threshold search/],
    [{ policy: { minConfidence: 0.95 } }, /frozen development policy/],
    [{ policy: differentPolicy }, /policy differs from the recorded run/],
    [{ requestedModel: 'other' }, /different recipe version or requested model/],
  ]) {
    const edited = { ...run, ...changes };
    assert.throws(() => parseRun(JSON.stringify(edited)), error);
    await assert.rejects(replay(edited), error);
  }
});

test('nested fields stripped by a recipe cannot disguise development inputs', async () => {
  const { input, response } = JSON.parse(
    await readFile(new URL('../../recipes/route-many/demo.json', import.meta.url), 'utf8'),
  );
  const development = {
    id: 'batch',
    input,
    expected: { 'items.0.suggestedRoute': 'billing' },
    rationale: 'A duplicate charge belongs to billing.',
  };
  const repeated = { ...structuredClone(development), id: 'second', split: 'held-out' };
  repeated.input.requests[0].annotation = 'Outside the recipe input schema';
  const run = await evaluate('route-many', [development], {
    mode: 'fixture',
    client: { systemOne: async () => response },
  });
  let calls = 0;
  const options = {
    mode: 'fixture',
    split: 'held-out',
    policy: freezePolicy(run),
    client: {
      systemOne: async () => {
        calls++;
        return response;
      },
    },
  };
  await assert.rejects(
    evaluate('route-many', [development, repeated], options),
    /repeats an input/,
  );
  await assert.rejects(evaluate('route-many', [repeated], options), /reuses a development/);
  assert.equal(calls, 0);
  repeated.input.requests[0].text = 'Please send an invoice.';
  await evaluate('route-many', [repeated], options);
  assert.equal(calls, 1);
});

test('held-out checks reject development overlap before making calls, even in separate files', async () => {
  const development = { ...entry, family: 'duplicate-charge' };
  const original = await evaluate('route', [development], { client, mode: 'fixture' });
  const policy = freezePolicy(original);
  let calls = 0;
  const options = {
    client: {
      async systemOne() {
        calls++;
        return fixture.response;
      },
    },
    mode: 'fixture',
    split: 'held-out',
    policy,
  };
  const repeated = {
    ...reserved,
    family: 'different-family',
    input: {
      minConfidence: 0.99,
      ignored: 'Zod strips this property',
      routes: Object.fromEntries(Object.entries(entry.input.routes).reverse()),
      request: entry.input.request,
    },
  };
  for (const duplicate of [
    { ...reserved, id: entry.id },
    { ...reserved, family: development.family },
    repeated,
  ])
    await assert.rejects(evaluate('route', [duplicate], options), /reuses a development/);
  await assert.rejects(
    evaluate('route', [development, repeated], { ...options, split: 'development' }),
    /repeats an input/,
  );
  await assert.rejects(
    evaluate('route', [{ ...development, rationale: 'Changed.' }, reserved], options),
    /frozen dataset/,
  );
  await assert.rejects(
    evaluate(
      'route',
      [{ ...reserved, input: { ...reserved.input, minConfidence: 0.95 } }],
      options,
    ),
    /threshold changed/,
  );
  assert.equal(calls, 0);
  original.cases[0].input.request = 'Edited after evaluation';
  assert.throws(() => freezePolicy(original), /development cases have changed/);
});

test('saved policies bind the chosen threshold and development identities across offline replay', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'jev-frozen-policy-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const development = await evaluate('route', [entry, reserved], { client, mode: 'fixture' });
  const chosen = await replay(development, { minConfidence: 0.95 }, join(root, 'chosen'));
  const policy = JSON.parse(await readFile(join(root, 'chosen', 'policy.json'), 'utf8'));
  assert.deepEqual(policy, freezePolicy(chosen));
  const { developmentKeys, policyFingerprint, ...legacy } = policy.selectedOn;
  assert.ok(policyFingerprint);
  const out = join(root, 'held-out');
  let calls = 0;
  const options = {
    split: 'held-out',
    mode: 'fixture',
    out,
    client: {
      async systemOne() {
        calls++;
        return fixture.response;
      },
    },
  };
  for (const changed of [
    { ...policy, minConfidence: 0.8 },
    { ...policy, selectedOn: { ...policy.selectedOn, developmentKeys: developmentKeys.slice(1) } },
    { ...policy, selectedOn: legacy },
  ])
    await assert.rejects(evaluate('route', [reserved], { ...options, policy: changed }), /frozen/);
  assert.equal(calls, 0);
  await evaluate('route', [entry, reserved], { ...options, policy });
  const heldOut = await readRun(out);
  assert.equal(heldOut.report.review, 1);
  assert.equal((await replay(heldOut)).report.review, 1);
  assert.equal(calls, 1);
  heldOut.policy.minConfidence = 0.8;
  await assert.rejects(replay(heldOut), /threshold changed/);
  await writeFile(join(out, 'run.json'), JSON.stringify(heldOut));
  await assert.rejects(readRun(out), /threshold changed/);
  heldOut.policy = { minConfidence: 0.95, selectedOn: legacy };
  await assert.rejects(replay(heldOut), /policy differs from the recorded run/);
  heldOut.report.evidence.policy = structuredClone(heldOut.policy);
  await writeFile(join(out, 'run.json'), JSON.stringify(heldOut));
  const legacyArchive = await readRun(out);
  assert.equal((await replay(legacyArchive)).report.review, 1);
  legacyArchive.policy.minConfidence = 0.8;
  await assert.rejects(replay(legacyArchive), /policy differs from the recorded run/);
  assert.throws(
    () => parseRun(JSON.stringify(legacyArchive)),
    /policy differs from the recorded run/,
  );
  chosen.policy.minConfidence = 0.5;
  assert.throws(() => freezePolicy(chosen), /policy differs from the recorded run/);
});

test('comparison rejects changed inputs or answer keys and replay rejects changed recipes', async () => {
  const run = await evaluate('route', [entry], { client });
  const changedInput = await evaluate(
    'route',
    [{ ...entry, input: { ...entry.input, request: 'Other' } }],
    { client },
  );
  const changedLabel = await evaluate('route', [{ ...entry, expected: { suggestedRoute: null } }], {
    client,
  });
  assert.throws(() => compare(run, changedInput), /same recipe/);
  assert.throws(() => compare(run, changedLabel), /answer key/);
  await assert.rejects(replay({ ...run, recipeFingerprint: 'different' }), /differs/);
  const playback = replayResponses(run.rows[0].exchanges);
  await assert.rejects(playback.client.systemOne({ state: {}, questions: {} }), /unrecorded/);
  assert.throws(playback.assertComplete, /every recorded/);
});

test('archives detect edits to their dataset instead of trusting stored fingerprints', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-archive-edit-'));
  try {
    const out = join(root, 'run');
    const run = await evaluate('route', [entry], { client, out });
    run.cases[0].expected.suggestedRoute = 'technical';
    await writeFile(join(out, 'run.json'), JSON.stringify(run));
    await assert.rejects(readRun(out), /fingerprints/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('archive rows must match each case once, regardless of row order', async () => {
  const second = { ...entry, id: 'second', expected: { suggestedRoute: 'technical' } };
  const run = await evaluate('route', [entry, second], { client, mode: 'fixture' });
  const [first, last] = run.rows;
  const parseRows = (rows) => parseRun(JSON.stringify({ ...run, rows }));
  assert.equal(parseRows([last, first]).report.correct, 1);
  assert.throws(() => parseRows([first]), /incomplete/);
  assert.throws(() => parseRows([first, first]), /Duplicate archived case ID/);
  assert.throws(() => parseRows([first, { ...last, id: 'other' }]), /incomplete/);
  assert.throws(() => parseRows([first, { ...last, expected: first.expected }]), /inconsistent/);
});

test('archive reports are rebuilt from validated case records', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-archive-report-'));
  try {
    const out = join(root, 'run');
    const run = await evaluate('route', [entry], { client, out });
    run.report.correct = 999;
    await writeFile(join(out, 'run.json'), JSON.stringify(run));
    assert.equal((await readRun(out)).report.correct, 1);
    delete run.rows[0].ready;
    await writeFile(join(out, 'run.json'), JSON.stringify(run));
    await assert.rejects(readRun(out), /ready/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('expected fields can traverse a union result schema', async () => {
  const game = JSON.parse(
    await readFile(new URL('../../recipes/game-action/demo.json', import.meta.url), 'utf8'),
  );
  const run = await evaluate(
    'game-action',
    [
      {
        id: 'move',
        input: game.input,
        expected: { selection: 'action_0' },
        rationale: 'Taking two points wins the game.',
      },
    ],
    { client: { systemOne: async () => game.response } },
  );
  assert.equal(run.report.correct, 1);
  await assert.rejects(
    evaluate('game-action', [{ ...entry, input: game.input, expected: { missing: true } }], {
      client,
    }),
    /unknown result field/,
  );
});

test('numeric action parameters determine correctness, including nested objects and arrays', async () => {
  const expectedAction = { command: 'move', x: 1, path: [{ y: 2 }, 3] };
  const actions = [
    expectedAction,
    { ...expectedAction, x: 9 },
    { ...expectedAction, path: [{ y: 9 }, 3] },
    { ...expectedAction, path: [{ y: 2 }, 9] },
  ];
  for (const [selected, action] of actions.entries()) {
    const run = await evaluate(
      'game-action',
      [
        {
          id: 'coordinate',
          input: { gameState: {}, playerState: {}, legalActions: actions },
          expected: { action: expectedAction },
          rationale: 'The selected coordinates must match exactly.',
        },
      ],
      {
        mode: 'fixture',
        client: {
          systemOne: async () => ({
            model: 'fixture',
            usage: { input_tokens: 0, output_tokens: 0 },
            answers: {
              decision: {
                type: 'choice',
                choice: `action_${selected}`,
                confidence: 1,
                probabilities: Object.fromEntries(
                  actions.map((_, index) => [`action_${index}`, Number(index === selected)]),
                ),
              },
            },
          }),
        },
      },
    );
    assert.deepEqual(run.rows[0].result.action, action);
    assert.equal(run.rows[0].correct, selected === 0);
    assert.equal(run.report.accuracy, Number(selected === 0));
    assert.equal((await replay(run)).report.correct, Number(selected === 0));
  }
});

test('repository comparisons retain nested numeric decisions while excluding result metadata', async () => {
  const { comparableDecision, deepEqual } = await import('../../evals/lib/harness.mjs');
  const result = {
    model: 'fixture',
    confidence: 0.9,
    action: { x: 1, path: [{ y: 2 }] },
  };
  assert.deepEqual(comparableDecision(result, 'game-action'), {
    action: { x: 1, path: [{ y: 2 }] },
  });
  assert.equal(
    deepEqual(
      comparableDecision(result, 'game-action'),
      comparableDecision({ action: { x: 2, path: [{ y: 2 }] } }, 'game-action'),
    ),
    false,
  );
});

test('a recorded request replays even when the SDK question carried an undefined field', async () => {
  const rerankFixture = JSON.parse(
    await readFile(new URL('../../recipes/rerank/demo.json', import.meta.url), 'utf8'),
  );
  const rerankCase = {
    id: 'relevance',
    input: rerankFixture.input,
    expected: { evaluated: rerankFixture.input.items.length },
    rationale: 'Every supplied item is evaluated once.',
  };
  const rerankClient = { systemOne: async () => structuredClone(rerankFixture.response) };
  const root = await mkdtemp(join(tmpdir(), 'jev-archive-undefined-field-'));
  try {
    const out = join(root, 'rerank');
    await evaluate('rerank', [rerankCase], { client: rerankClient, out, mode: 'fixture' });
    const saved = await readRun(out);
    assert.ok(!('criteria' in saved.rows[0].exchanges[0].request.questions.item_0));
    const replayed = await replay(saved);
    assert.equal(replayed.report.correct, 1);
    assert.equal(replayed.report.failed, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
