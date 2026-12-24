import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGenerationSummary } from '../../scripts/lib/generation-summary.mjs';

test('the summary counts changed sections across guides and omits unchanged sections', () => {
  const summary = createGenerationSummary();
  assert.deepEqual(summary.lines(), []);
  const before = section('usage', 'Same') + section('input', 'Old') + section('accuracy', '80%');
  summary.recordChange('recipes/route/README.md', before, before.replace('80%', '90%'));
  summary.recordChange(
    'recipes/verify/README.md',
    before,
    before.replace('80%', '92%').replace('Old', 'New'),
  );
  assert.deepEqual(summary.lines(), ['2 accuracy sections', '1 input table']);
});

test('the summary separates catalog introductions from rows and ignores table padding', () => {
  const summary = createGenerationSummary();
  const before = section(
    'catalog',
    '## Agent harness\n\nOld text.\n\n| Recipe |\n| --- |\n| route |',
  );
  const updated = before.replace('Old', 'New').replace('| route |', '| route  |\n| verify |');
  summary.recordChange('recipes/README.md', before, updated);
  assert.deepEqual(summary.lines(), ['1 collection introduction', '1 catalog row']);
});

test('the same description in a category and a collection counts once', () => {
  const summary = createGenerationSummary();
  const table = '| Recipe | Function | Use when |\n| --- | --- | --- |\n| route | route | Old |';
  const before = section('catalog', `## Workflow\n\n${table}\n\n## Harness\n\n${table}`);
  summary.recordChange('recipes/README.md', before, before.replaceAll('Old', 'New'));
  assert.deepEqual(summary.lines(), ['1 catalog description']);
});

test('schema counts distinguish inputs, results and removed files', () => {
  const summary = createGenerationSummary();
  const path = 'catalog/generated/details/';
  const before = JSON.stringify({ inputSchema: { type: 'string' }, resultSchema: {} });
  summary.recordChange(path + 'one.json', before, before.replace('string', 'number'));
  summary.recordChange(path + 'two.json', '', before);
  summary.recordChange(path + 'three.json', '', null);
  assert.deepEqual(summary.lines(), [
    '2 input schemas',
    '1 result schema',
    '1 removed schema file',
  ]);
});

test('page checksum migrations are separate from changes to page dates', () => {
  const summary = createGenerationSummary();
  const page = { hash: 'v2:abc', updatedAt: '2026-12-22' };
  const legacy = { ...page, hash: 'a'.repeat(16) };
  const before = { a: legacy, b: page, c: page, d: page, e: page };
  const after = {
    a: page,
    b: { hash: 'v2:def', updatedAt: '2026-12-23' },
    c: { ...page, hash: 'v2:ghi' },
    d: page,
    f: page,
  };
  summary.recordChange('site/updated.json', JSON.stringify(before), JSON.stringify(after));
  assert.deepEqual(summary.lines(), [
    '1 migrated page checksum',
    '1 page date change',
    '1 same-day page update',
    '1 removed page',
    '1 new page',
  ]);
});

function section(name, body) {
  return `<!-- BEGIN GENERATED: ${name} -->\n\n${body}\n\n<!-- END GENERATED: ${name} -->\n`;
}
