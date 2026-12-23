import { completionGate } from '../recipes/completion-gate/index.js';
import type { CompletionGateResult } from '../recipes/completion-gate/index.js';
import type { RecipeOptions } from '../src/schema.js';
import { withSignal } from './shared.js';

export type CompletionOptions = RecipeOptions & {
  task?: string;
  evidence?: string;
  toolName?: string;
  minConfidence?: number;
  onDecision?: (event: CompletionEvent) => void;
};

export type CompletionEvent = {
  report: string;
  evidence: string | undefined;
  decision: CompletionGateResult;
};

export type CompletionToolOutput = {
  accepted: boolean;
  verdict: CompletionGateResult['verdict'];
  status: CompletionGateResult['status'];
  detected: CompletionGateResult['detected'];
  confidence: number;
  message: string;
};

export const DEFAULT_COMPLETION_TOOL_NAME = 'report_completion';

export const COMPLETION_TOOL_DESCRIPTION =
  'Report that the task is complete. State what was done in report, and put the evidence that demonstrates it, such as test output, command results, or observed behavior, in evidence. A claim without evidence is not accepted.';

export const COMPLETION_TOOL_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    report: { type: 'string', description: 'What was done and how the task was completed.' },
    evidence: {
      type: 'string',
      description: 'Concrete evidence that demonstrates completion, such as test output.',
    },
  },
  required: ['report'],
  additionalProperties: false,
} as const;

export async function reviewCompletion(
  claim: { task: string; report: string; evidence: string | undefined },
  options: CompletionOptions,
  signal?: AbortSignal,
): Promise<CompletionToolOutput> {
  const { evidence: fixedEvidence, minConfidence, onDecision, ...rest } = options;
  const { task: _task, toolName: _toolName, ...recipeOptions } = rest;
  const evidence = [fixedEvidence, claim.evidence]
    .filter((text): text is string => Boolean(text?.trim()))
    .join('\n\n');
  const decision = await completionGate(
    {
      task: claim.task,
      report: claim.report,
      ...(evidence ? { evidence } : {}),
      ...(minConfidence === undefined ? {} : { minConfidence }),
    },
    withSignal(recipeOptions, signal),
  );
  onDecision?.({
    report: claim.report,
    evidence: evidence || undefined,
    decision: structuredClone(decision),
  });
  const accepted = decision.status === 'ready' && decision.verdict === 'complete';
  const signals = decision.detected.length ? ` Signals: ${decision.detected.join(', ')}.` : '';
  const message = accepted
    ? 'The completion report was accepted.'
    : decision.status === 'review'
      ? `The completion report could not be judged confidently (verdict: ${decision.verdict}).${signals} Supply clearer evidence or continue working.`
      : `The completion report was not accepted (verdict: ${decision.verdict}).${signals} Finish the remaining work or supply evidence that demonstrates completion.`;
  return {
    accepted,
    verdict: decision.verdict,
    status: decision.status,
    detected: decision.detected,
    confidence: decision.confidence,
    message,
  };
}
