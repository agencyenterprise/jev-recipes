import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, readdir, writeFile, rm, cp, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  validateRecipeGraph,
  readRecipes,
  projectRoot,
  inspectImports,
} from '../../scripts/lib/recipes.mjs';
import ts from 'typescript';
import { replaceSection, writeOutputs, renderExports } from '../../scripts/lib/generate.mjs';
import { scaffoldRecipe, scaffoldFromSpec, starterSpec } from '../../scripts/new-recipe.mjs';
import { renderDocs } from '../../scripts/lib/docs.mjs';
import { createGenerationSummary } from '../../scripts/lib/generation-summary.mjs';
import { siteDocPath, siteDocs } from '../../scripts/lib/site-docs.mjs';

const recipe = (id, uses = [], related = []) => ({
  id,
  metadata: { uses, related },
  dependencies: uses,
});

test('dependency checks distinguish navigation links from execution and reject invalid graphs', () => {
  assert.doesNotThrow(() =>
    validateRecipeGraph([
      recipe('one', [], [{ id: 'two', reason: 'Alternative.' }]),
      recipe('two', [], [{ id: 'one', reason: 'Alternative.' }]),
    ]),
  );
  assert.throws(() => validateRecipeGraph([recipe('one'), recipe('one')]), /Duplicate/);
  assert.throws(
    () => validateRecipeGraph([recipe('one', ['missing'])]),
    /Invalid recipe reference/,
  );
  assert.throws(() => validateRecipeGraph([recipe('one', ['one'])]), /Invalid recipe reference/);
  assert.throws(
    () => validateRecipeGraph([recipe('one', ['two']), recipe('two', ['one'])]),
    /Circular/,
  );
  assert.throws(
    () => validateRecipeGraph([{ ...recipe('one'), dependencies: ['two'] }, recipe('two')]),
    /must match/,
  );
  assert.throws(
    () => validateRecipeGraph([recipe('one', [], [{ id: 'missing', reason: 'Typo.' }])]),
    /Invalid recipe reference/,
  );
});

test('documentation generation preserves authored prose and refuses ambiguous markers', () => {
  const original =
    'Keep before.\n<!-- BEGIN GENERATED: test -->\nOld.\n<!-- END GENERATED: test -->\nKeep after.';
  const updated = replaceSection(original, 'test', 'New.');
  assert.ok(updated.startsWith('Keep before.\n'));
  assert.ok(updated.endsWith('\nKeep after.'));
  assert.equal(replaceSection(updated, 'test', 'New.'), updated);
  assert.throws(() => replaceSection('No markers.', 'test', 'New.'));
  assert.throws(() => replaceSection(original + original, 'test', 'New.'));
});

async function writePublishedDocs(root) {
  await mkdir(join(root, 'docs'), { recursive: true });
  for (const name of siteDocs)
    await writeFile(join(root, siteDocPath(name)), `# ${name}\n\nFixture guide.\n`);
}

