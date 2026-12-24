import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { createEventCollector, createSiteAnalytics } from '../../site/analytics/collector.mjs';
import { createEventValidator } from '../../site/analytics/events.js';

const origin = 'https://example.com';
const event = { event: 'install_copied' };

test('disabling analytics drops cached browser events and removes the search logger', async () => {
  const records = [];
  const analytics = await createSiteAnalytics({
    origin,
    setting: 'false',
    log: (record) => records.push(record),
  });
  assert.equal(analytics.log, undefined);
  assert.equal(await send(analytics.collect), 204);
  assert.deepEqual(records, []);
});

test('the collector records only validated event fields and the browser source', async () => {
  const { collect, records } = fixture();
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    referer: origin + '/?q=private',
    cookie: 'private',
    'x-forwarded-for': '192.0.2.1',
  };
  assert.equal(await send(collect, { headers }), 204);
  assert.deepEqual(records, [{ ...event, source: 'browser' }]);
});

test('the collector rejects invalid submissions without echoing or logging them', async () => {
  const { collect, records } = fixture();
  for (const [options, status] of [
    [{ method: 'GET' }, 405],
    [{ headers: { origin: undefined } }, 403],
    [{ headers: { origin: 'null' } }, 403],
    [{ headers: { origin: origin + '.other.com' } }, 403],
    [{ headers: { 'content-type': 'text/plain' } }, 415],
    [{ url: '/api/events?q=private' }, 400],
    [{ chunks: ['broken'] }, 400],
    [{ chunks: ['null'] }, 400],
    [{ chunks: [JSON.stringify([event])] }, 400],
    [{ chunks: [JSON.stringify({ event: 'unknown' })] }, 400],
    [{ chunks: [JSON.stringify({ ...event, query: 'private' })] }, 400],
    [{ chunks: [JSON.stringify({ ...event, source: 'server' })] }, 400],
    [{ headers: { 'content-length': '1025' } }, 413],
    [{ chunks: ['a'.repeat(512), 'é'.repeat(257)] }, 413],
  ])
    assert.equal(await send(collect, options), status);
  assert.deepEqual(records, []);
});

test('socket and process limits reset together and ignore forwarded addresses', async () => {
  let time = 0;
  const { collect, records } = fixture({ now: () => time, maxPerSocket: 1, maxPerProcess: 2 });
  const socket = {};
  assert.equal(await send(collect, { socket }), 204);
  assert.equal(await send(collect, { socket, headers: { 'x-forwarded-for': '192.0.2.2' } }), 429);
  assert.equal(await send(collect), 204);
  assert.equal(await send(collect), 429);
  time = 60_000;
  assert.equal(await send(collect, { socket }), 204);
  assert.equal(records.length, 3);
});

test('a logging failure does not change the response to a valid event', async () => {
  const { collect } = fixture({
    log() {
      throw new Error('Unavailable');
    },
  });
  assert.equal(await send(collect), 204);
});

function fixture(overrides = {}) {
  const records = [];
  const collect = createEventCollector({
    origin,
    validate: createEventValidator({ recipes: ['route'] }),
    log: (value) => records.push(value),
    ...overrides,
  });
  return { collect, records };
}

async function send(collect, options = {}) {
  const request = Readable.from(options.chunks ?? [JSON.stringify(event)]);
  request.method = options.method ?? 'POST';
  request.url = options.url ?? '/api/events';
  request.socket = options.socket ?? {};
  request.headers = { origin, 'content-type': 'application/json', ...options.headers };
  let status;
  await collect(request, {
    writeHead(code, headers) {
      status = code;
      assert.equal(headers['cache-control'], 'no-store');
    },
    end(body) {
      assert.equal(body, undefined);
    },
  });
  return status;
}
