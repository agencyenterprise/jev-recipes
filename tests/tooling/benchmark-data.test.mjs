import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { benchmarkPages, caseDetails } from '../../site/benchmark.mjs';
import { caseChanges } from '../../site/benchmark-data/cases.mjs';
import {
  changedCases,
  compareModels,
  recipeBenchmarks,
} from '../../site/benchmark-data/compare.mjs';
import { benchmarkSchema, recordSchema, historicalId } from '../../site/benchmark-data/schema.mjs';
import { listRecipes } from '../../dist/catalog/index.js';
import { datasetFingerprints } from '../../dist/evaluation/dataset.js';
import { loadValidatedCases } from '../../evals/lib/harness.mjs';
import { benchmarks, records } from '../../site/benchmark-data/index.mjs';
import { identifyRun, recipeRecord } from '../../site/benchmark-data/import.mjs';
import { evaluationModel, verifyPinnedRun } from '../../evals/lib/models.mjs';

test('the first benchmark preserves paired movements and ticket-level routing errors', () => {
  const snapshot = benchmarks.find(({ id }) => id === 'jev-1-13-0-vs-jev-1-14-0');
  assert.deepEqual(snapshot.excluded, ['completion-gate', 'tool-call-gate']);
  assert.equal(snapshot.recipes.length, 34);
  const total = (key) => snapshot.recipes.reduce((sum, recipe) => sum + recipe[key], 0);
  assert.equal(total('cases'), 2283);
  assert.equal(total('gains'), 49);
  assert.equal(total('losses'), 40);
  assert.equal(total('becameReady'), 109);
  assert.equal(total('becameReview'), 49);
  for (const recipe of snapshot.recipes) {
    assert.equal(recipe.after.correct - recipe.before.correct, recipe.gains - recipe.losses);
    assert.equal(
      recipe.after.ready - recipe.before.ready,
      recipe.becameReady - recipe.becameReview,
    );
  }
  const counts = ({ ready, review, wrongReady }) => [ready, review, wrongReady];
  assert.deepEqual(
    snapshot.tickets.map(({ cutoff, before, after }) => [cutoff, counts(before), counts(after)]),
    [
      [0.8, [174, 43, 3], [172, 45, 6]],
      [0.9, [164, 53, 2], [155, 62, 5]],
      [0.95, [153, 64, 2], [140, 77, 3]],
    ],
  );
});

test('public snapshots allow only known recipe names and aggregate data', () => {
  const publicRecipes = new Set(listRecipes().map(({ id }) => id));
  for (const benchmark of benchmarks) {
    const names = [...benchmark.excluded, ...benchmark.recipes.map(({ id }) => id)];
    assert.equal(new Set(names).size, names.length);
    for (const name of names) assert.ok(publicRecipes.has(name), name);
    const privateCopy = structuredClone(benchmark);
    privateCopy.recipes[0].input = 'extra text';
    assert.equal(benchmarkSchema.safeParse(privateCopy).success, false);
  }
});

test('the model records reproduce the original aggregate snapshot in full', async () => {
  const original = JSON.parse(
    await readFile(`site/benchmark-data/snapshots/${historicalId}.json`, 'utf8'),
  );
  const comparison = benchmarks.find((row) => row.id === historicalId);
  assert.deepEqual(comparison, original);
  const reverse = benchmarks.find(
    (row) =>
      row.before.model === original.after.model &&
      row.after.model === original.before.model &&
      !row.id.startsWith('pinned-'),
  );
  for (const [i, row] of comparison.recipes.entries()) {
    assert.deepEqual(reverse.recipes[i], {
      ...row,
      before: row.after,
      after: row.before,
      gains: row.losses,
      losses: row.gains,
      becameReady: row.becameReview,
      becameReview: row.becameReady,
    });
  }
  assert.deepEqual(
    reverse.tickets,
    comparison.tickets.map(({ cutoff, before, after }) => ({
      cutoff,
      before: after,
      after: before,
    })),
  );
});

test('case outcomes are aligned by stable case ID, independent of file order and private text', () => {
  const run = runMetadata(evaluationModel);
  run.rows = [
    { id: 'z', error: 'provider error' },
    { id: 'a', correct: true, ready: true },
    { id: 'b', correct: false, ready: false },
  ];
  const recipe = recipeRecord(run);
  assert.deepEqual(recipe.outcomes, ['correct-ready', 'wrong-review', 'failed']);
  run.rows.reverse();
  assert.deepEqual(recipeRecord(run), recipe);
  assert.ok(!JSON.stringify(recipe).includes('provider error'));
});

