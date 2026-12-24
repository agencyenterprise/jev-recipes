import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { examples } from '../../site/examples-data.mjs';

test('the gallery covers the documented examples and the integrations runner once each', async () => {
  const guide = await readFile('examples/README.md', 'utf8');
  const folders = new Set(['integrations']);
  for (const [, id] of guide.matchAll(/\]\(([a-z0-9-]+)\/README\.md\)/g)) folders.add(id);
  assert.deepEqual(examples.map(({ id }) => id).sort(), [...folders].sort());
});

test('each example links to its source and the recipes used in its scenarios', async () => {
  for (const { id, source, recipes, scenarios } of examples) {
    assert.ok(source.startsWith(`examples/${id}/`), source);
    assert.ok((await stat(source)).isFile(), source);
    const labels = scenarios.map(({ label }) => label);
    assert.ok(labels.length && new Set(labels).size === labels.length, id);
    const steps = scenarios.flatMap(({ steps }) => steps);
    const referenced = new Set(steps.map(({ recipe }) => recipe));
    assert.deepEqual([...recipes].sort(), [...referenced].sort(), id);
    for (const recipe of recipes)
      assert.ok((await stat(`recipes/${recipe}/index.ts`)).isFile(), recipe);
  }
});
