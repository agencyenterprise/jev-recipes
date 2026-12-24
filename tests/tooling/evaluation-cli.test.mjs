import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { projectRoot } from '../../scripts/lib/recipes.mjs';
import { auditEvidence } from '../../scripts/lib/evidence-audit.mjs';
import { readRun } from '../../dist/evaluation/index.js';
import { evaluationModel } from '../../evals/lib/models.mjs';

const execute = promisify(execFile);

test('a daily benchmark reuses matching evidence and protects the saved snapshot', async () => {
  await withBenchmarkProject(async ({ root, evaluate, benchmark, records }) => {
    const calls = join(root, 'provider-calls.jsonl');
    await assert.rejects(benchmark('jev-1.15.0'), /not approved/);
    await assert.rejects(readFile(calls), { code: 'ENOENT' });
    await evaluate('route');
    const baselinePath = join(root, 'evals/baselines/route.json');
    const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
    assert.equal(baseline.model, 'jev-1.13.0');
    await writeFile(calls, '');

    const output = await benchmark(baseline.model);
    assert.match(output, /Reused route/);
    assert.match(output, /Verified pinned-jev-1\.13\.0/);
    const [name] = await readdir(records);
    const snapshot = JSON.parse(await readFile(join(records, name), 'utf8'));
    assert.equal(snapshot.scope, 'catalog');
    assert.equal((await readdir(join(root, 'evals/evidence/route'))).length, 1);
    assert.deepEqual(
      snapshot.recipes.map(({ id }) => id),
      ['route'],
    );
    await assert.rejects(benchmark(baseline.model), /already exists/);
    assert.equal(await readFile(calls, 'utf8'), '');

    await benchmark('jev-1.14.0');
    assert.match(await readFile(calls, 'utf8'), /jev-1\.14\.0/);
    assert.equal((await readdir(records)).length, 2);
    assert.deepEqual(JSON.parse(await readFile(baselinePath, 'utf8')), baseline);
    const modelPath = join(root, 'evals/baselines/jev-1.14.0/route.json');
    const comparison = JSON.parse(await readFile(modelPath, 'utf8'));
    assert.equal(comparison.model, 'jev-1.14.0');
    const detailed = JSON.parse(await readFile(join(root, 'evals/results/route.json'), 'utf8'));
    assert.deepEqual(detailed, baseline);
    assert.equal((await readdir(join(root, 'evals/evidence/route'))).length, 2);
    const guide = await readFile(join(root, 'recipes/route/README.md'), 'utf8');
    assert.match(guide, /### Development benchmarks/);
    for (const model of [baseline.model, comparison.model]) {
      const row = guide.split('\n').find((line) => line.startsWith(`| \`${model}\``));
      assert.match(row, /\|\s*50\s*\|\s*100%\s*\|\s*100%\s*\|\s*12%\s*\|/);
    }
    await writeFile(calls, '');
    await assert.rejects(
      evaluate('route', '--check', '--model', 'jev-1.16.0'),
      /no matching baseline/,
    );
    assert.equal(await readFile(calls, 'utf8'), '');
    await evaluate('route', '--check', '--model', comparison.model);
    const requests = (await readFile(calls, 'utf8')).trim().split('\n').map(JSON.parse);
    assert.equal(requests.length, 50);
    assert.ok(requests.every((request) => request.model === comparison.model));
    assert.deepEqual(JSON.parse(await readFile(modelPath, 'utf8')), comparison);
  });
});

test('a snapshot write failure rolls back guides and baselines and permits an offline retry', async () => {
  await withBenchmarkProject(async ({ root, benchmark, records }) => {
    const guide = join(root, 'recipes/route/README.md');
    const report = join(root, 'evals/results/route.json');
    const baseline = join(root, 'evals/baselines/route.json');
    const originalGuide = await readFile(guide, 'utf8');
    const originalReport = await readFile(report, 'utf8');
    await rm(records, { recursive: true });
    await assert.rejects(benchmark(evaluationModel), /ENOENT/);
    assert.equal(await readFile(guide, 'utf8'), originalGuide);
    assert.equal(await readFile(report, 'utf8'), originalReport);
    await assert.rejects(readFile(baseline), { code: 'ENOENT' });

    const calls = join(root, 'provider-calls.jsonl');
    await writeFile(calls, '');
    await mkdir(records);
    assert.match(await benchmark(evaluationModel), /Reused route/);
    assert.equal(await readFile(calls, 'utf8'), '');
    assert.equal(await readFile(baseline, 'utf8'), await readFile(report, 'utf8'));
    assert.match(await readFile(guide, 'utf8'), /### Development benchmarks/);
    assert.equal((await readdir(join(root, 'evals/evidence/route'))).length, 1);
  });
});

test('a benchmark adds model accuracy while protecting the held-out report', async () => {
  await withBenchmarkProject(async ({ root, benchmark }) => {
    const guidePath = join(root, 'recipes/route/README.md');
    const notes = '\n## Local notes\n\n```js\nconst  keepMySpacing = "two  words"\n```\n';
    const before = (await readFile(guidePath, 'utf8')) + notes;
    await writeFile(guidePath, before);
    const path = join(root, 'evals/results/route.json');
    const previous = JSON.parse(await readFile(path, 'utf8'));
    previous.evidence.split = 'held-out';
    const original = JSON.stringify(previous);
    await writeFile(path, original);
    await benchmark(evaluationModel);
    assert.equal(await readFile(path, 'utf8'), original);
    const guide = await readFile(guidePath, 'utf8');
    const accuracy = /<!-- BEGIN GENERATED: accuracy -->[\s\S]*?<!-- END GENERATED: accuracy -->/;
    assert.equal(guide.replace(accuracy, ''), before.replace(accuracy, ''));
    assert.match(guide, /### Development benchmarks[\s\S]+### Held-out results/);
    const baseline = JSON.parse(await readFile(join(root, 'evals/baselines/route.json'), 'utf8'));
    assert.equal(baseline.evidence.split, 'development');
    assert.equal(baseline.model, evaluationModel);
  });
});

test('retrying a benchmark skips completed recipes and never saves a partial snapshot', async () => {
  await withBenchmarkProject(async ({ root, benchmark, records }) => {
    await cp(join(projectRoot, 'evals/action-scope'), join(root, 'evals/action-scope'), {
      recursive: true,
    });
    const guide = join(root, 'recipes/action-scope/README.md');
    await mkdir(dirname(guide), { recursive: true });
    await writeFile(guide, '# Action scope\n\n## Reuse\n');
    const cases = await readFile(join(root, 'evals/route/cases.jsonl'), 'utf8');
    const failure = JSON.parse(cases.split('\n')[0]).input.request;
    const failures = join(root, 'provider-failures.json');
    await writeFile(failures, JSON.stringify([failure]));
    await assert.rejects(benchmark('jev-1.16.0'), /route: 1 of \d+ cases failed/);
    assert.deepEqual(await readdir(records), []);
    assert.equal(await readFile(guide, 'utf8'), '# Action scope\n\n## Reuse\n');
    await assert.rejects(readdir(join(root, 'evals/baselines')), { code: 'ENOENT' });

    await writeFile(failures, '[]');
    const output = await benchmark('jev-1.16.0');
    assert.match(output, /Reused action-scope/);
    assert.match(output, /Recorded route/);
    assert.match(output, /with 2 recipes/);
    assert.equal((await readdir(records)).length, 1);
    assert.match(
      await readFile(guide, 'utf8'),
      /## Measured accuracy[\s\S]*jev-1\.16\.0[\s\S]*## Reuse/,
    );
  });
});

test('a focused evaluation requires an explicit selection before spending quota', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await assert.rejects(evaluate(), /make evals-benchmark-/);
    await assert.rejects(evaluate('route', '--model', evaluationModel), /with --check/);
    await assert.rejects(readFile(join(root, 'provider-calls.jsonl')), { code: 'ENOENT' });
  });
});