test('case changes distinguish losses, gains and readiness without counting failures', () => {
  const from = {
    outcomes: ['correct-ready', 'wrong-ready', 'correct-review', 'failed', 'wrong-ready'],
  };
  const to = {
    outcomes: ['wrong-ready', 'correct-review', 'correct-ready', 'correct-ready', 'wrong-ready'],
  };
  assert.deepEqual(
    [...changedCases(from, to)],
    [
      { number: 1, before: 'correct-ready', after: 'wrong-ready', change: 'lost' },
      { number: 2, before: 'wrong-ready', after: 'correct-review', change: 'gained' },
      { number: 3, before: 'correct-review', after: 'correct-ready', change: 'readiness' },
    ],
  );
});

test('case details name only matching public development cases', async () => {
  const id = 'action-scope';
  const cases = (await loadValidatedCases(id)).filter((entry) => entry.split === 'development');
  const firstId = cases.map((entry) => entry.id).sort()[0];
  const record = (model) => ({
    source: 'pinned',
    version: { model, date: '2026-12-24' },
    split: 'development',
    scoringRevision: 2,
    excluded: [],
    tickets: [],
    recipes: [{ id, ...datasetFingerprints(cases), outcomes: cases.map(() => 'correct-ready') }],
  });
  const from = record('jev-1.13.0');
  const to = record('jev-1.14.0');
  to.recipes[0].outcomes[0] = 'wrong-ready';
  const details = () => caseChanges(compareModels(from, to), [from, to]);
  const matched = await details();
  const change = { number: 1, before: 'correct-ready', after: 'wrong-ready', change: 'lost' };
  assert.deepEqual(matched.recipes, [{ id, changes: [{ ...change, id: firstId }] }]);
  assert.match(caseDetails(matched, id), /Wrong · Ready/);
  for (const run of [from, to]) run.recipes[0].datasetFingerprint = 'archived';
  const archived = await details();
  assert.deepEqual(archived.recipes, [{ id, changes: [change] }]);
  assert.match(caseDetails(archived, id), /Case 1/);
  assert.doesNotMatch(caseDetails(archived, id), /cases\.jsonl/);
});

test('the picker sorts versions numerically and preserves the displayed pair', () => {
  const pair = (from, to) => ({
    ...benchmarks[0],
    id: `pinned-${from}-vs-${to}`,
    before: { ...benchmarks[0].before, model: `jev-1.${from}.0` },
    after: { ...benchmarks[0].after, model: `jev-1.${to}.0` },
  });
  const [{ content }] = benchmarkPages([pair(9, 10), pair(10, 9)]);
  const baseline = content.split('<select>')[1].split('</select>')[0];
  assert.match(baseline, /Jev 1\.10\.0.*selected>Jev 1\.9\.0/);
  assert.match(content, /data-pair="pinned-9-vs-10" selected/);
  assert.match(content, /data-pair="pinned-10-vs-9"/);
});

test('guide rows use the latest comparable catalog run for each model', () => {
  const recipe = { id: 'route', outcomes: ['correct-ready', 'wrong-review'] };
  const record = (model, date, changes = {}) => ({
    source: 'pinned',
    scope: 'catalog',
    version: { model, date },
    scoringRevision: 2,
    recipes: [{ ...recipe, ...changes }],
  });
  const older = record('jev-1.13.0', '2026-12-21', { outcomes: ['wrong-ready', 'wrong-ready'] });
  const first = record('jev-1.13.0', '2026-12-22');
  const second = record('jev-1.14.0', '2026-12-23', {
    outcomes: ['correct-review', 'correct-review'],
  });
  const incompatible = record('jev-1.16.0', '2026-12-22', { datasetFingerprint: 'other' });
  const partial = { ...record('jev-1.16.0', '2026-12-24'), scope: undefined };
  const rows = recipeBenchmarks([older, second, first, incompatible, partial]).get('route');
  assert.deepEqual(rows, [
    { ...first.version, cases: 2, accuracy: 0.5, readyAccuracy: 1, reviewRate: 0.5 },
    { ...second.version, cases: 2, accuracy: 1, readyAccuracy: null, reviewRate: 1 },
  ]);
  assert.equal(recipeBenchmarks(records.filter((row) => row.source === 'historical')).size, 0);
});