test('psychology documentation follows recipe tags without changing category membership or counts', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-topic-docs-'));
  try {
    await mkdir(join(root, 'recipes'));
    await writePublishedDocs(root);
    await writeFile(
      join(root, 'README.md'),
      '<!-- BEGIN GENERATED: summary -->\n<!-- END GENERATED: summary -->',
    );
    await writeFile(
      join(root, 'recipes/README.md'),
      '<!-- BEGIN GENERATED: catalog -->\n<!-- END GENERATED: catalog -->',
    );
    const records = ['tagged-example', 'other-example'].map((id, index) => ({
      id,
      functionName: index === 0 ? 'taggedExample' : 'otherExample',
      metadata: {
        category: index === 0 ? 'support' : 'conversation',
        tags: index === 0 ? ['psychology'] : [],
        description: 'An example decision.',
        useWhen: 'You need an example.',
        related: [],
      },
      fixture: { input: { text: 'Example input.' } },
      result: {},
      inputSchema: { type: 'object', properties: { text: { type: 'string' } } },
    }));
    for (const { id } of records) {
      await mkdir(join(root, 'recipes', id));
      await writeFile(
        join(root, 'recipes', id, 'README.md'),
        '<!-- BEGIN GENERATED: usage -->\n<!-- END GENERATED: usage -->\n' +
          '<!-- BEGIN GENERATED: input -->\n<!-- END GENERATED: input -->',
      );
    }
    const files = await renderDocs(root, records);
    const catalog = files.get('recipes/README.md');
    const [categories, collection] = catalog.split('## Psychology & behavior');
    assert.match(files.get('README.md'), /2 focused recipes/);
    assert.match(categories, /2 recipes\./);
    assert.match(categories, /## Customer support[\s\S]*tagged-example/);
    assert.match(collection, /tagged-example/);
    assert.ok(!collection.includes('other-example'));

    records[0].metadata.tags = [];
    records[1].metadata.tags = ['psychology'];
    const moved = (await renderDocs(root, records))
      .get('recipes/README.md')
      .split('## Psychology & behavior')[1];
    assert.match(moved, /other-example/);
    assert.ok(!moved.includes('tagged-example'));
    records[1].metadata.tags = [];
    assert.ok(
      !(await renderDocs(root, records)).get('recipes/README.md').includes('## Psychology'),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('measured accuracy sections render from eval snapshots and demand markers when one exists', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-accuracy-docs-'));
  try {
    await mkdir(join(root, 'recipes/measured'), { recursive: true });
    await mkdir(join(root, 'recipes/unmeasured'), { recursive: true });
    await mkdir(join(root, 'evals/results'), { recursive: true });
    await writePublishedDocs(root);
    await writeFile(
      join(root, 'README.md'),
      '<!-- BEGIN GENERATED: summary -->\n<!-- END GENERATED: summary -->',
    );
    await writeFile(
      join(root, 'recipes/README.md'),
      '<!-- BEGIN GENERATED: catalog -->\n<!-- END GENERATED: catalog -->',
    );
    const markers =
      '<!-- BEGIN GENERATED: usage -->\n<!-- END GENERATED: usage -->\n' +
      '<!-- BEGIN GENERATED: input -->\n<!-- END GENERATED: input -->\n' +
      '<!-- BEGIN GENERATED: accuracy -->\n<!-- END GENERATED: accuracy -->';
    await writeFile(join(root, 'recipes/measured/README.md'), markers);
    await writeFile(join(root, 'recipes/unmeasured/README.md'), markers);
    await writeFile(
      join(root, 'evals/results/measured.json'),
      JSON.stringify({
        recipe: 'measured',
        evidence: {
          mode: 'live',
          sourceMode: 'live',
          scoringRevision: 2,
          evaluatedAt: '2026-09-28T00:00:00.000Z',
          packageVersion: 'test',
          split: 'development',
          recipeFingerprint: 'test',
          provenance: [{ method: 'author-synthetic', source: 'Formatting test only.', cases: 0 }],
        },
        latencyMs: { p50: 1, p95: 2 },
        usage: { input_tokens: 0, output_tokens: 0, requests: 0 },
        model: 'jev-test',
        cases: 40,
        accuracy: 0.925,
        contestedAccuracy: 0.6,
        adversarialAccuracy: null,
        thresholdEvaluation: 'recipe-replay',
        thresholds: [0.5, 0.6, 0.7, 0.8, 0.9, 0.95].map((minConfidence) => ({
          minConfidence,
          deferRate: minConfidence >= 0.8 ? 0.25 : 0.1,
          readyAccuracy: minConfidence >= 0.8 ? 0.97 : 0.93,
        })),
        suggestedMinConfidence: 0.8,
        items: 200,
        itemAccuracy: 0.985,
      }),
    );
    const record = (id) => ({
      id,
      functionName: id,
      metadata: {
        category: 'support',
        tags: [],
        description: 'An example decision.',
        useWhen: 'You need an example.',
        related: [],
      },
      fixture: { input: { text: 'Example input.' } },
      result: {},
      inputSchema: { type: 'object', properties: { text: { type: 'string' } } },
    });
    const files = await renderDocs(root, [record('measured'), record('unmeasured')]);
    const measured = files.get('recipes/measured/README.md');
    assert.match(measured, /40 golden cases against `jev-test`: \*\*93% accurate\*\*/);
    assert.match(measured, /contested cases 60%/);
    assert.match(measured, /Across the 200 individual items, \*\*99%\*\*/);
    assert.ok(!measured.includes('adversarial'));
    assert.match(measured, /\| 0\.8 \| 25% \| 97% \|/);
    assert.match(measured, /lowest threshold reaching 95% accuracy on ready results is 0\.8/);
    assert.match(files.get('recipes/unmeasured/README.md'), /no saved accuracy report/);
    assert.match(measured, /evaluation\.md#refresh-development-results/);

    const folder = join(root, 'site/benchmark-data/records');
    await mkdir(folder, { recursive: true });
    const digest = 'a'.repeat(64);
    const model = 'jev-1.14.0';
    const date = '2026-12-24';
    await writeFile(
      join(folder, `pinned-${model}-${date}.json`),
      JSON.stringify({
        source: 'pinned',
        scope: 'catalog',
        version: { model, date, packageVersion: '0.9.17' },
        split: 'development',
        scoringRevision: 2,
        excluded: [],
        tickets: [],
        recipes: [
          {
            id: 'unmeasured',
            recipeFingerprint: digest,
            datasetFingerprint: digest,
            inputFingerprint: digest,
            answerKeyFingerprint: digest,
            policyFingerprint: digest,
            outcomes: ['correct-review', 'wrong-review'],
          },
        ],
      }),
    );
    const path = 'recipes/unmeasured/README.md';
    const regenerated = (await renderDocs(root, [record('unmeasured')])).get(path);
    assert.match(regenerated, /jev-1\.14\.0` \| 2026-12-24 \| 2 \| 50% \| n\/a \| 100%/);
    assert.doesNotMatch(regenerated, /no saved accuracy report/);
    await writeFile(join(root, path), regenerated);
    assert.equal((await renderDocs(root, [record('unmeasured')])).get(path), regenerated);

    await writeFile(
      join(root, 'evals/results/measured.json'),
      JSON.stringify({
        recipe: 'measured',
        evidence: {
          mode: 'live',
          sourceMode: 'live',
          scoringRevision: 2,
          evaluatedAt: '2026-09-28T00:00:00.000Z',
          packageVersion: 'test',
          split: 'development',
          recipeFingerprint: 'test',
          provenance: [{ method: 'author-synthetic', source: 'Formatting test only.', cases: 0 }],
        },
        latencyMs: { p50: 1, p95: 2 },
        usage: { input_tokens: 0, output_tokens: 0, requests: 0 },
        model: 'jev-test',
        cases: 10,
        accuracy: 0.8,
        contestedAccuracy: null,
        adversarialAccuracy: null,
        thresholdEvaluation: 'not-applicable',
        thresholds: [],
        suggestedMinConfidence: null,
      }),
    );
    const uncalibrated = (await renderDocs(root, [record('measured')])).get(
      'recipes/measured/README.md',
    );
    assert.match(uncalibrated, /\*\*80% accurate\*\* overall\./);
    assert.match(uncalibrated, /no minConfidence setting/);
    assert.ok(!uncalibrated.includes('individual items'));

    const snapshotPath = join(root, 'evals/results/measured.json');
    const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'));
    await writeFile(
      snapshotPath,
      JSON.stringify({ ...snapshot, thresholdEvaluation: 'unavailable' }),
    );
    const withdrawn = (await renderDocs(root, [record('measured')])).get(
      'recipes/measured/README.md',
    );
    assert.match(withdrawn, /Confidence-threshold results are not available for this saved run/);
    assert.match(withdrawn, /80% accurate/);
    assert.ok(!withdrawn.includes('Deferred to review'));

    await writeFile(
      join(root, 'recipes/measured/README.md'),
      '<!-- BEGIN GENERATED: usage -->\n<!-- END GENERATED: usage -->\n' +
        '<!-- BEGIN GENERATED: input -->\n<!-- END GENERATED: input -->',
    );
    await assert.rejects(renderDocs(root, [record('measured')]), /add a "## Measured accuracy"/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('generation preserves formatting and still detects changes inside generated content', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-generated-layout-'));
  try {
    const guide = [
      '# Keep my spacing   ',
      '',
      '<!-- BEGIN GENERATED: usage -->',
      '',
      '```ts',
      "const example = { label: 'two words', };",
      '```',
      '',
      '<!-- END GENERATED: usage -->',
      '',
      '<!-- BEGIN GENERATED: input -->',
      '',
      '| Field   | Shape  |',
      '| ------- | ------ |',
      '| request | string |',
      '',
      '<!-- END GENERATED: input -->',
      '',
    ].join('\n');
    const usage = replaceSection(
      guide,
      'usage',
      '```ts\nconst example = {"label":"two words"};\n```',
    );
    const input = '| Field | Shape |\n| --- | --- |\n| request | string |';
    const generated = replaceSection(usage, 'input', input);
    const outputs = new Map([
      ['README.md', generated],
      ['generated.ts', "export type { Name } from './types.js';\n"],
      ['data.json', '{"text":"two words"}'],
    ]);
    await writeFile(join(root, 'README.md'), guide);
    await writeFile(join(root, 'generated.ts'), 'export type {\n  Name,\n} from "./types.js";\n');
    await writeFile(join(root, 'data.json'), '{ "text": "two words" }\n');
    const summary = createGenerationSummary();
    assert.deepEqual(await writeOutputs(root, outputs, true, summary.recordChange), []);
    assert.deepEqual(await writeOutputs(root, outputs, false, summary.recordChange), []);
    assert.deepEqual(summary.lines(), []);

    const changed = input.replace('request', 'message');
    outputs.set('README.md', replaceSection(generated, 'input', changed));
    outputs.set('generated.ts', "export { Name } from './types.js';\n");
    outputs.set('data.json', '{"text":"two  words"}');
    await assert.rejects(writeOutputs(root, outputs, true), /Generated files are stale/);
    assert.equal(await readFile(join(root, 'README.md'), 'utf8'), guide);
    const written = await writeOutputs(root, outputs, false, summary.recordChange);
    assert.deepEqual(written, [...outputs.keys()]);
    assert.ok(summary.lines().includes('1 input table'));
    assert.ok(!summary.lines().includes('1 usage section'));
    assert.equal(
      await readFile(join(root, 'README.md'), 'utf8'),
      replaceSection(guide, 'input', changed),
    );
    assert.equal(await readFile(join(root, 'data.json'), 'utf8'), outputs.get('data.json'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('check mode detects stale files without rewriting them, and generation is idempotent', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-generated-check-'));
  try {
    await mkdir(join(root, 'catalog/generated/details'), { recursive: true });
    await writeFile(join(root, 'package.json'), '{}\n');
    const files = new Map([
      ['generated.ts', 'export const value = 1;\n'],
      ['catalog/generated/details/one.json', '{"type":"object"}'],
    ]);
    assert.equal((await writeOutputs(root, files)).length, 2);
    assert.equal((await writeOutputs(root, files)).length, 0);
    await writeFile(join(root, 'generated.ts'), 'export const value = 2;\n');
    await assert.rejects(writeOutputs(root, files, true), /Generated files are stale/);
    assert.equal(await readFile(join(root, 'generated.ts'), 'utf8'), 'export const value = 2;\n');
    await writeFile(join(root, 'catalog/generated/details/removed.json'), '{}\n');
    await assert.rejects(writeOutputs(root, files, true), /removed.json/);
    await writeOutputs(root, files);
    await assert.rejects(readFile(join(root, 'catalog/generated/details/removed.json')), {
      code: 'ENOENT',
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('scaffolding keeps tests separate and never overwrites an existing recipe', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-scaffold-check-'));
  try {
    await scaffoldRecipe(root, 'sample-check');
    const source = await readFile(join(root, 'recipes/sample-check/index.ts'), 'utf8');
    assert.match(source, /export async function sampleCheck/);
    assert.match(
      await readFile(join(root, 'tests/recipe/sample-check.test.ts'), 'utf8'),
      /testClassification|createJevClient/,
    );
    await assert.rejects(scaffoldRecipe(root, 'sample-check'), /Already exists/);
    assert.equal(await readFile(join(root, 'recipes/sample-check/index.ts'), 'utf8'), source);
    await assert.rejects(scaffoldRecipe(root, '../escape'), /kebab-case/);
    await assert.rejects(scaffoldRecipe(root, 'default'), /valid TypeScript/);
    await assert.rejects(scaffoldRecipe(root, 'odd-kind', 'ranking'), /Unknown recipe kind/);
    await scaffoldRecipe(root, 'sample-score', 'score');
    assert.match(
      await readFile(join(root, 'recipes/sample-score/index.ts'), 'utf8'),
      /evaluateScore/,
    );
    assert.match(
      await readFile(join(root, 'tests/recipe/sample-score.test.ts'), 'utf8'),
      /testScore/,
    );
    await scaffoldRecipe(root, 'sample-gate', 'gate');
    assert.match(
      await readFile(join(root, 'recipes/sample-gate/index.ts'), 'utf8'),
      /evaluateGate/,
    );
    assert.match(
      await readFile(join(root, 'tests/recipe/sample-gate.test.ts'), 'utf8'),
      /testGate/,
    );
    await scaffoldRecipe(root, 'sample-compare', 'comparison');
    assert.match(
      await readFile(join(root, 'recipes/sample-compare/index.ts'), 'utf8'),
      /evaluateComparison/,
    );
    await scaffoldRecipe(root, 'sample-labels', 'labels');
    assert.match(
      await readFile(join(root, 'recipes/sample-labels/index.ts'), 'utf8'),
      /evaluateLabels/,
    );
    assert.match(
      await readFile(join(root, 'tests/recipe/sample-labels.test.ts'), 'utf8'),
      /testLabels/,
    );
    const exports = renderExports([{ id: 'sample-check' }]);
    assert.deepEqual(exports['./sample-check'], {
      types: './dist/recipes/sample-check/index.d.ts',
      import: './dist/recipes/sample-check/index.js',
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('reserved package names are rejected before scaffolding writes any files', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-reserved-scaffold-'));
  try {
    for (const id of ['client', 'ai-sdk', 'langchain', 'catalog', 'evaluation']) {
      const reservedName = new RegExp(`Recipe ID ${id} is reserved for a package export`);
      await assert.rejects(scaffoldRecipe(root, id), reservedName);
      await assert.rejects(scaffoldFromSpec(root, starterSpec(id, 'choice')), reservedName);
      assert.deepEqual(await readdir(root), []);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('recipe discovery rejects manually created folders using reserved package names', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-reserved-discovery-'));
  try {
    for (const id of ['ai-sdk', 'langchain', 'catalog', 'evaluation']) {
      const directory = join(root, 'recipes', id);
      await mkdir(directory, { recursive: true });
      await assert.rejects(
        readRecipes(root),
        new RegExp(`Recipe ID ${id} is reserved for a package export`),
      );
      await rm(directory, { recursive: true });
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('export generation rejects collisions instead of replacing existing entry points', () => {
  for (const id of ['client', 'ai-sdk', 'langchain', 'catalog', 'evaluation', 'package.json'])
    assert.throws(() => renderExports([{ id }]), /Duplicate package export/);
  assert.throws(
    () => renderExports([{ id: 'sample-check' }, { id: 'sample-check' }]),
    /Duplicate package export/,
  );
  const exports = renderExports([{ id: 'sample-check' }]);
  assert.equal(exports['./client'].import, './dist/src/create-client.js');
  assert.equal(exports['./ai-sdk'].import, './dist/adapters/ai-sdk/index.js');
  assert.equal(exports['./langchain'].import, './dist/adapters/langchain/index.js');
  assert.equal(exports['./sample-check'].import, './dist/recipes/sample-check/index.js');
});

test('a new recipe is discovered from source without a prior build or manual registration', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jev-source-check-'));
  try {
    await cp(join(projectRoot, 'src'), join(root, 'src'), { recursive: true });
    await cp(join(projectRoot, 'tsconfig.json'), join(root, 'tsconfig.json'));
    await writeFile(join(root, 'package.json'), '{"type":"module"}');
    await symlink(join(projectRoot, 'node_modules'), join(root, 'node_modules'), 'dir');
    await scaffoldRecipe(root, 'fresh-decision');
    const records = await readRecipes(root);
    assert.equal(records.length, 1);
    assert.equal(records[0].functionName, 'freshDecision');
    assert.ok(records[0].types.includes('FreshDecisionInput'));
    assert.deepEqual(records[0].inputSchema.required, ['text', 'requirement']);
    assert.equal(records[0].result.verdict, 'matched');
    const metadataPath = join(root, 'recipes/fresh-decision/metadata.ts');
    const metadata = await readFile(metadataPath, 'utf8');
    await writeFile(metadataPath, metadata.replace("id: 'fresh-decision'", "id: 'wrong-id'"));
    await assert.rejects(readRecipes(root), /disagrees with metadata ID/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('import checks enforce public recipe boundaries and ignore type-only dependencies', () => {
  const root = '/tmp/jev-import-boundaries';
  const program = (source) => ({
    getSourceFiles: () => [
      ts.createSourceFile(join(root, 'recipes/one/index.ts'), source, ts.ScriptTarget.Latest, true),
    ],
  });
  assert.deepEqual(
    inspectImports(program("import { two } from '../two/index.js';"), root, ['one', 'two']).get(
      'one',
    ),
    ['two'],
  );
  assert.deepEqual(
    inspectImports(program("import { type TwoInput } from '../two/index.js';"), root, [
      'one',
      'two',
    ]).get('one'),
    [],
  );
  for (const source of [
    "import { two } from '../two/schema.js';",
    "import { listRecipes } from '../../catalog/index.js';",
    "import { two } from '../../src/index.js';",
    "import { two } from 'jev-recipes';",
  ]) {
    assert.throws(() => inspectImports(program(source), root, ['one', 'two']));
  }
});
