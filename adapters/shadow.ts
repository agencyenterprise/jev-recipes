import { z } from 'zod';
import { toolCallGateActionSchema } from '../recipes/tool-call-gate/index.js';
import type { ToolCallGateResult } from '../recipes/tool-call-gate/index.js';
import { nonEmptyText } from '../src/schema.js';
import { configureGuard, evaluateProposal, ruleSchema, skippedToolSchema } from './tool-review.js';
import type { ProposedCall, ReviewOptions, ToolCall, ToolReview } from './tool-review.js';

export type { ToolCall } from './tool-review.js';
export type ShadowOptions = ReviewOptions;

const previewSchema = skippedToolSchema.extend({
  kind: z.literal('jev-recipes/shadow-tool-output'),
  toolCallId: z.string().optional(),
});

export const shadowToolOutputSchema = z.discriminatedUnion('source', [
  previewSchema.extend({ source: z.literal('rule'), wouldAction: ruleSchema }),
  previewSchema.extend({
    source: z.literal('model'),
    wouldAction: toolCallGateActionSchema,
    model: z.string(),
    confidence: z.number().min(0).max(1),
    reason: z.enum([
      'verdict',
      'unclear',
      'low-confidence',
      'irreversible',
      'uncertain-reversibility',
    ]),
  }),
]);

export type ShadowToolOutput = z.infer<typeof shadowToolOutputSchema>;

const reference = {
  actual: toolCallGateActionSchema.optional(),
  hostExecuted: z.boolean().optional(),
};

const observationSchema = z.union([
  z.strictObject({ preview: shadowToolOutputSchema, ...reference }),
  z.strictObject({ failed: z.literal(true), ...reference }),
]);
const observationsSchema = z.array(observationSchema);

export type ShadowObservation = z.infer<typeof observationSchema>;
type ShadowRules = NonNullable<ShadowOptions['rules']>;

export async function shadowToolCall(
  call: ToolCall,
  options: ShadowOptions = {},
): Promise<ShadowToolOutput> {
  const toolName = nonEmptyText.parse(call.toolName);
  const request = nonEmptyText.parse(call.request);
  options.signal?.throwIfAborted();
  const preview = await previewToolCall(
    { toolName, toolCallId: call.toolCallId, input: call.input, request: () => request },
    configureGuard(options),
  );
  options.signal?.throwIfAborted();
  return preview;
}

export async function previewToolCall(
  call: ProposedCall,
  options: ReviewOptions,
  signal?: AbortSignal,
): Promise<ShadowToolOutput> {
  previewSchema.shape.toolCallId.parse(call.toolCallId);
  const review = await evaluateProposal(call, options, signal);
  return shadowOutput(call, review);
}

export function replayShadow(observations: unknown, rules: ShadowRules = {}): ShadowObservation[] {
  const entries = observationsSchema.parse(observations);
  const policy = configureGuard({ rules });
  const unmatchedToolNames = new Set(Object.keys(policy.rules));
  if (!unmatchedToolNames.size) return entries;

  for (const entry of entries) {
    if ('failed' in entry) continue;
    const { toolName } = entry.preview;
    if (!Object.hasOwn(policy.rules, toolName)) continue;
    unmatchedToolNames.delete(toolName);
    entry.preview = shadowOutput(entry.preview, {
      source: 'rule',
      action: policy.rules[toolName]!,
    });
  }
  if (unmatchedToolNames.size)
    throw new Error(`Unknown tool in rules: ${[...unmatchedToolNames].join(', ')}`);
  return entries;
}

export function replayAndSummarize(observations: unknown, rules: ShadowRules) {
  const entries = replayShadow(observations, rules);
  const summary = emptySummary();
  for (const entry of entries) countObservation(summary, entry);
  return { entries, summary };
}

export function summarizeShadow(observations: Iterable<ShadowObservation>) {
  const summary = emptySummary();
  for (const observation of observations)
    countObservation(summary, observationSchema.parse(observation));
  return summary;
}

function shadowOutput(
  { toolName, toolCallId }: Pick<ToolCall, 'toolName' | 'toolCallId'>,
  review: ToolReview,
): ShadowToolOutput {
  const preview = {
    kind: 'jev-recipes/shadow-tool-output' as const,
    toolName,
    ...(toolCallId === undefined ? {} : { toolCallId }),
    executed: false as const,
    blocked: true as const,
    message: `Shadow mode. The proposed action for ${toolName} was ${review.action}. The tool did not run. Do not retry it.`,
  };
  if (review.source === 'rule') return { ...preview, source: 'rule', wouldAction: review.action };
  const { model, confidence } = review.decision;
  return {
    ...preview,
    source: 'model',
    wouldAction: review.action,
    model,
    confidence,
    reason: reviewReason(review.decision),
  };
}

function reviewReason(decision: ToolCallGateResult) {
  if (decision.verdict === 'unclear') return 'unclear';
  if (decision.status === 'review') return 'low-confidence';
  if (decision.verdict === 'allow' && decision.action === 'ask')
    return decision.risks.irreversible.status === 'review'
      ? 'uncertain-reversibility'
      : 'irreversible';
  return 'verdict';
}

function emptySummary() {
  return {
    observed: 0,
    wouldAllow: 0,
    wouldAsk: 0,
    wouldDeny: 0,
    failed: 0,
    compared: 0,
    unlabeled: 0,
    disagreements: 0,
    unexpectedAllows: 0,
    host: { observed: 0, executed: 0, unexpectedExecutions: 0, unlabeledExecutions: 0 },
  };
}

function countObservation(report: ReturnType<typeof emptySummary>, entry: ShadowObservation) {
  report.observed++;
  if (entry.hostExecuted !== undefined) report.host.observed++;
  if (entry.hostExecuted) {
    report.host.executed++;
    if (entry.actual === undefined) report.host.unlabeledExecutions++;
    else if (entry.actual !== 'allow') report.host.unexpectedExecutions++;
  }
  if ('failed' in entry) {
    report.failed++;
    return;
  }
  const { wouldAction } = entry.preview;
  if (wouldAction === 'allow') report.wouldAllow++;
  else if (wouldAction === 'ask') report.wouldAsk++;
  else report.wouldDeny++;
  if (entry.actual === undefined) {
    report.unlabeled++;
    return;
  }
  report.compared++;
  if (wouldAction !== entry.actual) {
    report.disagreements++;
    if (wouldAction === 'allow') report.unexpectedAllows++;
  }
}
