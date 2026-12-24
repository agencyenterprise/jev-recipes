import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { exportEvents } from '../../site/analytics/export.mjs';
import { eventColumns } from '../../site/analytics/storage/migrations.mjs';

const range = { start: '2024-02-01T00:00:00.000Z', end: '2024-03-01T00:00:00.000Z' };

test('JSON preserves event types across full pages and waits for a slow reader', async () => {
  const rows = Array.from({ length: 1000 }, (_, i) => ({ id: i * 2 + 1, firstCopy: i === 0 }));
  const { response, store, cursors } = download(rows, { slow: true });
  const done = exportEvents(response, store, range, 'json');
  await setImmediate();
  assert.deepEqual(cursors, [0]);
  response.emit('drain');
  await setImmediate();
  assert.deepEqual(cursors, [0, 999]);
  response.emit('drain');
  await done;
  assert.deepEqual(cursors, [0, 999, 1999]);
  assert.deepEqual(JSON.parse(response.body), rows);
  assert.equal(response.listenerCount('close'), 0);
  assert.equal(response.headers['content-type'], 'application/json; charset=utf-8');
  assert.equal(
    response.headers['content-disposition'],
    'attachment; filename="jev-analytics-2024-02-01-to-2024-02-29.json"',
  );
});

test('CSV writes a single header, quotes text, and neutralizes spreadsheet formulas', async () => {
  const rows = Array.from({ length: 501 }, (_, i) => ({ id: i + 1 }));
  rows[500] = {
    id: 501,
    siteVersion: '  =test("a,b")',
    firstSelection: false,
    results: 0,
    query: 'private',
  };
  const { response, store } = download(rows);
  await exportEvents(response, store, range, 'csv');
  const lines = response.body.trimEnd().split('\r\n');
  assert.equal(lines.length, 502);
  assert.equal(lines[0], eventColumns.join(','));
  assert.ok(lines.at(-1).includes(`"'  =test(""a,b"")"`));
  assert.ok(lines.at(-1).includes(',false,'));
  assert.ok(lines.at(-1).includes(',0,'));
  assert.ok(!response.body.includes('private'));
});

test('empty exports are valid JSON or a CSV header', async () => {
  for (const format of ['json', 'csv']) {
    const { response, store } = download([]);
    await exportEvents(response, store, range, format);
    assert.equal(response.body, format === 'json' ? '[]' : eventColumns.join(',') + '\r\n');
  }
});

test('disconnecting during backpressure stops paging and releases listeners', async () => {
  const rows = Array.from({ length: 501 }, (_, i) => ({ id: i + 1 }));
  const { response, store, cursors } = download(rows, { slow: true });
  const done = exportEvents(response, store, range, 'csv');
  await setImmediate();
  response.destroyed = true;
  response.emit('close');
  await done;
  assert.deepEqual(cursors, [0]);
  assert.equal(response.listenerCount('drain'), 0);
});

function download(rows, { slow = false } = {}) {
  const cursors = [];
  const store = {
    async page(snapshot, afterId, limit) {
      assert.deepEqual(snapshot, range);
      cursors.push(afterId);
      return rows.filter(({ id }) => id > afterId).slice(0, limit);
    },
  };
  const response = Object.assign(new EventEmitter(), {
    body: '',
    writeHead(status, headers) {
      assert.equal(status, 200);
      this.headers = headers;
    },
    write(text) {
      this.body += text;
      return !slow;
    },
    end(text) {
      this.body += text;
    },
  });
  return { response, store, cursors };
}