test('--benchmark-model archives one pinned batch without updating the project', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await cp(join(projectRoot, 'evals/action-scope'), join(root, 'evals/action-scope'), {
      recursive: true,
    });
    const report = join(root, 'evals/results/route.json');
    const guide = join(root, 'recipes/route/README.md');
    const originalReport = await readFile(report, 'utf8');
    const originalGuide = await readFile(guide, 'utf8');
    const model = 'jev-1.13.0';
    const output = await evaluate(
      '--benchmark-model',
      model,
      'route',
      'action-scope',
      '--concurrency',
      '2',
    );
    const batch = output.match(/--batch (\d{13})/)[1];
    const runs = join(root, 'evals/runs');
    const names = await readdir(runs);
    assert.equal(names.length, 2);
    for (const id of ['route', 'action-scope']) {
      const name = names.find((name) => name.startsWith(`${id}-${batch}-`));
      assert.ok(name, id);
      const run = await readRun(join(runs, name));
      assert.equal(run.requestedModel, model);
      assert.equal(run.report.model, model);
      assert.equal(run.split, 'development');
      assert.equal(run.report.failed, 0);
    }
    assert.equal(await readFile(report, 'utf8'), originalReport);
    assert.equal(await readFile(guide, 'utf8'), originalGuide);
    assert.deepEqual(await readdir(join(root, 'evals/results')), ['route.json']);
    for (const path of ['evals/evidence', 'evals/baselines', 'site/benchmark-data/records'])
      await assert.rejects(readdir(join(root, path)), { code: 'ENOENT' });
  });
});

