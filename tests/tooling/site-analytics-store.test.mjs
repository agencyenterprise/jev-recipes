import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { openAnalyticsStore } from '../../site/analytics/storage/sqlite.mjs';

const period = {
  previousStart: '2026-12-01T00:00:00.000Z',
  start: '2026-12-03T00:00:00.000Z',
  end: '2026-12-05T00:00:00.000Z',
};
const browser = {
  timestamp: period.start,
  siteVersion: '0.10.0',
  schemaVersion: 1,
  source: 'browser',
};
const copy = {
  ...browser,
  event: 'code_copied',
  method: 'jev',
  recipe: 'route',
  firstCopy: true,
};

test('SQLite preserves events across restarts and writes only approved fields', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-analytics-'));
  const filename = join(root, 'analytics.sqlite');
  try {
    const store = openAnalyticsStore(filename);
    try {
      store.record({ ...copy, id: 45, query: 'private text', ip: 'private address' });
      store.record({ ...copy, firstCopy: false });
    } finally {
      store.close();
    }
    assert.equal((await readFile(filename)).includes('private'), false);
    const reopened = openAnalyticsStore(filename);
    try {
      assert.deepEqual(reopened.page(period), [
        { id: 1, ...copy },
        { id: 2, ...copy, firstCopy: false },
      ]);
      assert.equal(reopened.report(period).totals.copies, 2);
    } finally {
      reopened.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('an older site cannot downgrade a newer analytics database', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-analytics-'));
  const filename = join(root, 'analytics.sqlite');
  try {
    const database = new DatabaseSync(filename);
    database.exec('PRAGMA user_version = 999');
    database.close();
    assert.throws(() => openAnalyticsStore(filename), /Unsupported site analytics/);
    const original = new DatabaseSync(filename);
    assert.equal(original.prepare('PRAGMA user_version').get().user_version, 999);
    original.close();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('UTC windows count previous copies separately and exclude the end boundary', (t) => {
  const store = memoryStore(t);
  const earliest = '2026-11-30T23:59:59.999Z';
  store.record({ ...copy, timestamp: earliest });
  store.record({ ...copy, timestamp: period.previousStart });
  store.record({ ...copy, recipe: 'rerank', timestamp: '2026-12-02T23:59:59.999Z' });
  store.record(copy);
  store.record({ ...copy, timestamp: '2026-12-04T01:00:00.000Z', siteVersion: '0.10.1' });
  store.record({ ...copy, timestamp: period.end });
  const report = store.report(period);
  assert.equal(report.firstRecordedAt, earliest);
  assert.equal(report.totals.events, 2);
  assert.deepEqual(report.recipes, [
    { recipe: 'route', selections: 0, copies: 2, previousCopies: 1, installs: 0 },
    { recipe: 'rerank', selections: 0, copies: 0, previousCopies: 1, installs: 0 },
  ]);
  const activity = { selections: 0, copies: 1, installs: 0, searches: 0 };
  assert.deepEqual(report.daily, [
    { day: '2026-12-03', ...activity },
    { day: '2026-12-04', ...activity },
  ]);
  assert.deepEqual(report.releases, [
    { siteVersion: '0.10.1', ...activity },
    { siteVersion: '0.10.0', ...activity },
  ]);
  assert.deepEqual(
    store.page(period).map(({ id }) => id),
    [4, 5],
  );
});

test('search attribution uses first actions while overall counts include repeat copies', (t) => {
  const store = memoryStore(t);
  const selected = { event: 'recipe_selected', method: 'jev', recipe: 'route' };
  for (const event of [
    { event: 'search_completed', method: 'jev', results: 3 },
    { event: 'search_empty', method: 'jev' },
    { ...selected, firstSelection: true },
    { ...selected, firstSelection: false },
    copy,
    { ...copy, firstCopy: false },
    { ...copy, method: 'guide', firstCopy: false },
    { event: 'install_copied' },
    { event: 'install_copied', recipe: 'route' },
    { event: 'github_opened' },
    { event: 'ai_prompt_copied', recipe: 'route' },
    { event: 'evaluation_downloaded', recipe: 'route' },
    { event: 'evidence_viewed', recipe: 'route' },
    { event: 'example_started', example: 'agent-authority' },
    { event: 'example_completed', example: 'agent-authority' },
    { event: 'benchmark_compared', comparison: 'jev-1-13-0-vs-jev-1-14-0' },
  ])
    store.record({ ...browser, ...event });
  const report = store.report(period);
  assert.deepEqual(report.totals, {
    events: 16,
    searches: 2,
    selections: 2,
    copies: 3,
    installs: 2,
    github: 1,
    prompts: 1,
    downloads: 1,
    evidence: 1,
  });
  assert.equal(report.recipes[0].installs, 1);
  assert.deepEqual(report.searches, [
    { method: 'jev', searches: 2, empty: 1, selections: 1, copies: 1 },
  ]);
  assert.deepEqual(report.examples, [{ example: 'agent-authority', starts: 1, completions: 1 }]);
  assert.deepEqual(report.comparisons, [{ comparison: 'jev-1-13-0-vs-jev-1-14-0', views: 1 }]);
});

test('model summaries include aborted matches without duplicating browser searches', (t) => {
  const store = memoryStore(t);
  const match = {
    ...browser,
    source: 'server',
    event: 'recipe_match_completed',
    model: 'jev-1.16.0',
    status: 200,
    batches: 10,
    recipesEvaluated: 248,
    results: 0,
  };
  store.record({ ...match, outcome: 'ready', durationMs: 200, results: 3 });
  store.record({ ...match, outcome: 'review', durationMs: 300 });
  store.record({ ...match, outcome: 'aborted', model: 'unknown', durationMs: 50, status: null });
  const report = store.report(period);
  assert.equal(report.totals.searches, 0);
  assert.deepEqual(report.models, [
    { model: 'jev-1.16.0', requests: 2, ready: 1, review: 1, avgDurationMs: 250 },
    { model: 'unknown', requests: 1, ready: 0, review: 0, avgDurationMs: 50 },
  ]);
  assert.deepEqual(report.outcomes, [
    { outcome: 'aborted', requests: 1 },
    { outcome: 'ready', requests: 1 },
    { outcome: 'review', requests: 1 },
  ]);
  assert.deepEqual(report.dailyMatches, [
    {
      day: '2026-12-03',
      model: 'jev-1.16.0',
      ready: 1,
      review: 1,
      timeouts: 0,
      errors: 0,
      providerLimits: 0,
      responseMs: 250,
    },
  ]);
  store.record({ ...match, outcome: 'timeout', status: 504, durationMs: 25000 });
  const [daily] = store.report(period).dailyMatches;
  assert.equal(daily.timeouts, 1);
  assert.equal(daily.responseMs, 250);
  assert.equal(store.page(period, 2)[0].status, null);
});

test('empty stores have zero counts and exports stay bounded even for tied timestamps', (t) => {
  const store = memoryStore(t);
  const empty = store.report(period);
  assert.equal(empty.firstRecordedAt, null);
  assert.ok(Object.values(empty.totals).every((count) => count === 0));
  for (let i = 0; i < 501; i++) store.record(copy);
  const first = store.page(period, 0, 900);
  assert.equal(first.length, 500);
  assert.deepEqual(store.page(period, first.at(-1).id), [{ id: 501, ...copy }]);
  assert.throws(() => store.page(period, 0, -1), RangeError);
});

function memoryStore(t) {
  const store = openAnalyticsStore(':memory:');
  t.after(() => store.close());
  return store;
}
