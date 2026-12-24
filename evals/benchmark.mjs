import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { evaluate, readRun } from '../dist/evaluation/archive.js';
import { scoringRevision } from '../dist/evaluation/comparison.js';
import { datasetFingerprints, recipeFingerprint } from '../dist/evaluation/dataset.js';
import { assertNewSnapshot, verifyDailyBenchmark } from '../site/benchmark-data/import.mjs';
import { baselinePath, readReport } from './lib/baselines.mjs';
import {
  listGoldenRecipeIds,
  loadValidatedCases,
  projectRoot,
  requireApiKey,
} from './lib/harness.mjs';
import { requireApprovedModel, verifyPinnedRun } from './lib/models.mjs';
import { saveDevelopmentResults } from './lib/results.mjs';

if (process.argv.length !== 3) throw new Error('Specify one approved Jev version.');
await benchmarkModel(requireApprovedModel(process.argv[2]));

async function benchmarkModel(model) {
  const date = utcToday();
  await assertNewSnapshot(model, date);
  const datasets = await prepareDatasets();
  const archives = new Map();
  console.log(`Benchmarking ${model} on ${datasets.length} recipes for ${date} UTC.`);

  for (const dataset of datasets) {
    const { id } = dataset;
    const directory = join(projectRoot, 'evals/runs/benchmarks', model, date, id);
    const saved = await findRecording(dataset, model, date, directory);
    const archive = saved ?? (await recordRecipe(dataset, model, date, directory));
    archives.set(id, archive);
    console.log(`[${archives.size}/${datasets.length}] ${saved ? 'Reused' : 'Recorded'} ${id}`);
  }

  const { record, runs } = await verifyDailyBenchmark(archives, model, date);
  await saveDevelopmentResults(runs, { benchmark: record });
  console.log(`Updated ${runs.length} recipe guides and regression baselines for ${model}.`);
}

async function prepareDatasets() {
  const datasets = [];
  const { version } = JSON.parse(await readFile(join(projectRoot, 'package.json'), 'utf8'));
  for (const id of await listGoldenRecipeIds()) {
    const cases = await loadValidatedCases(id);
    const development = cases.filter((entry) => entry.split === 'development');
    if (!development.length) throw new Error(`${id}: no development cases to benchmark.`);
    datasets.push({
      id,
      cases,
      packageVersion: version,
      recipeFingerprint: await recipeFingerprint(id),
      datasetFingerprint: datasetFingerprints(development).datasetFingerprint,
    });
  }
  if (!datasets.length) throw new Error('No single-recipe datasets found.');
  return datasets;
}

async function findRecording(dataset, model, date, directory) {
  const baseline = await readReport(baselinePath(dataset.id, model));
  if (matchesBenchmark(baseline, dataset, model, date)) {
    const folder = `development-${baseline.evidence.runId}`;
    const archive = join(projectRoot, 'evals/evidence', dataset.id, folder);
    const run = await readRun(archive);
    if (run.requestedModel === model) return archive;
  }

  const attempts = await readdir(directory).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const attempt of attempts.sort()) {
    const archive = join(directory, attempt);
    const report = await readReport(join(archive, 'report.json'));
    if (matchesBenchmark(report, dataset, model, date)) return archive;
  }
}

function matchesBenchmark(report, dataset, model, date) {
  const evidence = report?.evidence;
  return (
    report?.recipe === dataset.id &&
    report.model === model &&
    report.failed === 0 &&
    evidence?.mode === 'live' &&
    evidence.sourceMode === 'live' &&
    evidence.split === 'development' &&
    evidence.evaluatedAt?.slice(0, 10) === date &&
    evidence.packageVersion === dataset.packageVersion &&
    evidence.scoringRevision === scoringRevision &&
    evidence.recipeFingerprint === dataset.recipeFingerprint &&
    evidence.datasetFingerprint === dataset.datasetFingerprint &&
    evidence.policy &&
    Object.keys(evidence.policy).length === 0
  );
}

async function recordRecipe({ id, cases }, model, date, directory) {
  if (utcToday() !== date)
    throw new Error('The UTC date changed. Rerun this model to start a new daily snapshot.');
  requireApiKey();
  const out = join(directory, randomUUID());
  const run = await evaluate(id, cases, { model, out });
  verifyPinnedRun(run, model);
  if (run.report.failed)
    throw new Error(
      `${id}: ${run.report.failed} of ${run.report.cases} cases failed. ` +
        `Rerun make evals-benchmark-${model} to retry.`,
    );
  return out;
}

function utcToday() {
  return new Date().toISOString().slice(0, 10);
}