test('--benchmark-model rejects ambiguous or conflicting runs before spending quota', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    const benchmark = (...args) => evaluate('--benchmark-model', 'jev-1.13.0', ...args);
    await assert.rejects(benchmark(), /explicit recipe names/);
    await assert.rejects(benchmark('route', 'route'), /Duplicate recipe names/);
    await assert.rejects(benchmark('--benchmark-model', 'jev-1.13.0', 'route'), /exactly once/);
    for (const model of ['jev', 'jev-99.0.0'])
      await assert.rejects(evaluate('--benchmark-model', model, 'route'), /not approved/);
    for (const flag of [
      '--write',
      '--no-write',
      '--check',
      '--featured',
      '--allow-failures',
      '--replace-held-out',
    ])
      await assert.rejects(benchmark(flag, 'route'), /Only --concurrency/);
    await assert.rejects(readFile(join(root, 'provider-calls.jsonl')), { code: 'ENOENT' });
    await assert.rejects(readdir(join(root, 'evals/runs')), { code: 'ENOENT' });
  });
});

test('--benchmark-model stops on a failed request and retains the local archive', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    const cases = await readFile(join(root, 'evals/route/cases.jsonl'), 'utf8');
    const first = JSON.parse(cases.split('\n')[0]);
    await writeFile(join(root, 'provider-failures.json'), JSON.stringify([first.input.request]));
    await assert.rejects(
      evaluate('--benchmark-model', 'jev-1.13.0', 'route'),
      /benchmark failed on 1 of/,
    );
    assert.equal((await readdir(join(root, 'evals/runs'))).length, 1);
    await assert.rejects(readdir(join(root, 'evals/evidence')), { code: 'ENOENT' });
  });
});

test('a normal eval saves the report and replaces the unavailable threshold message', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    const output = await evaluate('route');
    const report = JSON.parse(await readFile(join(root, 'evals/results/route.json'), 'utf8'));
    assert.equal(report.model, evaluationModel);
    const guide = await readFile(join(root, 'recipes/route/README.md'), 'utf8');
    assert.equal(report.thresholdEvaluation, 'recipe-replay');
    assert.equal(report.thresholds.find((row) => row.minConfidence === 0.8).deferRate, 0.12);
    assert.match(guide, /\| 0\.8\s*\| 12%\s*\| 100%\s*\|/);
    assert.doesNotMatch(guide, /withdrawn|not available for this saved run/);
    assert.match(output, /Snapshot written to evals\/results\/route.json/);
    assert.match(output, /Guide updated: recipes\/route\/README.md/);
    assert.deepEqual(
      JSON.parse(await readFile(join(root, 'evals/baselines/route.json'), 'utf8')),
      report,
    );
    const audit = await auditEvidence({
      archivesDirectory: join(root, 'evals/evidence'),
      reportsDirectory: join(root, 'evals/results'),
    });
    assert.deepEqual(audit.errors, []);
    assert.equal(audit.summary.replayed, 1);
    const archive = join(root, 'evals/evidence/route', `development-${report.evidence.runId}`);
    assert.deepEqual(JSON.parse(JSON.stringify((await readRun(archive)).report)), report);
    const original = await readFile(join(archive, 'run.json.gz'));
    await evaluate('route');
    assert.deepEqual(await readFile(join(archive, 'run.json.gz')), original);
  });
});

test('--write continues to save results and also refreshes the guide', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await evaluate('route', '--write');
    const guide = await readFile(join(root, 'recipes/route/README.md'), 'utf8');
    assert.match(guide, /\| 0\.8\s*\| 12%\s*\| 100%\s*\|/);
  });
});

