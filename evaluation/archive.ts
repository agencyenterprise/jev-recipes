import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { gunzipSync } from 'node:zlib';
import type { DecisionClient } from '../src/schema.js';
import {
  datasetFingerprints,
  decisionInputKeyFor,
  fingerprint,
  loadEvaluationRecipe,
  recipeFingerprint,
  validateCases,
} from './dataset.js';
import { confidenceThresholds, evaluateCases, indexRowsById } from './engine.js';
import type { EvaluationRecipe, EvaluationRow } from './engine.js';
import { buildReport } from './report.js';
import {
  evaluationCaseSchema,
  evaluationOptionsSchema,
  evaluationPolicySchema,
  priceSchema,
} from './schema.js';
import type { EvaluationCase, EvaluationOptions, EvaluationPolicy } from './schema.js';
import { changedDecisionFields, scoringRevision, toolAction } from './comparison.js';
import { isRecord } from './decisions.js';

export interface EvaluationRun extends Omit<z.infer<typeof archiveSchema>, 'rows' | 'report'> {
  rows: EvaluationRow[];
  report: ReturnType<typeof buildReport>;
}

type RunMetadata = Omit<EvaluationRun, 'rows' | 'report'>;

export async function evaluate(
  name: string,
  values: unknown[],
  options: EvaluationOptions & {
    out?: string;
    client?: DecisionClient;
    mode?: 'live' | 'fixture';
  } = {},
): Promise<EvaluationRun> {
  const settings = evaluationOptionsSchema.parse(options);
  const recipe = await loadEvaluationRecipe(name);
  const metadata = await prepareEvaluation(recipe, values, settings, options.mode ?? 'live');
  if (options.out) await startArchive(options.out, metadata);
  const rows = await evaluateCases(recipe, applyPolicy(metadata.cases, metadata.policy), {
    concurrency: settings.concurrency,
    maxRequests: settings.maxRequests,
    thresholds: metadata.thresholds,
    ...(options.client ? { client: options.client } : {}),
    ...(settings.model ? { model: settings.model } : {}),
    ...(options.out ? { onCase: saveCaseCheckpoint(options.out) } : {}),
  });
  const run = assembleEvaluationRun(metadata, rows);
  if (options.out) await finishArchive(options.out, run);
  return run;
}

export async function replay(
  run: EvaluationRun,
  policy: EvaluationPolicy = run.policy,
  out?: string,
): Promise<EvaluationRun> {
  const replayPolicy = evaluationPolicySchema.parse(policy);
  const recipe = await loadEvaluationRecipe(run.recipe);
  await verifyReplay(run, recipe, replayPolicy);
  const cases = validateCases(recipe, run.cases);
  const metadata = {
    ...run,
    format: 2 as const,
    scoringRevision,
    runId: randomUUID(),
    createdAt: new Date().toISOString(),
    mode: 'replay' as const,
    sourceRun: run.runId,
    policy: replayPolicy,
  };
  if (out) await startArchive(out, { ...metadata, rows: undefined, report: undefined });
  const rows = await evaluateCases(recipe, applyPolicy(cases, replayPolicy), {
    recorded: run.rows,
    thresholds: run.thresholds,
    ...(run.requestedModel === 'provider-default' ? {} : { model: run.requestedModel }),
  });
  const result = assembleEvaluationRun(metadata, rows);
  if (out) await finishArchive(out, result);
  return result;
}

export async function readRun(directory: string): Promise<EvaluationRun> {
  const content = await readFile(join(directory, 'run.json'), 'utf8').catch(
    async (error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return gunzipSync(await readFile(join(directory, 'run.json.gz'))).toString('utf8');
    },
  );
  return parseRun(content);
}

export function parseRun(content: string): EvaluationRun {
  return validateRun(JSON.parse(content));
}

export function validateRun(raw: unknown): EvaluationRun {
  if (!isRecord(raw) || raw.format !== 2)
    throw new Error(
      'Unsupported archive format. This evaluator reads format 2; historical files remain available for direct inspection.',
    );
  const run = archiveSchema.parse(raw) as unknown as EvaluationRun;
  verifyArchivedPolicy(run);
  verifyArchivedRows(run);
  return assembleEvaluationRun(run, run.rows);
}

