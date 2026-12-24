import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyticsEnabled, createEventValidator } from '../../site/analytics/events.js';
import { createReporter } from '../../site/analytics/reporter.js';
import { createSearchTracker } from '../../site/analytics/search.js';

test('site analytics respect the deployment switch and stay off in local previews', () => {
  const origin = 'https://jev-recipes.com';
  assert.equal(analyticsEnabled(origin), true);
  assert.equal(analyticsEnabled(origin, 'false'), false);
  assert.equal(analyticsEnabled(origin, 'true', true), false);
  for (const host of ['localhost', '127.0.0.1', '[::1]'])
    assert.equal(analyticsEnabled(`http://${host}:4173`), false);
});

test('browser events only contain approved actions, properties and published IDs', () => {
  const validate = createEventValidator({
    recipes: ['route'],
    collections: ['customer-conversations'],
    examples: ['agent-authority'],
    comparisons: ['jev-1-13-0-vs-jev-1-14-0'],
  });
  for (const event of [
    { event: 'install_copied' },
    { event: 'search_completed', method: 'keyword', results: 1 },
    { event: 'collection_selected', collection: 'customer-conversations' },
    { event: 'ai_prompt_copied', recipe: 'route' },
    { event: 'example_started', example: 'agent-authority' },
    { event: 'benchmark_compared', comparison: 'jev-1-13-0-vs-jev-1-14-0' },
  ]) {
    assert.ok(validate(event));
    assert.equal(validate({ ...event, url: '/?q=private' }), false);
  }
  for (const event of [
    { event: 'recipe_match_completed', source: 'server' },
    { event: '__proto__' },
    { event: 'example_completed', example: 'other' },
    { event: 'ai_prompt_copied', recipe: 'invented-recipe' },
    { event: 'recipe_selected', recipe: 'route', method: 'keyword', firstSelection: 'true' },
    { event: 'search_completed', method: 'keyword', results: 2 },
    { event: 'search_empty', method: 'private description' },
    { event: 'code_copied', recipe: 'route' },
  ])
    assert.equal(validate(event), false);
});

test('reporting omits credentials and referrers, drops private fields and tolerates outages', async () => {
  const requests = [];
  const send = async (url, request) => {
    requests.push({ url, request });
    throw new Error('Offline');
  };
  const report = createReporter({ enabled: true, send });
  await createReporter({ enabled: false, send })('install_copied');
  await report('install_copied', { text: 'private clipboard contents' });
  await report('install_copied');
  assert.equal(requests.length, 1);
  const [{ url, request }] = requests;
  assert.equal(url, '/api/events');
  assert.equal(request.method, 'POST');
  assert.equal(request.mode, 'same-origin');
  assert.equal(request.credentials, 'omit');
  assert.equal(request.referrer, '');
  assert.deepEqual(JSON.parse(request.body), { event: 'install_copied' });
});

test('search metrics count one first selection and copy per result set without visitor IDs', () => {
  const events = [];
  const searches = createSearchTracker((event, properties) =>
    events.push({ event, ...properties }),
  );
  searches.show('keyword', []);
  searches.show('keyword', [{ id: 'route' }, { id: 'rerank' }]);
  assert.equal(events.length, 0);
  searches.select('route');
  searches.copy('route', 'browse');
  searches.select('rerank');
  searches.copy('rerank', 'browse');
  assert.deepEqual(events, [
    { event: 'search_completed', method: 'keyword', results: 2 },
    { event: 'recipe_selected', method: 'keyword', recipe: 'route', firstSelection: true },
    { event: 'code_copied', method: 'keyword', recipe: 'route', firstCopy: true },
    { event: 'recipe_selected', method: 'keyword', recipe: 'rerank', firstSelection: false },
    { event: 'code_copied', method: 'keyword', recipe: 'rerank', firstCopy: false },
  ]);
});

test('a keyword search counts only the last settled result list and ignores cleared input', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const events = [];
  const searches = createSearchTracker((event, fields) => events.push({ event, ...fields }));
  searches.show('keyword', [{ id: 'route' }]);
  t.mock.timers.tick(600);
  searches.show('keyword', []);
  t.mock.timers.tick(700);
  searches.show('keyword', [{ id: 'rerank' }]);
  searches.reset();
  t.mock.timers.tick(700);
  assert.deepEqual(events, [{ event: 'search_empty', method: 'keyword' }]);
});

test('Jev previews never count as selections and unrelated copies have no search attribution', () => {
  const events = [];
  const searches = createSearchTracker((event, properties) =>
    events.push({ event, ...properties }),
  );
  searches.show('jev', []);
  searches.show('jev', [{ id: 'route' }]);
  searches.copy('route', 'browse');
  searches.reset();
  searches.copy('route', 'guide');
  assert.deepEqual(events, [
    { event: 'search_empty', method: 'jev' },
    { event: 'search_completed', method: 'jev', results: 1 },
    { event: 'recipe_matched', recipe: 'route' },
    { event: 'code_copied', method: 'jev', recipe: 'route', firstCopy: true },
    { event: 'code_copied', method: 'guide', recipe: 'route', firstCopy: false },
  ]);
});
