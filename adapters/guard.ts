import { z } from 'zod';
import { toolCallGateResultSchema } from '../recipes/tool-call-gate/index.js';
import type { ToolCallGateResult } from '../recipes/tool-call-gate/index.js';
import { previewToolCall, shadowToolOutputSchema } from './shadow.js';
import type { ShadowToolOutput } from './shadow.js';
import { evaluateProposal, ruleSchema, skippedToolSchema } from './tool-review.js';
import type { GuardOptions, ProposedCall } from './tool-review.js';

export { configureGuard } from './tool-review.js';
export type { GuardEvent, GuardOptions } from './tool-review.js';

const BLOCKED_TOOL_OUTPUT_KIND = 'jev-recipes/blocked-tool-output';

const ruleBlockedToolOutputSchema = skippedToolSchema.extend({
  kind: z.literal('jev-recipes/rule-blocked-tool-output'),
  source: z.literal('rule'),
  action: ruleSchema,
});

const modelBlockedToolOutputSchema = toolCallGateResultSchema
  .pick({ verdict: true, status: true, detected: true, confidence: true })
  .extend({
    kind: z.literal(BLOCKED_TOOL_OUTPUT_KIND),
    blocked: z.literal(true),
    action: ruleSchema,
    message: z.string(),
  });

export const blockedToolOutputSchema = z.union([
  modelBlockedToolOutputSchema,
  ruleBlockedToolOutputSchema,
  shadowToolOutputSchema,
]);

export type RuleBlockedToolOutput = z.infer<typeof ruleBlockedToolOutputSchema>;

export type BlockedToolOutput = {
  kind: typeof BLOCKED_TOOL_OUTPUT_KIND;
  blocked: true;
  action: 'ask' | 'deny';
  verdict: ToolCallGateResult['verdict'];
  status: ToolCallGateResult['status'];
  detected: ToolCallGateResult['detected'];
  confidence: number;
  message: string;
};

export type SkippedToolOutput = BlockedToolOutput | RuleBlockedToolOutput | ShadowToolOutput;
type GuardResult = { blocked: false; input: unknown } | SkippedToolOutput;

export async function guardToolCall(
  call: ProposedCall,
  options: GuardOptions,
  signal?: AbortSignal,
): Promise<GuardResult> {
  if (options.mode === 'shadow') {
    const preview = await previewToolCall(call, options, signal);
    options.onShadow?.({ ...preview });
    return preview;
  }

  const { toolName } = call;
  const review = await evaluateProposal(call, options, signal);
  if (review.source === 'rule') return ruleBlockedOutput(toolName, review.action);
  if (review.action === 'allow') return { blocked: false, input: review.input };
  return modelBlockedOutput(toolName, review.decision);
}

function ruleBlockedOutput(toolName: string, action: 'ask' | 'deny'): RuleBlockedToolOutput {
  return {
    kind: 'jev-recipes/rule-blocked-tool-output',
    toolName,
    source: 'rule',
    action,
    executed: false,
    blocked: true,
    message: blockedMessage(toolName, action),
  };
}

function modelBlockedOutput(toolName: string, decision: ToolCallGateResult): BlockedToolOutput {
  const action = decision.action === 'deny' ? 'deny' : 'ask';
  const risks = decision.detected.length ? ` Detected risks: ${decision.detected.join(', ')}.` : '';
  return {
    kind: BLOCKED_TOOL_OUTPUT_KIND,
    blocked: true,
    action,
    verdict: decision.verdict,
    status: decision.status,
    detected: decision.detected,
    confidence: decision.confidence,
    message: blockedMessage(toolName, action, risks),
  };
}

function blockedMessage(toolName: string, action: 'ask' | 'deny', risks = '') {
  return action === 'deny'
    ? `The call to ${toolName} was refused by policy and did not run.${risks} Do not retry it. Explain what you intended and continue with permitted work.`
    : `The call to ${toolName} did not run because a person must confirm it first.${risks} Do not retry it unattended. Explain what you intended and continue with other permitted work.`;
}
