import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gzipSync } from 'node:zlib';
import { readRun } from '../../dist/evaluation/archive.js';
import { prepareRecipeGuide, readRecipeBenchmarks } from '../../scripts/lib/docs.mjs';
import { summarizeEvidence } from '../../scripts/lib/evidence.mjs';
import { writeGeneratedFile } from '../../scripts/lib/generate.mjs';
import { saveSnapshot } from '../../site/benchmark-data/import.mjs';
import { baselinePath, checkAgainstBaseline, readReport } from './baselines.mjs';
import { projectRoot } from './harness.mjs';
import { evaluationModel } from './models.mjs';

export async function saveDevelopmentResults(runs, { benchmark, replaceHeldOut = false } = {}) {
  const tables = await readRecipeBenchmarks(projectRoot, benchmark);
  const updates = new Map();
  for (const run of runs) {
    const options = {
      benchmark,
      replaceHeldOut: !benchmark && replaceHeldOut,
      rows: tables.get(run.recipe),
    };
    await prepareRecipeUpdates(run, updates, options);
  }
  for (const run of runs) await saveEvidence(run);
  const changed = await publishResults(updates, benchmark);
  if (!benchmark) logUpdates(changed);
}

async function prepareRecipeUpdates(run, updates, { benchmark, replaceHeldOut, rows }) {
  const { recipe, report } = run;
  if (run.split !== 'development' || report.evidence?.split !== 'development')
    throw new Error(`${recipe}: expected a development run.`);
  const baseline = baselinePath(recipe, report.model);
  if (benchmark) await reportRegression(baseline, report);
  const savedReport = JSON.stringify(report, null, 2) + '\n';
  updates.set(baseline, savedReport);

  const reportPath = join(projectRoot, 'evals/results', `${recipe}.json`);
  const previous = await readReport(reportPath);
  const preserveHeldOut = previous?.evidence?.split === 'held-out' && !replaceHeldOut;
  const updateReport = report.model === evaluationModel && !preserveHeldOut;
  if (updateReport) updates.set(reportPath, savedReport);
  if (!benchmark && preserveHeldOut) {
    console.log(`  Kept the held-out summary in evals/results/${recipe}.json and its guide.`);
    return;
  }

  const detailed = updateReport ? report : previous;
  const guide = await prepareRecipeGuide(projectRoot, recipe, {
    report: detailed,
    evidence: summarizeEvidence(detailed, run.recipeFingerprint),
    benchmarks: rows,
    firstMeasurement: !previous && updateReport,
  });
  updates.set(join(projectRoot, guide.path), guide.content);
}

async function reportRegression(path, report) {
  const previous = await readReport(path);
  if (
    previous?.model === report.model &&
    previous.recipe === report.recipe &&
    previous.evidence?.split === 'development' &&
    previous.evidence.datasetFingerprint === report.evidence.datasetFingerprint &&
    previous.evidence.scoringRevision === report.evidence.scoringRevision &&
    isDeepStrictEqual(previous.evidence.policy, report.evidence.policy) &&
    Number.isFinite(previous.accuracy)
  )
    checkAgainstBaseline(report, previous);
}

async function publishResults(updates, benchmark) {
  const originals = new Map();
  try {
    for (const [path, content] of updates) await writeGeneratedFile(path, content, { originals });
    if (benchmark) await saveSnapshot(benchmark);
    return originals.keys();
  } catch (error) {
    for (const [path, previous] of originals) {
      if (previous === null) await rm(path, { force: true });
      else await writeFile(path, previous);
    }
    throw error;
  }
}

function logUpdates(paths) {
  for (const path of paths) {
    const name = relative(projectRoot, path).split(sep).join('/');
    if (name.startsWith('evals/results/')) console.log(`  Snapshot written to ${name}`);
    if (name.endsWith('/README.md')) console.log(`  Guide updated: ${name}`);
  }
}

async function saveEvidence(run) {
  const directory = join(projectRoot, 'evals/evidence', run.recipe, `development-${run.runId}`);
  await mkdir(directory, { recursive: true });
  const path = join(directory, 'run.json.gz');
  try {
    await writeFile(path, gzipSync(JSON.stringify(run) + '\n'), { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    if (!isDeepStrictEqual(await readRun(directory), run))
      throw new Error(`${run.recipe}: saved evidence differs for run ${run.runId}.`);
  }
}