export function freezePolicy(run: EvaluationRun): EvaluationPolicy {
  if (run.split !== 'development' || run.cases.some((entry) => entry.split !== 'development'))
    throw new Error('Choose the policy on a development run.');
  if (datasetFingerprints(run.cases).datasetFingerprint !== run.datasetFingerprint)
    throw new Error('The development cases have changed since evaluation.');
  verifyRecordedPolicy(run);
  const selection = {
    runId: run.runId,
    datasetFingerprint: run.datasetFingerprint,
    recipeFingerprint: run.recipeFingerprint,
    model: run.requestedModel,
    split: 'development' as const,
    developmentKeys: [...new Set(run.cases.flatMap(caseKeysFor(run.recipe)))],
  };
  return {
    ...run.policy,
    selectedOn: {
      ...selection,
      policyFingerprint: policyFingerprint(selection, run.policy, run.cases),
    },
  };
}

export function compare(baseline: EvaluationRun, candidate: EvaluationRun) {
  if (baseline.scoringRevision !== candidate.scoringRevision)
    throw new Error(
      'Comparison requires the same scoring revision. Replay compatible archives before comparing.',
    );
  if (
    baseline.recipe !== candidate.recipe ||
    baseline.split !== candidate.split ||
    baseline.inputFingerprint !== candidate.inputFingerprint ||
    baseline.answerKeyFingerprint !== candidate.answerKeyFingerprint
  )
    throw new Error(
      'Comparison requires the same recipe, case IDs, inputs, split, and answer key.',
    );
  const delta = (first: number | null, second: number | null) =>
    first === null || second === null ? null : Number((second - first).toFixed(6));
  const describe = (run: EvaluationRun) => ({
    runId: run.runId,
    packageVersion: run.packageVersion,
    recipeFingerprint: run.recipeFingerprint,
    requestedModel: run.requestedModel,
    models: run.report.models,
    policy: run.policy,
    mode: run.mode,
    scoringRevision: run.scoringRevision,
    report: run.report,
  });
  return {
    recipe: baseline.recipe,
    cases: baseline.cases.length,
    split: baseline.split,
    baseline: describe(baseline),
    candidate: describe(candidate),
    delta: {
      accuracy: delta(baseline.report.accuracy, candidate.report.accuracy),
      readyAccuracy: delta(baseline.report.readyAccuracy, candidate.report.readyAccuracy),
      review: candidate.report.review - baseline.report.review,
      failed: candidate.report.failed - baseline.report.failed,
    },
    changed: compareRows(baseline.recipe, baseline.rows, candidate.rows),
  };
}

async function prepareEvaluation(
  recipe: EvaluationRecipe,
  values: unknown[],
  settings: z.output<typeof evaluationOptionsSchema>,
  mode: RunMetadata['sourceMode'],
): Promise<RunMetadata> {
  const allCases = validateCases(recipe, values);
  const cases = allCases.filter((entry) => entry.split === settings.split);
  if (!cases.length) throw new Error(`No ${settings.split} cases in the dataset.`);
  if (cases.length > settings.maxCases)
    throw new Error(
      `${cases.length} cases exceed maxCases=${settings.maxCases}. Set an explicit larger limit.`,
    );
  const sourceFingerprint = await recipeFingerprint(recipe.id);
  const requestedModel = settings.model ?? 'provider-default';
  if (settings.split === 'held-out')
    verifyHeldOutPolicy(settings.policy, allCases, recipe.id, sourceFingerprint, requestedModel);
  const manifest = JSON.parse(
    await readFile(new URL('../../package.json', import.meta.url), 'utf8'),
  ) as { version: string };
  const createdAt = new Date().toISOString();
  const metadata: RunMetadata = {
    format: 2,
    scoringRevision,
    sourceMode: mode,
    evaluatedAt: createdAt,
    runId: randomUUID(),
    createdAt,
    mode,
    packageVersion: manifest.version,
    recipe: recipe.id,
    recipeFingerprint: sourceFingerprint,
    ...datasetFingerprints(cases),
    split: settings.split,
    requestedModel,
    policy: settings.policy,
    ...(settings.price ? { price: settings.price } : {}),
    cases,
    thresholds:
      settings.split === 'development' && Object.hasOwn(recipe.inputSchema.shape, 'minConfidence')
        ? confidenceThresholds
        : [],
  };
  verifyPolicySupport(recipe, settings.policy);
  return metadata;
}

