import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gzipSync } from 'node:zlib';
import { format, resolveConfig } from 'prettier';
import { readRun } from '../../dist/evaluation/archive.js';
import {
  prepareFirstMeasurement,
  readRecipeBenchmarks,
  renderMeasuredAccuracy,
} from '../../scripts/lib/docs.mjs';
import { summarizeEvidence } from '../../scripts/lib/evidence.mjs';
import { saveSnapshot } from '../../site/benchmark-data/import.mjs';
import { baselinePath, checkAgainstBaseline, readReport } from './baselines.mjs';
import { projectRoot } from './harness.mjs';
import { evaluationModel } from './models.mjs';

export async function saveDevelopmentResults(runs, { benchmark, replaceHeldOut = false } = {}) {
  const tables = await readRecipeBenchmarks(projectRoot, benchmark);
  const config = await resolveConfig(join(projectRoot, 'package.json'));
  const updates = new Map();
  for (const run of runs) {
    const options = {
      benchmark,
      replaceHeldOut: !benchmark && replaceHeldOut,
      config,
      rows: tables.get(run.recipe),
    };
    await prepareRecipeUpdates(run, updates, options);
  }
  for (const run of runs) await saveEvidence(run);
  await publishResults(updates, benchmark);
  if (!benchmark) logUpdates(updates);
}

async function prepareRecipeUpdates(run, updates, { benchmark, replaceHeldOut, config, rows }) {
  const { recipe, report } = run;
  if (run.split !== 'development' || report.evidence?.split !== 'development')
    throw new Error(`${recipe}: expected a development run.`);
  const baseline = baselinePath(recipe, report.model);
  if (benchmark) await reportRegression(baseline, report);
  const formatted = await format(JSON.stringify(report), { ...config, parser: 'json' });
  updates.set(baseline, formatted);

  const reportPath = join(projectRoot, 'evals/results', `${recipe}.json`);
  const previous = await readReport(reportPath);
  const preserveHeldOut = previous?.evidence?.split === 'held-out' && !replaceHeldOut;
  const updateReport = report.model === evaluationModel && !preserveHeldOut;
  if (updateReport) updates.set(reportPath, formatted);
  if (!benchmark && preserveHeldOut) {
    console.log(`  Kept the held-out summary in evals/results/${recipe}.json and its guide.`);
    return;
  }

  const guidePath = join(projectRoot, 'recipes', recipe, 'README.md');
  const guide = await readFile(guidePath, 'utf8');
  const detailed = updateReport ? report : previous;
  const evidence = summarizeEvidence(detailed, run.recipeFingerprint);
  const prepared = rows?.length ? guide : prepareFirstMeasurement(guide);
  const updated = renderMeasuredAccuracy(recipe, prepared, detailed, evidence, rows);
  updates.set(guidePath, await format(updated, { ...config, filepath: guidePath }));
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
    for (const [path, content] of updates) {
      const previous = await readFile(path, 'utf8').catch((error) => {
        if (error.code !== 'ENOENT') throw error;
        return null;
      });
      if (previous === content) continue;
      await mkdir(dirname(path), { recursive: true });
      originals.set(path, previous);
      await writeFile(path, content);
    }
    if (benchmark) await saveSnapshot(benchmark);
  } catch (error) {
    for (const [path, previous] of originals) {
      if (previous === null) await rm(path, { force: true });
      else await writeFile(path, previous);
    }
    throw error;
  }
}

function logUpdates(updates) {
  for (const path of updates.keys()) {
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