test('an archive write failure leaves the report, baseline and guide unchanged', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    const paths = ['evals/results/route.json', 'recipes/route/README.md'];
    const originals = await Promise.all(paths.map((path) => readFile(join(root, path), 'utf8')));
    await writeFile(join(root, 'evals/evidence'), 'Block archive creation.');
    await assert.rejects(evaluate('route'), /ENOTDIR/);
    for (const [index, path] of paths.entries())
      assert.equal(await readFile(join(root, path), 'utf8'), originals[index]);
    await assert.rejects(readFile(join(root, 'evals/baselines/route.json')), { code: 'ENOENT' });
  });
});

test('--check and --no-write leave both the snapshot and guide unchanged', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await evaluate('route');
    const paths = [
      'evals/results/route.json',
      'evals/baselines/route.json',
      'recipes/route/README.md',
    ];
    const originals = await Promise.all(paths.map((path) => readFile(join(root, path), 'utf8')));
    for (const flag of ['--check', '--no-write']) {
      await evaluate('route', flag);
      for (const [index, path] of paths.entries())
        assert.equal(
          await readFile(join(root, path), 'utf8'),
          originals[index],
          flag + ': ' + path,
        );
    }
  });
});

test('--check rejects a held-out snapshot when evaluating development cases', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    const path = join(root, 'evals/results/route.json');
    const original = await readFile(path, 'utf8');
    await assert.rejects(evaluate('route', '--check'), /different dataset or split/);
    assert.equal(await readFile(path, 'utf8'), original);
    await assert.rejects(readFile(join(root, 'provider-calls.jsonl')), { code: 'ENOENT' });
  });
});

test('featured checks use development baselines while preserving held-out reports', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    const reportPath = join(root, 'evals/results/route.json');
    const heldOut = await readFile(reportPath, 'utf8');
    await evaluate('route');
    await writeFile(reportPath, heldOut);
    await writeFile(join(root, 'evals/featured.json'), JSON.stringify({ featured: ['route'] }));
    await writeFile(join(root, 'provider-calls.jsonl'), '');
    const output = await evaluate('--featured', '--check');
    assert.doesNotMatch(output, /REGRESSION/);
    assert.equal(await readFile(reportPath, 'utf8'), heldOut);
    const calls = (await readFile(join(root, 'provider-calls.jsonl'), 'utf8'))
      .trim()
      .split('\n')
      .map(JSON.parse);
    assert.equal(calls.length, 50);
    assert.ok(calls.every((request) => request.model === evaluationModel));
  });
});

test('a provider model substitution cannot replace evidence, reports or baselines', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    const report = join(root, 'evals/results/route.json');
    const previous = await readFile(report, 'utf8');
    await writeFile(join(root, 'provider-model.json'), JSON.stringify('jev-99.0.0'));
    await assert.rejects(evaluate('route', '--allow-failures'), /returned model does not match/);
    assert.equal(await readFile(report, 'utf8'), previous);
    for (const path of ['evals/evidence', 'evals/baselines'])
      await assert.rejects(readdir(join(root, path)), { code: 'ENOENT' });
  });
});

test('an unapproved baseline cannot select a new model for a regression check', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await evaluate('route');
    const path = join(root, 'evals/baselines/route.json');
    const baseline = JSON.parse(await readFile(path, 'utf8'));
    await writeFile(path, JSON.stringify({ ...baseline, model: 'jev-99.0.0' }));
    const calls = join(root, 'provider-calls.jsonl');
    await writeFile(calls, '');
    await assert.rejects(evaluate('route', '--check'), /not approved/);
    assert.equal(await readFile(calls, 'utf8'), '');
  });
});

test('all baselines are checked before the first recipe spends quota', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await evaluate('route');
    await cp(join(projectRoot, 'evals/model-route'), join(root, 'evals/model-route'), {
      recursive: true,
    });
    await writeFile(join(root, 'provider-calls.jsonl'), '');
    await assert.rejects(evaluate('route', 'model-route', '--check'), /Cannot compare model-route/);
    assert.equal(await readFile(join(root, 'provider-calls.jsonl'), 'utf8'), '');
  });
});