async function verifyReplay(
  run: EvaluationRun,
  recipe: EvaluationRecipe,
  policy: EvaluationPolicy,
) {
  if ((await recipeFingerprint(run.recipe)) !== run.recipeFingerprint)
    throw new Error(
      'The installed recipe differs from this archive. Replay requires the recorded recipe version.',
    );
  if (run.split === 'held-out' && fingerprint(policy) !== fingerprint(run.policy))
    throw new Error(
      'Do not tune a policy on held-out data. Replay a development run to choose a policy.',
    );
  verifyArchivedPolicy(run);
  verifyPolicySupport(recipe, policy);
}

function verifyPolicySupport(recipe: EvaluationRecipe, policy: EvaluationPolicy) {
  if (
    policy.minConfidence !== undefined &&
    !Object.hasOwn(recipe.inputSchema.shape, 'minConfidence')
  )
    throw new Error('This recipe has no minConfidence policy.');
}

function assembleEvaluationRun(metadata: RunMetadata, rows: EvaluationRow[]): EvaluationRun {
  const { recipe, thresholds, cases, price } = metadata;
  return {
    ...metadata,
    rows,
    report: buildReport(recipe, rows, thresholds, cases, price, reportEvidence(metadata)),
  };
}

function verifyArchivedRows(run: EvaluationRun) {
  const rows = indexRowsById(run.rows);
  if (rows.size !== run.cases.length) throw new Error('Archive case records are incomplete.');
  for (const { id, expected } of run.cases) {
    const row = rows.get(id);
    if (!row || fingerprint(row.expected) !== fingerprint(expected))
      throw new Error(`Archive case records are incomplete or inconsistent for ${id}.`);
    rows.delete(id);
  }
}

function verifyArchivedPolicy(run: EvaluationRun) {
  if (run.cases.some((entry) => entry.split !== run.split))
    throw new Error('Archive split does not match its cases.');
  const hashes = datasetFingerprints(run.cases);
  if (Object.entries(hashes).some(([key, hash]) => run[key as keyof typeof hashes] !== hash))
    throw new Error('Archive dataset fingerprints do not match its cases.');
  if (run.split === 'held-out') verifyHeldOutArchive(run);
  verifyRecordedPolicy(run);
}

function verifyHeldOutArchive(run: EvaluationRun) {
  if (run.thresholds.length || run.rows.some((row) => row.decisions.length))
    throw new Error('A held-out archive cannot contain a confidence threshold search.');
  const selection = run.policy.selectedOn;
  if (!selection || selection.split !== 'development')
    throw new Error('A held-out archive requires a frozen development policy.');
  if (selection.developmentKeys !== undefined || selection.policyFingerprint !== undefined)
    return verifyHeldOutPolicy(
      run.policy,
      run.cases,
      run.recipe,
      run.recipeFingerprint,
      run.requestedModel,
    );
  if (
    selection.recipeFingerprint !== run.recipeFingerprint ||
    selection.model !== run.requestedModel
  )
    throw new Error(
      'The legacy held-out policy belongs to a different recipe version or requested model.',
    );
}

function verifyRecordedPolicy(run: EvaluationRun) {
  const recorded = run.report.evidence?.policy;
  if (!recorded || fingerprint(recorded) !== fingerprint(run.policy))
    throw new Error('The policy differs from the recorded run. Replay development to change it.');
}

