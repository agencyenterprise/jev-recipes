import { isRecord, roundedTo, valueAtPath } from './decisions.js';
import { matchesExpected, toolAction } from './comparison.js';
import { routeManyResultSchema } from '../recipes/route-many/schema.js';
import { resultMetadataSchema } from '../src/schema.js';
import type { EvaluationRow } from './engine.js';
import type { Price } from './schema.js';
import type { EvaluationCase, EvaluationPolicy } from './schema.js';

export interface ReportEvidence {
  runId: string;
  evaluatedAt: string;
  createdAt: string;
  sourceMode: 'live' | 'fixture';
  scoringRevision: number;
  packageVersion: string;
  recipeFingerprint: string;
  datasetFingerprint: string;
  split: 'development' | 'held-out';
  mode: 'live' | 'fixture' | 'replay';
  policy: EvaluationPolicy;
  provenance: { method: EvaluationCase['provenance']['method']; source: string; cases: number }[];
}

export function buildReport(
  id: string,
  rows: EvaluationRow[],
  confidenceThresholds: number[],
  cases: EvaluationCase[],
  price?: Price,
  evidence?: ReportEvidence,
) {
  const completed = rows.filter((row) => row.error === undefined);
  const ready = completed.filter((row) => row.ready);
  const countTickets = id === 'route-many' ? routingTicketCounter(rows, cases) : undefined;
  const counts = thresholdCounts(completed);
  const thresholdEvaluations = confidenceThresholds.map((minConfidence) => {
    const { readyCases, correctReadyCases } = counts.get(minConfidence) ?? {
      readyCases: 0,
      correctReadyCases: 0,
    };
    const reviewCases = completed.length - readyCases;
    return {
      minConfidence,
      deferRate: completed.length ? roundedTo(3, reviewCases / completed.length) : null,
      readyAccuracy: readyCases ? correctReadyCases / readyCases : null,
      readyCases,
      reviewCases,
      failedCases: rows.length - completed.length,
      ...(countTickets && { tickets: countTickets(minConfidence) }),
      readyAccuracyInterval95: wilsonInterval(correctReadyCases, readyCases),
    };
  });
  const suggestedMinConfidence =
    thresholdEvaluations.find(
      (entry) => entry.readyAccuracy !== null && entry.readyAccuracy >= 0.95,
    )?.minConfidence ?? null;
  const thresholds = thresholdEvaluations.map((threshold) => ({
    ...threshold,
    readyAccuracy: threshold.readyAccuracy === null ? null : roundedTo(3, threshold.readyAccuracy),
  }));
  const usage = summarizeUsage(rows);
  const cost = estimateKnownCost(usage, price);
  const models = [...new Set(rows.flatMap((row) => (row.model ? [row.model] : [])))].sort();
  return {
    ...(evidence ? { evidence } : {}),
    recipe: id,
    model: models.length === 1 ? models[0]! : models.length ? 'mixed' : 'unknown',
    models,
    cases: rows.length,
    completed: completed.length,
    failed: rows.length - completed.length,
    correct: rows.filter((row) => row.correct).length,
    wrong: completed.filter((row) => !row.correct).length,
    ready: ready.length,
    review: completed.length - ready.length,
    accuracy: accuracyOf(rows),
    completedAccuracy: accuracyOf(completed),
    accuracyInterval95: wilsonInterval(rows.filter((row) => row.correct).length, rows.length),
    readyAccuracy: accuracyOf(ready),
    readyAccuracyInterval95: wilsonInterval(
      ready.filter((row) => row.correct).length,
      ready.length,
    ),
    reviewRate: completed.length
      ? roundedTo(3, (completed.length - ready.length) / completed.length)
      : null,
    ...itemAccuracyOf(id, rows),
    ...(countTickets && { tickets: countTickets() }),
    ...(id === 'tool-call-gate' && { actions: countToolActions(completed) }),
    contestedAccuracy: accuracyOf(rows.filter((row) => row.contested)),
    adversarialAccuracy: accuracyOf(rows.filter((row) => row.adversarial)),
    calibration: [0, 0.5, 0.6, 0.7, 0.8, 0.9].map((lower, index, edges) => {
      const upper = edges[index + 1] ?? 1.000001;
      const bucket = rows.filter(
        (row) => row.confidence !== undefined && row.confidence >= lower && row.confidence < upper,
      );
      return {
        confidence: `${lower}-${Math.min(upper, 1)}`,
        cases: bucket.length,
        accuracy: accuracyOf(bucket),
      };
    }),
    thresholdEvaluation:
      evidence?.split === 'held-out'
        ? 'frozen-policy'
        : confidenceThresholds.length
          ? 'recipe-replay'
          : 'not-applicable',
    thresholds,
    suggestedMinConfidence,
    latencyMs: latencyOf(rows.map((row) => row.durationMs)),
    usage,
    cost,
    confusion: confusionOf(rows),
    failures: rows
      .filter((row) => !row.correct)
      .map(({ id, expected, actual, error, confidence, contested, adversarial }) => ({
        id,
        expected,
        ...(error === undefined ? { actual } : { error }),
        ...(confidence === undefined ? {} : { confidence: roundedTo(3, confidence) }),
        ...(contested ? { contested } : {}),
        ...(adversarial ? { adversarial } : {}),
      })),
  };
}

