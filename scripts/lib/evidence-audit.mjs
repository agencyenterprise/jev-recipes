import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { compare, freezePolicy, replay, validateRun } from '../../dist/evaluation/archive.js';
import { recipeFingerprint } from '../../dist/evaluation/dataset.js';
import { documentAcceptanceChecks, meetsReadyAccuracy } from '../../evals/lib/acceptance.mjs';
import { ingestionMetrics } from '../../evals/lib/ingestion-metrics.mjs';
import { summarizeEvidence } from './evidence.mjs';

export async function auditEvidence({ archivesDirectory, reportsDirectory, replayCurrent = true }) {
  const archives = [];
  const reports = [];
  const errors = [];
  const byId = new Map();
  for (const path of await archivePaths(archivesDirectory)) {
    try {
      const bytes = await readFile(path);
      const saved = JSON.parse(
        path.endsWith('.gz') ? gunzipSync(bytes).toString('utf8') : bytes.toString('utf8'),
      );
      if (saved.format === 1) {
        archives.push({
          path,
          format: saved.format,
          status: 'historical',
          replay: 'not-supported',
        });
        continue;
      }
      const run = validateRun(saved);
      if (byId.has(run.runId)) throw new Error(`Duplicate run ID ${run.runId}.`);
      byId.set(run.runId, run);
      const current = run.recipeFingerprint === (await recipeFingerprint(run.recipe));
      const entry = {
        path,
        runId: run.runId,
        recipe: run.recipe,
        cases: run.cases.length,
        status: current ? 'current' : 'stale',
        replay: 'not-requested',
      };
      if (current && replayCurrent) {
        const updated = await replay(run);
        verifyMetrics(run.report, updated.report, 'replay');
        const [change] = compare(run, updated).changed;
        if (change) throw new Error(`Replay changed the outcome for case ${change.id}.`);
        entry.replay = 'matched';
      }
      archives.push(entry);
    } catch (error) {
      errors.push({ path, message: error.message });
    }
  }
  if (reportsDirectory) {
    for (const file of (await readdir(reportsDirectory))
      .filter((name) => name.endsWith('.json'))
      .sort()) {
      const path = join(reportsDirectory, file);
      try {
        const report = JSON.parse(await readFile(path, 'utf8'));
        if (file !== `${report.recipe}.json`)
          throw new Error('Report filename disagrees with its recipe.');
        const evidence = summarizeEvidence(report, await recipeFingerprint(report.recipe));
        const source = byId.get(report.evidence?.runId);
        if (source || report.evidence?.scoringRevision === 2) {
          if (!source)
            throw new Error('Current report has no retained source archive with its run ID.');
          verifyMetrics(report, source.report, 'source archive');
          for (const [field, value] of Object.entries(source.report.evidence))
            if (!isDeepStrictEqual(report.evidence[field], value))
              throw new Error(`Report ${field} disagrees with its source archive.`);
          if (report.acceptance?.met === true)
            await verifyAcceptance(report, source, byId, dirname(reportsDirectory));
        }
        reports.push({
          path,
          recipe: report.recipe,
          kind: evidence.kind,
          experimental: evidence.experimental,
          status: report.evidence?.scoringRevision === 2 ? 'checked' : 'historical',
        });
      } catch (error) {
        errors.push({ path, message: error.message });
      }
    }
  }
  return {
    archives,
    reports,
    errors,
    summary: {
      archives: archives.length,
      reports: reports.length,
      errors: errors.length,
      historicalArchives: archives.filter((run) => run.status === 'historical').length,
      historicalReports: reports.filter((report) => report.status === 'historical').length,
      current: archives.filter((run) => run.status === 'current').length,
      stale: archives.filter((run) => run.status === 'stale').length,
      replayed: archives.filter((run) => run.replay === 'matched').length,
    },
  };
}

function verifyMetrics(report, expected, source) {
  if (report.actions && !isDeepStrictEqual(report.actions, expected.actions))
    throw new Error(`Report actions disagree with its ${source}.`);
  for (const field of [
    'recipe',
    'model',
    'models',
    'cases',
    'correct',
    'correctItems',
    'ready',
    'review',
    'failed',
    'accuracy',
    'readyAccuracy',
    'reviewRate',
  ])
    if (!isDeepStrictEqual(report[field], expected[field]))
      throw new Error(`Report ${field} disagrees with its ${source}.`);
}

async function verifyAcceptance(report, run, byId, datasetsDirectory) {
  if (run.split !== 'held-out' || run.sourceMode !== 'live')
    throw new Error('Acceptance requires a live held-out measurement.');
  const development = byId.get(run.policy.selectedOn?.runId);
  if (
    development?.sourceMode !== 'live' ||
    development.recipe !== run.recipe ||
    development.report.model !== run.report.model ||
    !isDeepStrictEqual(run.policy, freezePolicy(development))
  )
    throw new Error(
      'Acceptance requires the frozen policy and model from the development archive.',
    );

  if (['text-block-role', 'paragraph-boundary'].includes(run.recipe)) {
    const metrics = ingestionMetrics(run);
    const checks = documentAcceptanceChecks(run, metrics);
    if (
      !isDeepStrictEqual(report.documentEvaluation, metrics) ||
      !isDeepStrictEqual(report.acceptance.checks, checks) ||
      !Object.values(checks).every(Boolean)
    )
      throw new Error('Document acceptance disagrees with the recorded outcomes.');
    return;
  }

  const path = join(datasetsDirectory, run.recipe, 'dataset.json');
  const { acceptance } = JSON.parse(await readFile(path, 'utf8'));
  const accepted =
    acceptance &&
    Object.entries(acceptance).every(([field, value]) => report.acceptance[field] === value) &&
    run.policy.minConfidence === acceptance.minConfidence &&
    run.report.ready >= acceptance.minimumHeldOutReadyCases &&
    run.report.failed <= acceptance.maximumProviderFailures &&
    meetsReadyAccuracy(run.rows, acceptance.minimumReadyAccuracy);
  if (!accepted)
    throw new Error('Acceptance disagrees with the declared policy or recorded outcomes.');
}

async function archivePaths(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const own =
    entries.find((entry) => entry.isFile() && entry.name === 'run.json') ??
    entries.find((entry) => entry.isFile() && entry.name === 'run.json.gz');
  if (own) return [join(directory, own.name)];
  const paths = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name)))
    if (entry.isDirectory()) paths.push(...(await archivePaths(join(directory, entry.name))));
  return paths;
}
