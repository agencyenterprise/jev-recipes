import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { evaluate } from '../dist/evaluation/index.js';
import { scoringRevision } from '../dist/evaluation/comparison.js';
import { checkAgainstBaseline, readDevelopmentBaseline } from './lib/baselines.mjs';
import { loadValidatedCases, projectRoot, requireApiKey } from './lib/harness.mjs';
import { evaluationModel, requireApprovedModel, verifyPinnedRun } from './lib/models.mjs';
import { saveDevelopmentResults } from './lib/results.mjs';

const { values, positionals, tokens } = parseArgs({
  allowPositionals: true,
  allowNegative: true,
  tokens: true,
  options: {
    'benchmark-model': { type: 'string' },
    model: { type: 'string' },
    write: { type: 'boolean' },
    check: { type: 'boolean', default: false },
    concurrency: { type: 'string', default: '4' },
    featured: { type: 'boolean', default: false },
    'allow-failures': { type: 'boolean', default: false },
    'replace-held-out': { type: 'boolean', default: false },
  },
});
const benchmark = benchmarkOptions();
const recordRuns = values.write ?? !values.check;

if (values.featured && positionals.length)
  throw new Error('Use --featured or recipe names, not both.');
if (values.model !== undefined) {
  if (!values.check) throw new Error('Use --model with --check to select a regression baseline.');
  requireApprovedModel(values.model);
}
const ids = values.featured
  ? Object.values(
      JSON.parse(await readFile(join(projectRoot, 'evals/featured.json'), 'utf8')),
    ).flat()
  : positionals;
if (!ids.length)
  throw new Error(
    'Specify recipe names or --featured. For all recipes, run make evals-benchmark-<model>.',
  );

const plannedRuns = [];
for (const id of ids) {
  const cases = await loadValidatedCases(id);
  const baseline = values.check
    ? await readDevelopmentBaseline(id, cases, {
        expectedScoringRevision: scoringRevision,
        model: values.model,
      })
    : undefined;
  const model = benchmark?.model ?? requireApprovedModel(baseline?.model ?? evaluationModel);
  plannedRuns.push({ id, cases, baseline, model });
}
requireApiKey();
let regressed = false;
let withheld = false;
for (const { id, cases, baseline, model } of plannedRuns) {
  const archive = recordRuns
    ? join(
        projectRoot,
        'evals/runs',
        `${id}-${benchmark?.batch ?? Date.now()}-${randomUUID().slice(0, 8)}`,
      )
    : undefined;
  const run = await evaluate(id, cases, {
    model,
    concurrency: Number(values.concurrency),
    ...(archive ? { out: archive } : {}),
    ...(baseline ? { policy: baseline.evidence.policy } : {}),
  });
  verifyPinnedRun(run, model);
  const { report } = run;
  if (archive) console.log(`  Recorded responses: ${archive}`);
  printReport(report);
  if (benchmark) {
    if (report.failed)
      throw new Error(
        `${id} benchmark failed on ${report.failed} of ${report.cases} cases. Stopped the batch.`,
      );
    continue;
  }
  if (baseline) regressed = checkAgainstBaseline(report, baseline) || regressed;
  if (!recordRuns) continue;
  if (failuresWithholdSaving(report)) {
    withheld = true;
    continue;
  }
  await saveDevelopmentResults([run], { replaceHeldOut: values['replace-held-out'] });
}
if (benchmark) console.log(`Benchmark archives ready for import with --batch ${benchmark.batch}.`);
if (!recordRuns && !values.check) console.log('Results were not saved (--no-write).');
if (regressed || withheld) process.exitCode = 1;

function benchmarkOptions() {
  const model = values['benchmark-model'];
  if (model === undefined) return;
  const flags = tokens.filter((token) => token.kind === 'option').map((token) => token.name);
  if (flags.filter((name) => name === 'benchmark-model').length !== 1)
    throw new Error('Specify --benchmark-model exactly once.');
  if (flags.some((name) => name !== 'benchmark-model' && name !== 'concurrency'))
    throw new Error('Only --concurrency can accompany --benchmark-model.');
  if (!positionals.length) throw new Error('--benchmark-model requires explicit recipe names.');
  if (new Set(positionals).size !== positionals.length)
    throw new Error('Duplicate recipe names in benchmark batch.');
  return { model: requireApprovedModel(model), batch: Date.now() };
}

function printReport(report) {
  console.log(
    `${report.recipe}: accuracy ${format(report.accuracy)} over ${report.cases} cases ` +
      (report.itemAccuracy === undefined
        ? ''
        : `(${format(report.itemAccuracy)} over ${report.items} items) `) +
      `(contested ${format(report.contestedAccuracy)}, adversarial ${format(report.adversarialAccuracy)}), ` +
      `suggested minConfidence ${report.suggestedMinConfidence ?? 'none reaches the target'}.`,
  );
  for (const failure of report.failures) {
    console.log(
      `  MISS ${failure.id}: expected ${JSON.stringify(failure.expected)}, ` +
        (failure.error === undefined
          ? `got ${JSON.stringify(failure.actual)}` +
            (failure.confidence === undefined ? '' : ` at confidence ${failure.confidence}`)
          : `errored: ${failure.error}`),
    );
  }
}

function format(accuracy) {
  return accuracy === null ? 'n/a' : accuracy.toFixed(3);
}

function failuresWithholdSaving(report) {
  if (report.failed === 0) return false;
  if (report.failed === report.cases) {
    console.error(
      `  NOT SAVED ${report.recipe}: every case failed, so this run measured nothing. ` +
        'The responses are retained under evals/runs; the report, baseline, and guide were kept.',
    );
    return true;
  }
  if (values['allow-failures']) return false;
  console.error(
    `  NOT SAVED ${report.recipe}: ${report.failed} of ${report.cases} cases failed. ` +
      'Rerun with --allow-failures to save a measurement that includes provider failures.',
  );
  return true;
}