function thresholdCounts(rows: EvaluationRow[]) {
  const totals = new Map<number, { readyCases: number; correctReadyCases: number }>();
  for (const row of rows) {
    for (const { minConfidence, ready, correct } of row.decisions) {
      if (!ready) continue;
      const counts = totals.get(minConfidence) ?? { readyCases: 0, correctReadyCases: 0 };
      counts.readyCases++;
      if (correct) counts.correctReadyCases++;
      totals.set(minConfidence, counts);
    }
  }
  return totals;
}

function countToolActions(completed: EvaluationRow[]) {
  const actions = { allow: 0, ask: 0, deny: 0 };
  for (const row of completed) actions[toolAction(row.result)]++;
  return actions;
}

function routingTicketCounter(rows: EvaluationRow[], cases: EvaluationCase[]) {
  const inputs = new Map(cases.map(({ id, input }) => [id, input.requests]));
  let failed = 0;
  const tickets = rows.flatMap((row) => {
    if (row.error !== undefined) {
      const requests = inputs.get(row.id);
      if (!Array.isArray(requests)) throw new Error(`Missing requests for case ${row.id}.`);
      failed += requests.length;
      return [];
    }
    const { items } = routeManyResultSchema.parse(row.result);
    return items.map((item, index) => ({ item, expected: expectedRoute(row.expected, index) }));
  });

  return function countTickets(minConfidence?: number) {
    const total = tickets.length + failed;
    let review = 0,
      correctReady = 0,
      wrongReady = 0,
      unknownReady = 0;
    for (const { item, expected } of tickets) {
      const needsReview =
        minConfidence === undefined
          ? item.status === 'review'
          : item.suggestedRoute === null || item.confidence < minConfidence;
      if (needsReview) review++;
      else if (expected === undefined) unknownReady++;
      else if (expected === item.suggestedRoute) correctReady++;
      else wrongReady++;
    }
    const ready = correctReady + wrongReady + unknownReady;
    return { total, ready, review, failed, correctReady, wrongReady, unknownReady };
  };
}

function expectedRoute(expected: EvaluationRow['expected'], index: number) {
  const item = `items.${index}`;
  const path = `${item}.suggestedRoute`;
  if (Object.hasOwn(expected, path)) return expected[path];
  if (Object.hasOwn(expected, item)) return valueAtPath(expected[item], 'suggestedRoute');
  return valueAtPath(expected, path);
}

function accuracyOf(rows: { correct: boolean }[]): number | null {
  return rows.length ? roundedTo(3, rows.filter((row) => row.correct).length / rows.length) : null;
}

