import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { readPageDates, updateLedgerPath } from '../../scripts/lib/page-dates.mjs';

test('page dates survive the first conversion and subsequent formatting', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'jev-page-dates-'));
  context.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'site'));
  await mkdir(join(root, 'docs'));

  const recipe = { id: 'route', metadata: { title: 'Route' } };
  const usage = [
    '<!-- BEGIN GENERATED: usage -->',
    '',
    '```ts',
    "const entry = { label: 'two words', };",
    '```',
    '',
    '<!-- END GENERATED: usage -->',
  ].join('\n');
  const table = '| Name | Score |\n| --- | --- |\n| route | 90% |';
  const readme = usage + '\n\n' + table;
  const doc = 'Read the [guide](./start.md).\n\n- First\n- Second\n';
  const oldDate = '2020-01-02';
  const legacy = (text) => ({
    updatedAt: oldDate,
    hash: createHash('sha256').update(text).digest('hex').slice(0, 16),
  });
  const ledgerPath = join(root, updateLedgerPath);
  const previous = {
    'recipes/route': legacy(JSON.stringify({ readme, metadata: recipe.metadata })),
    'docs/start': legacy(doc),
  };
  await writeFile(ledgerPath, JSON.stringify(previous));

  const generated = readme.replace("{ label: 'two words', };", '{"label":"two words"}');
  const formatted = readme.replace('| route | 90% |', '| route   |   90% |');
  const docPath = join(root, 'docs/start.md');
  await writeFile(docPath, doc);
  const dates = await readPageDates(root);
  dates.addRecipe(recipe, { original: formatted, content: generated });
  const migrated = JSON.parse(await dates.render(['start']));
  for (const name of Object.keys(previous)) {
    assert.equal(migrated[name].updatedAt, oldDate);
    assert.match(migrated[name].hash, /^v2:[a-f\d]{16}$/);
  }
  await writeFile(ledgerPath, JSON.stringify(migrated));

  const wrapped = doc.replace('the [', 'the\n[').replaceAll('- ', '* ');
  await writeFile(docPath, wrapped);
  const refreshed = await readPageDates(root);
  refreshed.addRecipe(recipe, { original: formatted, content: formatted });
  assert.deepEqual(JSON.parse(await refreshed.render(['start'])), migrated);

  await writeFile(docPath, doc.replace('start.md', 'next.md'));
  for (const content of [generated.replace('90%', '85%'), generated.replace('two ', 'two  ')]) {
    const changed = await readPageDates(root);
    changed.addRecipe(recipe, { original: formatted, content });
    const updated = JSON.parse(await changed.render(['start']));
    assert.notEqual(updated['recipes/route'].updatedAt, oldDate);
    assert.notEqual(updated['docs/start'].updatedAt, oldDate);
  }

  const revised = await readPageDates(root);
  revised.addRecipe(
    { ...recipe, inputSchema: { type: 'object' } },
    { original: readme, content: readme },
  );
  const updated = JSON.parse(await revised.render([]));
  assert.notEqual(updated['recipes/route'].updatedAt, oldDate);
});