test('a changed scoring revision rejects a baseline before any provider call', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await evaluate('route');
    const path = join(root, 'evals/baselines/route.json');
    const report = JSON.parse(await readFile(path, 'utf8'));
    delete report.evidence.scoringRevision;
    await writeFile(path, JSON.stringify(report));
    await writeFile(join(root, 'provider-calls.jsonl'), '');
    await assert.rejects(evaluate('route', '--check'), /different scoring revision/);
    assert.equal(await readFile(join(root, 'provider-calls.jsonl'), 'utf8'), '');
  });
});

test('a run in which every case fails retains its responses but saves nothing', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await evaluate('route');
    const paths = [
      'evals/results/route.json',
      'evals/baselines/route.json',
      'recipes/route/README.md',
    ];
    const originals = await Promise.all(paths.map((path) => readFile(join(root, path), 'utf8')));
    await writeFile(join(root, 'provider-failures.json'), JSON.stringify('all'));
    await assert.rejects(evaluate('route'), /NOT SAVED route: every case failed/);
    for (const [index, path] of paths.entries())
      assert.equal(await readFile(join(root, path), 'utf8'), originals[index], path);
    assert.equal((await readdir(join(root, 'evals/evidence/route'))).length, 1);
    assert.equal((await readdir(join(root, 'evals/runs'))).length, 2);
  });
});

test('partial provider failures are saved only with --allow-failures', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await evaluate('route');
    const paths = ['evals/results/route.json', 'recipes/route/README.md'];
    const originals = await Promise.all(paths.map((path) => readFile(join(root, path), 'utf8')));
    const cases = (await readFile(join(root, 'evals/route/cases.jsonl'), 'utf8'))
      .trim()
      .split('\n')
      .map(JSON.parse);
    await writeFile(join(root, 'provider-failures.json'), JSON.stringify([cases[0].input.request]));
    await assert.rejects(
      evaluate('route'),
      new RegExp(`NOT SAVED route: 1 of ${cases.length} cases failed`),
    );
    for (const [index, path] of paths.entries())
      assert.equal(await readFile(join(root, path), 'utf8'), originals[index], path);
    const output = await evaluate('route', '--allow-failures');
    assert.match(output, /Snapshot written to evals\/results\/route.json/);
    const report = JSON.parse(await readFile(join(root, 'evals/results/route.json'), 'utf8'));
    assert.equal(report.failed, 1);
  });
});

test('a development run keeps a held-out summary unless asked to replace it', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    const reportPath = join(root, 'evals/results/route.json');
    const guidePath = join(root, 'recipes/route/README.md');
    const report = JSON.parse(await readFile(reportPath, 'utf8'));
    report.evidence.split = 'held-out';
    report.acceptance = { met: true, label: 'Measured on these synthetic cases' };
    const heldOut = JSON.stringify(report);
    await writeFile(reportPath, heldOut);
    const guide = await readFile(guidePath, 'utf8');
    const output = await evaluate('route');
    assert.match(output, /Kept the held-out summary in evals\/results\/route.json/);
    assert.equal(await readFile(reportPath, 'utf8'), heldOut);
    assert.equal(await readFile(guidePath, 'utf8'), guide);
    const baseline = JSON.parse(await readFile(join(root, 'evals/baselines/route.json'), 'utf8'));
    assert.equal(baseline.evidence.split, 'development');
    await evaluate('route', '--replace-held-out');
    const replaced = JSON.parse(await readFile(reportPath, 'utf8'));
    assert.equal(replaced.evidence.split, 'development');
    assert.equal(replaced.acceptance, undefined);
    assert.notEqual(await readFile(guidePath, 'utf8'), guide);
  });
});

test('a real accuracy drop fails the development regression check', async () => {
  await withEvaluationProject(async ({ root, evaluate }) => {
    await evaluate('route');
    await writeFile(join(root, 'provider-choice.json'), JSON.stringify('__review__'));
    await assert.rejects(
      evaluate('route', '--check'),
      /REGRESSION route: accuracy fell from 1 to 0.12/,
    );
  });
});

async function withBenchmarkProject(check) {
  await withEvaluationProject(async ({ root, evaluate, run }) => {
    const records = join(root, 'site/benchmark-data/records');
    await mkdir(records, { recursive: true });
    for (const path of ['package.json', 'evals/benchmark.mjs'])
      await cp(join(projectRoot, path), join(root, path));
    const benchmark = (model) => run('evals/benchmark.mjs', [model]);
    await check({ root, evaluate, benchmark, records });
  });
}