function itemAccuracyOf(recipe: string, rows: EvaluationRow[]) {
  const paths = rows.flatMap((row) =>
    Object.entries(row.expected).map(([path, expected]) => ({
      path,
      expected,
      actual: row.error === undefined ? row.actual?.[path] : undefined,
    })),
  );
  if (paths.length <= rows.length) return {};
  const correct = paths.filter(({ path, actual, expected }) =>
    matchesExpected({ [path]: actual }, { [path]: expected }, recipe),
  ).length;
  return {
    items: paths.length,
    correctItems: correct,
    itemAccuracy: roundedTo(3, correct / paths.length),
  };
}

export function wilsonInterval(correct: number, total: number): [number, number] | null {
  if (!total) return null;
  const z = 1.959963984540054;
  const proportion = correct / total;
  const denominator = 1 + (z * z) / total;
  const center = (proportion + (z * z) / (2 * total)) / denominator;
  const margin =
    (z * Math.sqrt((proportion * (1 - proportion)) / total + (z * z) / (4 * total * total))) /
    denominator;
  return [roundedTo(4, Math.max(0, center - margin)), roundedTo(4, Math.min(1, center + margin))];
}

function latencyOf(values: number[]) {
  const ordered = [...values].sort((a, b) => a - b);
  const percentile = (fraction: number) =>
    ordered[Math.max(0, Math.ceil(ordered.length * fraction) - 1)] ?? null;
  return {
    p50: percentile(0.5),
    p95: percentile(0.95),
    totalCaseTime: roundedTo(
      2,
      values.reduce((sum, value) => sum + value, 0),
    ),
  };
}

function summarizeUsage(rows: EvaluationRow[]) {
  let input_tokens = 0,
    output_tokens = 0,
    unknownResponses = 0,
    failedRequests = 0;
  const models = new Set<string>();
  const exchanges = rows.flatMap((row) => row.exchanges);
  for (const exchange of exchanges) {
    if (exchange.error !== undefined) {
      failedRequests++;
      continue;
    }
    const response = isRecord(exchange.response) ? exchange.response : {};
    const usage = resultMetadataSchema.shape.usage.safeParse(response.usage);
    const model = resultMetadataSchema.shape.model.safeParse(response.model);
    if (!usage.success || !model.success) unknownResponses++;
    if (model.success) models.add(model.data);
    if (!usage.success) continue;
    input_tokens += usage.data.input_tokens;
    output_tokens += usage.data.output_tokens;
  }
  return {
    requests: exchanges.length,
    input_tokens,
    output_tokens,
    unknownResponses,
    failedRequests,
    models: [...models].sort(),
  };
}

function estimateKnownCost(usage: ReturnType<typeof summarizeUsage>, price?: Price) {
  if (
    !price ||
    usage.unknownResponses > 0 ||
    usage.failedRequests > 0 ||
    usage.models.some((model) => model !== price.model)
  )
    return null;
  return {
    ...price,
    estimated: roundedTo(
      8,
      (usage.input_tokens * price.inputPerMillion + usage.output_tokens * price.outputPerMillion) /
        1_000_000,
    ),
  };
}

function confusionOf(rows: EvaluationRow[]) {
  const byExpected = new Map<
    string,
    { total: number; correct: number; misses: Record<string, number> }
  >();
  for (const row of rows) {
    const label = JSON.stringify(row.expected);
    const entry = byExpected.get(label) ?? {
      total: 0,
      correct: 0,
      misses: Object.create(null) as Record<string, number>,
    };
    entry.total++;
    if (row.correct) entry.correct++;
    else {
      const actual = row.error === undefined ? JSON.stringify(row.actual) : `error: ${row.error}`;
      entry.misses[actual!] = (entry.misses[actual!] ?? 0) + 1;
    }
    byExpected.set(label, entry);
  }
  return Object.fromEntries([...byExpected.entries()].sort(([a], [b]) => a.localeCompare(b)));
}
