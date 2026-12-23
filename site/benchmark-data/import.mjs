import { access, open, readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { format } from 'prettier';
import { compare, readRun, replay } from '../../dist/evaluation/archive.js';
import { datasetFingerprints, fingerprint } from '../../dist/evaluation/dataset.js';
import { listGoldenRecipeIds, loadValidatedCases } from '../../evals/lib/harness.mjs';
import { verifyPinnedRun } from '../../evals/lib/models.mjs';
import { historicalId, recordSchema, recordId } from './schema.mjs';
import { compareModels } from './compare.mjs';

if (import.meta.main) {
  const { values } = parseArgs({
    options: {
      batch: { type: 'string' },
      before: { type: 'string' },
      after: { type: 'string' },
      runs: { type: 'string', default: 'evals/runs' },
      check: { type: 'boolean', default: false },
    },
  });
  globalThis.fetch = () => {
    throw new Error('Benchmark imports must stay offline.');
  };
  await importRecords(values);
}

async function importRecords({ runs, batch, before, after, check }) {
  if (before || after) {
    if (!check || batch || !before || !after)
      throw new Error('Use --batch for a pinned run. The historical pair is read-only.');
    for (const record of await verifyHistoricalRecords(runs, before, after))
      await checkRecord(record);
    return;
  }
  const record = await readBatch(runs, batch);
  if (check) return checkRecord(record);
  await saveSnapshot(record);
}

export async function assertNewSnapshot(model, date) {
  const target = { source: 'pinned', version: { model, date } };
  try {
    await access(recordPath(target));
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  throw new Error(`A snapshot for ${model} on ${date} UTC already exists. No calls made.`);
}

export async function verifyDailyBenchmark(archives, model, date) {
  const ids = await listGoldenRecipeIds();
  if (!isDeepStrictEqual([...archives.keys()].sort(), ids))
    throw new Error('The benchmark must include every single-recipe dataset.');
  return buildRecord(archives, { daily: { model, date } });
}

export async function saveSnapshot(record) {
  const json = await format(JSON.stringify(record), { parser: 'json', printWidth: 100 });
  const path = recordPath(record);
  const file = await open(path, 'wx').catch((error) => {
    if (error.code !== 'EEXIST') throw error;
    throw new Error(
      `A snapshot for ${record.version.model} on ${record.version.date} UTC already exists. Use --check to verify it.`,
      { cause: error },
    );
  });
  try {
    await file.writeFile(json);
    await checkRecord(record);
  } catch (error) {
    await rm(path, { force: true });
    throw error;
  } finally {
    await file.close();
  }
  console.log(`Saved ${recordId(record)} with ${record.recipes.length} recipes.`);
}

function recordPath(record) {
  return new URL(`./records/${recordId(record)}.json`, import.meta.url);
}

async function checkRecord(record) {
  const saved = JSON.parse(await readFile(recordPath(record), 'utf8'));
  if (!isDeepStrictEqual(saved, record))
    throw new Error(`${recordId(record)} differs from the archived results.`);
  console.log(`Verified ${recordId(record)}.`);
}

export async function verifyHistoricalRecords(runs, before, after) {
  const path = new URL(`./snapshots/${historicalId}.json`, import.meta.url);
  const original = JSON.parse(await readFile(path, 'utf8'));
  const baseline = await readBatch(runs, before, original);
  const candidate = await readBatch(runs, after, original);
  if (!isDeepStrictEqual(compareModels(baseline, candidate), original))
    throw new Error('Historical records do not reproduce the original comparison.');
  return [baseline, candidate];
}

async function readBatch(directory, batch, historical) {
  if (!/^\d{1,13}$/.test(batch))
    throw new Error('Provide --batch with a single archive timestamp prefix.');
  const names = await readdir(directory);
  const selected = new Map();
  for (const id of await listGoldenRecipeIds()) {
    const archives = names.filter((name) => name.startsWith(`${id}-${batch}`));
    if (!archives.length) continue;
    if (archives.length > 1) throw new Error(`${id}: expected one archive in this batch.`);
    selected.set(id, join(directory, archives[0]));
  }
  const { record } = await buildRecord(selected, { historical });
  return record;
}

async function buildRecord(archives, { historical, daily }) {
  const recipes = [];
  const runs = [];
  let metadata;
  let tickets = [];
  for (const [id, directory] of archives) {
    const run = await readRun(directory);
    if (run.recipe !== id) throw new Error(`${id}: archive recipe and directory disagree.`);
    const identity = identifyRun(run, Boolean(historical));
    if (daily) {
      if (identity.version.model !== daily.model || identity.version.date !== daily.date)
        throw new Error(`${id}: expected ${daily.model} recordings from ${daily.date} UTC.`);
      if (run.report.failed || Object.keys(run.policy).length)
        throw new Error(`${id}: expected a complete run with the default confidence policy.`);
    }
    metadata ??= identity;
    if (!isDeepStrictEqual(metadata, identity))
      throw new Error(
        `${id}: model, date, package, split or scoring revision varies across the batch.`,
      );
    await verifyPublicCases(run);
    if (historical?.excluded.includes(id)) continue;
    await verifyReplay(run);
    if (daily) runs.push(run);
    recipes.push(recipeRecord(run));
    if (id === 'route-many')
      tickets = [0.8, 0.9, 0.95].map((cutoff) => ({ cutoff, counts: ticketCounts(run, cutoff) }));
  }
  if (!recipes.length) throw new Error('No recipe runs found for this batch.');
  const record = recordSchema.parse({
    ...metadata,
    ...(daily ? { scope: 'catalog' } : {}),
    excluded: historical?.excluded ?? [],
    recipes,
    tickets,
  });
  return { record, runs };
}

export function identifyRun(run, historical = false) {
  const version = liveVersion(run);
  if (historical) {
    if (run.requestedModel !== 'provider-default')
      throw new Error('Expected the original provider-default archives.');
  } else verifyPinnedRun(run, version.model);
  return {
    source: historical ? 'historical' : 'pinned',
    version,
    split: run.split,
    scoringRevision: run.scoringRevision,
  };
}

export function recipeRecord(run) {
  const rows = run.rows.toSorted((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return {
    id: run.recipe,
    recipeFingerprint: run.recipeFingerprint,
    datasetFingerprint: run.datasetFingerprint,
    inputFingerprint: run.inputFingerprint,
    answerKeyFingerprint: run.answerKeyFingerprint,
    policyFingerprint: fingerprint(run.policy),
    outcomes: rows.map((row) =>
      row.error !== undefined
        ? 'failed'
        : `${row.correct ? 'correct' : 'wrong'}-${row.ready ? 'ready' : 'review'}`,
    ),
  };
}

function liveVersion(run) {
  if (run.mode !== 'live' || run.sourceMode !== 'live' || run.split !== 'development')
    throw new Error(`${run.recipe}: expected a live development run.`);
  const { model } = run.report;
  if (!/^jev-\d+\.\d+\.\d+$/.test(model) || !/^\d+\.\d+\.\d+$/.test(run.packageVersion))
    throw new Error(`${run.recipe}: expected a single versioned Jev model and package version.`);
  const returned = run.rows
    .flatMap((row) => row.exchanges)
    .filter((exchange) => exchange.error === undefined)
    .map((exchange) => exchange.response?.model);
  if (!returned.length || returned.some((name) => name !== model))
    throw new Error(`${run.recipe}: returned model differs from the recorded model.`);
  const date = new Date(run.evaluatedAt).toISOString().slice(0, 10);
  return { model, date, packageVersion: run.packageVersion };
}

async function verifyPublicCases(run) {
  const cases = await loadValidatedCases(run.recipe);
  const published = datasetFingerprints(cases.filter((entry) => entry.split === run.split));
  if (published.datasetFingerprint !== run.datasetFingerprint)
    throw new Error(`${run.recipe}: cases differ from the public dataset.`);
}

async function verifyReplay(run) {
  const replayed = await replay(run);
  if (
    compare(run, replayed).changed.length ||
    !isDeepStrictEqual(run.report.thresholds, replayed.report.thresholds)
  )
    throw new Error(`${run.recipe}: recorded outcomes differ from offline replay.`);
}

function ticketCounts(run, cutoff) {
  const tickets = run.report.thresholds.find(
    ({ minConfidence }) => minConfidence === cutoff,
  )?.tickets;
  if (!tickets || tickets.failed || tickets.unknownReady)
    throw new Error(`route-many: incomplete ticket evidence at ${cutoff}.`);
  const { ready, review, wrongReady } = tickets;
  return { ready, review, wrongReady };
}