async function withEvaluationProject(check) {
  const root = await mkdtemp(join(tmpdir(), 'jev-eval-cli-'));
  try {
    await writeFile(join(root, 'package.json'), JSON.stringify({ type: 'module' }));
    await symlink(join(projectRoot, 'node_modules'), join(root, 'node_modules'), 'dir');
    await symlink(join(projectRoot, 'dist'), join(root, 'dist'), 'dir');
    for (const path of [
      'evals/run.mjs',
      'evals/lib',
      'evals/route',
      'evals/results/route.json',
      'recipes/route/README.md',
      'recipes/route/demo.json',
      'scripts/lib/docs.mjs',
      'scripts/lib/evidence.mjs',
      'scripts/lib/generate.mjs',
      'scripts/lib/generated-content.mjs',
      'scripts/lib/package-exports.mjs',
      'scripts/lib/page-dates.mjs',
      'scripts/lib/site-docs.mjs',
      'site/benchmark-data/compare.mjs',
      'site/benchmark-data/import.mjs',
      'site/benchmark-data/records.mjs',
      'site/benchmark-data/schema.mjs',
    ]) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await cp(join(projectRoot, path), join(root, path), { recursive: true });
    }
    const casesPath = join(root, 'evals/route/cases.jsonl');
    const originalCases = (await readFile(casesPath, 'utf8'))
      .trim()
      .split('\n')
      .map(JSON.parse)
      .filter((entry) => !entry.id.startsWith('featured-'));
    await writeFile(
      casesPath,
      originalCases.map((entry) => JSON.stringify(entry)).join('\n') + '\n',
    );
    const reportPath = join(root, 'evals/results/route.json');
    const previousReport = JSON.parse(await readFile(reportPath, 'utf8'));
    await writeFile(
      reportPath,
      JSON.stringify({
        ...previousReport,
        thresholdEvaluation: 'unavailable',
        thresholds: [],
        suggestedMinConfidence: null,
      }),
    );
    const guidePath = join(root, 'recipes/route/README.md');
    const previousGuide = await readFile(guidePath, 'utf8');
    await writeFile(
      guidePath,
      previousGuide.replace(
        /<!-- BEGIN GENERATED: accuracy -->[\s\S]*?<!-- END GENERATED: accuracy -->/,
        '<!-- BEGIN GENERATED: accuracy -->\n\nConfidence-threshold results are not available for this saved run.\n\n<!-- END GENERATED: accuracy -->',
      ),
    );
    const fixture = join(root, 'provider.mjs');
    await writeFile(
      fixture,
      `
import { appendFile, readFile } from 'node:fs/promises';
import { TypeSafeClient } from '@typesafe-ai/sdk';
const cases = (await readFile(new URL('./evals/route/cases.jsonl', import.meta.url), 'utf8')).trim().split('\\n').map(JSON.parse);
const expected = new Map(cases.map(entry => [entry.input.request, entry.expected.suggestedRoute]));
const readSetting = name => readFile(new URL(name, import.meta.url), 'utf8').then(JSON.parse).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
const forcedChoice = await readSetting('./provider-choice.json');
const forcedModel = await readSetting('./provider-model.json');
const failures = await readSetting('./provider-failures.json');
TypeSafeClient.prototype.systemOne = async request => {
  await appendFile(new URL('./provider-calls.jsonl', import.meta.url), JSON.stringify(request) + '\\n');
  if (failures === 'all' || failures?.includes(request.state.request)) throw new Error('Simulated provider outage.');
  const field = request.questions.route ? 'route' : 'decision';
  const choice = field === 'route' ? forcedChoice ?? expected.get(request.state.request) ?? '__review__' : 'additional_work';
  return {
    model: forcedModel ?? request.model, usage: { input_tokens: 0, output_tokens: 0 },
    answers: { [field]: { type: 'choice', choice, confidence: 1,
      probabilities: Object.fromEntries(Object.keys(request.questions[field].criteria).map(key => [key, key === choice ? 1 : 0])),
    } },
  };
};
globalThis.fetch = () => { throw new Error('Evaluation CLI tests must stay offline'); };
`,
    );
    async function run(script, args) {
      const { stdout } = await execute(
        process.execPath,
        ['--import', fixture, join(root, script), ...args],
        {
          cwd: root,
          env: { ...process.env, TYPESAFE_API_KEY: 'offline-cli-test' },
          encoding: 'utf8',
        },
      );
      return stdout;
    }
    await check({ root, run, evaluate: (...args) => run('evals/run.mjs', args) });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