test('crossing data, recipe or policy boundaries excludes the affected recipe', () => {
  const [first, second] = records.filter((record) => record.source === 'historical');
  assert.equal(compareModels(first, first), null);
  for (const change of [{ source: 'pinned' }, { scoringRevision: 99 }, { split: 'held-out' }])
    assert.equal(compareModels(first, { ...second, ...change }), null);
  for (const property of [
    'datasetFingerprint',
    'recipeFingerprint',
    'inputFingerprint',
    'answerKeyFingerprint',
    'policyFingerprint',
  ]) {
    const edited = structuredClone(second);
    const recipe = edited.recipes[0];
    recipe[property] = 'different';
    const pair = compareModels(first, edited);
    assert.ok(pair.excluded.includes(recipe.id), property);
    assert.ok(!pair.recipes.some(({ id }) => id === recipe.id), property);
    assert.equal(compareModels(first, { ...edited, recipes: [recipe] }), null);
  }
});

test('one record can be compared directly to multiple candidates without inferring changes through an intermediate version', () => {
  const version = (model, outcomes) => ({
    source: 'pinned',
    version: { model },
    split: 'development',
    scoringRevision: 2,
    tickets: [],
    excluded: [],
    recipes: [{ ...records[0].recipes[0], outcomes }],
  });
  const first = version('jev-1.0.0', ['correct-ready', 'wrong-review', 'failed']);
  const second = version('jev-2.0.0', ['wrong-review', 'correct-ready', 'correct-ready']);
  const third = version('jev-3.0.0', ['correct-ready', 'correct-ready', 'wrong-ready']);
  const earlier = compareModels(first, second).recipes[0];
  assert.equal(earlier.gains, 1);
  assert.equal(earlier.losses, 1);
  const direct = compareModels(first, third).recipes[0];
  assert.equal(direct.losses, 0);
  assert.equal(direct.gains, 1);
  assert.equal(direct.becameReady, 1);
  assert.equal(direct.before.failed, 1);
});

test('pinned records require approved models and reject extra case material', () => {
  const pinned = { ...structuredClone(records[0]), source: 'pinned' };
  pinned.version.model = evaluationModel;
  recordSchema.parse(pinned);
  pinned.recipes[0].input = 'private';
  assert.equal(recordSchema.safeParse(pinned).success, false);
  delete pinned.recipes[0].input;
  pinned.version.model = 'jev-99.0.0';
  assert.equal(recordSchema.safeParse(pinned).success, false);
});

test('every request and returned identity must match the approved model', () => {
  const run = runMetadata(evaluationModel);
  verifyPinnedRun(run, evaluationModel);
  run.rows[0].exchanges[0].request = {};
  assert.throws(() => verifyPinnedRun(run, evaluationModel), /did not pin/);
  assert.throws(() => identifyRun(runMetadata('jev-99.0.0')), /not approved/);
});

test('imports reject defaults, non-live runs and ambiguous model identities', () => {
  const run = runMetadata(evaluationModel);
  const verify = (overrides) => identifyRun({ ...run, ...overrides });
  assert.throws(() => verify({ requestedModel: 'provider-default' }), /explicit request/);
  assert.throws(() => verify({ mode: 'replay' }), /live development/);
  assert.throws(() => verify({ sourceMode: 'fixture' }), /live development/);
  assert.throws(() => verify({ report: { model: 'mixed' } }), /single versioned/);
  assert.throws(
    () => verify({ rows: [...run.rows, ...runMetadata('jev-99.0.0').rows] }),
    /returned model/,
  );
});

function runMetadata(model) {
  return {
    recipe: 'route',
    requestedModel: model,
    split: 'development',
    mode: 'live',
    sourceMode: 'live',
    packageVersion: '0.9.17',
    evaluatedAt: '2026-12-23T00:00:00Z',
    scoringRevision: 2,
    policy: {},
    datasetFingerprint: 'dataset',
    inputFingerprint: 'inputs',
    answerKeyFingerprint: 'answers',
    report: { model },
    rows: [{ exchanges: [{ request: { model }, response: { model } }] }],
  };
}