function verifyHeldOutPolicy(
  policy: EvaluationPolicy,
  cases: EvaluationCase[],
  recipe: string,
  recipeFingerprint: string,
  model: string,
) {
  if (!policy.selectedOn?.developmentKeys || !policy.selectedOn.policyFingerprint)
    throw new Error(
      'Held-out evaluation requires a policy frozen by replaying a development archive or calling freezePolicy.',
    );
  const { policyFingerprint: recorded, ...selection } = policy.selectedOn;
  if (selection.recipeFingerprint !== recipeFingerprint || selection.model !== model)
    throw new Error('The frozen policy belongs to a different recipe version or requested model.');
  const development = cases.filter((entry) => entry.split === 'development');
  if (
    development.length &&
    datasetFingerprints(development).datasetFingerprint !== selection.datasetFingerprint
  )
    throw new Error('Development cases differ from the frozen dataset.');
  const heldOut = cases.filter((entry) => entry.split === 'held-out');
  const keys = new Set(selection.developmentKeys);
  const caseKeys = caseKeysFor(recipe);
  for (const entry of heldOut)
    if (caseKeys(entry).some((key) => keys.has(key)))
      throw new Error(`Held-out case ${entry.id} reuses a development ID, input or family.`);
  if (recorded !== policyFingerprint(selection, policy, heldOut))
    throw new Error(
      'The frozen policy or confidence threshold changed. Replay development with a single threshold.',
    );
}

function policyFingerprint(
  selection: NonNullable<EvaluationPolicy['selectedOn']>,
  policy: EvaluationPolicy,
  cases: EvaluationCase[],
) {
  const thresholds = new Set(
    cases.map(({ input }) => policy.minConfidence ?? input.minConfidence ?? null),
  );
  if (cases[0]?.split === 'held-out' && thresholds.size > 1)
    throw new Error('Held-out evaluation requires a single confidence threshold.');
  return fingerprint({
    selection,
    minConfidence: policy.minConfidence,
    thresholds: [...thresholds],
  });
}

function caseKeysFor(recipe: string) {
  const inputKey = decisionInputKeyFor(recipe);
  return ({ id, input, family }: EvaluationCase) => {
    const keys = [fingerprint(['id', id]), inputKey(input)];
    if (family) keys.push(fingerprint(['family', family]));
    return keys;
  };
}

function reportEvidence(run: RunMetadata) {
  const provenance = new Map<
    string,
    {
      method: EvaluationRun['cases'][number]['provenance']['method'];
      source: string;
      cases: number;
    }
  >();
  for (const entry of run.cases) {
    const key = JSON.stringify(entry.provenance);
    const counted = provenance.get(key) ?? { ...entry.provenance, cases: 0 };
    counted.cases++;
    provenance.set(key, counted);
  }
  return {
    runId: run.runId,
    sourceMode: run.sourceMode,
    evaluatedAt: run.evaluatedAt,
    createdAt: run.createdAt,
    scoringRevision: run.scoringRevision,
    packageVersion: run.packageVersion,
    recipeFingerprint: run.recipeFingerprint,
    datasetFingerprint: run.datasetFingerprint,
    split: run.split,
    mode: run.mode,
    policy: structuredClone(run.policy),
    provenance: [...provenance.values()],
  };
}

function compareRows(recipe: string, baseline: EvaluationRow[], candidate: EvaluationRow[]) {
  const remaining = indexRowsById(baseline);
  const changes = [];
  for (const after of candidate) {
    const before = remaining.get(after.id);
    if (!before) throw new Error(`Missing or repeated comparison case: ${after.id}`);
    remaining.delete(after.id);
    const changedFields = changedDecisionFields(before.result, after.result, recipe);
    if (
      changedFields.length ||
      before.correct !== after.correct ||
      before.ready !== after.ready ||
      before.error !== after.error
    ) {
      changes.push({
        id: after.id,
        changedFields,
        before: caseOutcome(recipe, before),
        after: caseOutcome(recipe, after),
      });
    }
  }
  if (remaining.size) throw new Error('Candidate is missing comparison cases.');
  return changes;
}

function caseOutcome(recipe: string, row: EvaluationRow) {
  return {
    correct: row.correct,
    ready: row.ready,
    error: row.error,
    ...(recipe === 'tool-call-gate' &&
      row.error === undefined && { action: toolAction(row.result) }),
  };
}

