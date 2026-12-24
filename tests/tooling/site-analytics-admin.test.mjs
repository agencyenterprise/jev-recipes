import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAnalyticsAdmin, reportRange } from '../../site/analytics/admin.mjs';
import { renderReport } from '../../site/analytics/report.js';
import { openAnalyticsStore } from '../../site/analytics/storage/sqlite.mjs';

const origin = 'https://example.com';
const password = 'test-only-'.repeat(4);
const authorization = 'Basic ' + Buffer.from('admin:' + password).toString('base64');
const history = { report: () => ({ totals: { events: 2 } }), page: () => [] };

test('the dashboard, reports and downloads share the same private access checks', async () => {
  for (const path of ['', 'index.html', 'report.json', 'events.csv', 'events.json']) {
    for (const credentials of [undefined, 'Basic d3Jvbmc6d3Jvbmc=', 'Bearer invalid']) {
      const response = await request(path, { authorization: credentials });
      assert.equal(response.status, 401);
      assert.match(response.headers['www-authenticate'], /^Basic /);
      assert.ok(!response.body.includes(password));
    }
    for (const config of [{ password: undefined }, { password: 'short' }, { history: undefined }])
      assert.equal((await request(path, {}, config)).status, 404);
    assert.equal((await request(path, { host: 'other.example' })).status, 404);
    assert.equal((await request(path, { 'x-forwarded-proto': 'http' })).status, 404);
  }
});

test('authenticated reports and exports use the same date range and reject broken requests', async () => {
  const dates = '?from=2024-02-28&to=2024-02-29';
  const report = await request('report.json' + dates);
  assert.equal(report.status, 200);
  const { range, totals } = JSON.parse(report.body);
  assert.equal(totals.events, 2);
  const forwarded = await request('report.json', {
    host: 'internal:8080',
    'x-forwarded-host': 'example.com',
  });
  assert.equal(forwarded.status, 200);
  assert.deepEqual(range, {
    start: '2024-02-28T00:00:00.000Z',
    end: '2024-03-01T00:00:00.000Z',
    previousStart: '2024-02-26T00:00:00.000Z',
  });
  for (const format of ['json', 'csv']) {
    const exportFile = await request('events.' + format + dates);
    assert.equal(exportFile.status, 200);
    assert.ok(exportFile.headers['content-disposition'].includes('2024-02-28-to-2024-02-29.'));
  }
  assert.equal((await request('events.csv?days=10000')).status, 400);
  assert.equal((await request('analytics.sqlite')).status, 404);
  const broken = {
    report() {
      throw new Error('private storage details');
    },
  };
  const failed = await request('report.json', {}, { history: broken });
  assert.equal(failed.status, 503);
  assert.ok(!failed.body.includes('private storage details'));
});

test('the reporting window includes today in UTC and limits exports to a year', () => {
  const range = (query) =>
    reportRange(new URLSearchParams(query), Date.parse('2024-03-06T20:00:00Z'));
  assert.equal(range('days=7').start, '2024-02-29T00:00:00.000Z');
  assert.equal(range('').end, '2024-03-07T00:00:00.000Z');
  assert.equal(range('days=365').start, '2023-03-08T00:00:00.000Z');
  for (const query of [
    'from=2024-02-30&to=2024-03-01',
    'from=2024-01-01',
    'from=2024-02-02&to=2024-02-01',
    'from=2024-03-06&to=2024-03-07',
    'from=2020-01-01&to=2024-01-01',
  ])
    assert.equal(range(query), undefined);
});

test('the dashboard hides changes without a baseline and escapes labels in historical results', (t) => {
  const store = openAnalyticsStore(':memory:');
  t.after(() => store.close());
  const range = reportRange(new URLSearchParams('from=2024-01-10&to=2024-01-10'));
  const page = () => renderReport({ range, ...store.report(range) });
  assert.match(page(), /No events yet/);
  const base = {
    source: 'browser',
    timestamp: range.start,
    schemaVersion: 1,
    siteVersion: '0.10.0',
  };
  store.record({ ...base, event: 'search_completed', method: 'jev', results: 3 });
  store.record({ ...base, event: 'search_empty', method: 'jev' });
  store.record({ ...base, event: 'code_copied', recipe: 'route', method: 'jev', firstCopy: true });
  store.record({ ...base, event: 'example_started', example: '<script>private</script>' });
  const first = page();
  assert.match(first, /50\.0%/);
  assert.match(first, /&lt;script&gt;/);
  assert.ok(!first.includes('<script>'));
  assert.ok(!first.includes('Biggest gains'));
  store.record({ ...base, timestamp: range.previousStart, event: 'install_copied' });
  assert.match(page(), /Biggest gains/);
  assert.match(page(), /class="gain">\+1/);
});

async function request(path, headers = {}, config = {}) {
  const handle = createAnalyticsAdmin({ origin, password, history, ...config });
  const request = {
    method: 'GET',
    socket: {},
    headers: { host: 'example.com', 'x-forwarded-proto': 'https', authorization, ...headers },
  };
  const response = {
    headers: {},
    setHeader(key, value) {
      this.headers[key] = value;
    },
    writeHead(status, fields) {
      this.status = status;
      Object.assign(this.headers, fields);
    },
    end(body) {
      this.body = body;
    },
  };
  await handle(request, response, new URL('/admin/analytics/' + path, origin));
  assert.equal(response.headers['cache-control'], 'private, no-store');
  return response;
}