function applyPolicy(cases: EvaluationRun['cases'], policy: EvaluationPolicy) {
  return cases.map((entry) => ({
    ...entry,
    input: {
      ...entry.input,
      ...(policy.minConfidence === undefined ? {} : { minConfidence: policy.minConfidence }),
    },
  }));
}

async function startArchive(directory: string, metadata: unknown): Promise<void> {
  await mkdir(dirname(directory), { recursive: true });
  await mkdir(directory, { mode: 0o700 });
  await mkdir(join(directory, 'cases'), { mode: 0o700 });
  await writeJson(join(directory, 'manifest.json'), { status: 'running', metadata });
}

function saveCaseCheckpoint(directory: string) {
  return (row: EvaluationRow, index: number) =>
    writeJson(join(directory, 'cases', `${String(index).padStart(6, '0')}.json`), row);
}

async function finishArchive(directory: string, run: EvaluationRun): Promise<void> {
  await writeJson(join(directory, 'run.json'), run);
  await writeJson(join(directory, 'report.json'), run.report);
  await writeJson(
    join(directory, 'policy.json'),
    run.split === 'development' ? freezePolicy(run) : run.policy,
  );
  await writeFile(
    join(directory, 'manifest.json'),
    JSON.stringify({ status: 'complete', runId: run.runId }, null, 2) + '\n',
    { mode: 0o600 },
  );
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}

const archiveSchema = z
  .object({
    format: z.literal(2),
    scoringRevision: z.literal(scoringRevision),
    sourceMode: z.enum(['live', 'fixture']),
    evaluatedAt: z.iso.datetime(),
    runId: z.string(),
    createdAt: z.iso.datetime(),
    mode: z.enum(['live', 'fixture', 'replay']),
    packageVersion: z.string(),
    recipe: z.string(),
    recipeFingerprint: z.string(),
    datasetFingerprint: z.string(),
    inputFingerprint: z.string(),
    answerKeyFingerprint: z.string(),
    split: z.enum(['development', 'held-out']),
    requestedModel: z.string(),
    policy: evaluationPolicySchema,
    price: priceSchema.optional(),
    cases: z.array(evaluationCaseSchema).min(1),
    rows: z.array(
      z
        .object({
          id: z.string(),
          expected: z.record(z.string(), z.unknown()),
          contested: z.boolean(),
          adversarial: z.boolean(),
          actual: z.record(z.string(), z.unknown()).optional(),
          result: z.unknown().optional(),
          error: z.string().optional(),
          confidence: z.number().min(0).max(1).optional(),
          model: z.string().optional(),
          correct: z.boolean(),
          ready: z.boolean(),
          durationMs: z.number().nonnegative(),
          decisions: z.array(
            z.object({
              minConfidence: z.number().min(0).max(1),
              ready: z.boolean(),
              correct: z.boolean(),
            }),
          ),
          exchanges: z.array(
            z.object({
              request: z.record(z.string(), z.unknown()),
              response: z.unknown().optional(),
              error: z.string().optional(),
              durationMs: z.number().nonnegative(),
            }),
          ),
        })
        .passthrough(),
    ),
    thresholds: z.array(z.number()),
    sourceRun: z.string().optional(),
    report: z.record(z.string(), z.unknown()),
  })
  .superRefine((run, context) => {
    if (run.mode !== 'replay' && (run.sourceMode !== run.mode || run.evaluatedAt !== run.createdAt))
      context.addIssue({
        code: 'custom',
        message: 'Direct runs must retain their own response mode and date.',
      });
    for (const [rowIndex, row] of run.rows.entries())
      for (const [exchangeIndex, exchange] of row.exchanges.entries())
        if (Object.hasOwn(exchange, 'response') === Object.hasOwn(exchange, 'error'))
          context.addIssue({
            code: 'custom',
            path: ['rows', rowIndex, 'exchanges', exchangeIndex],
            message: 'A completed exchange must contain exactly one response or error.',
          });
  });
