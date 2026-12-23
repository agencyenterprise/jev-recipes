import { z } from 'zod';
import { toolCallGate } from '../recipes/tool-call-gate/index.js';
import type { ToolCallGateResult } from '../recipes/tool-call-gate/index.js';
import { jsonValueSchema, recordWithOwnKeys } from '../src/data.js';
import { nonEmptyText } from '../src/schema.js';
import type { RecipeOptions } from '../src/schema.js';
import { withSignal } from './shared.js';
import type { ShadowToolOutput } from './shadow.js';

export type ToolCall = {
  toolName: string;
  input: unknown;
  request: string;
  toolCallId?: string | undefined;
};

export type ReviewOptions = RecipeOptions & {
  policy?: string;
  context?: string;
  minConfidence?: number;
  rules?: Readonly<Record<string, 'ask' | 'deny'>>;
  onDecision?: (event: GuardEvent) => void;
};

export type GuardOptions = ReviewOptions & {
  mode?: 'enforce' | 'shadow';
  onShadow?: (preview: ShadowToolOutput) => void;
};

export type GuardEvent = {
  toolName: string;
  input: unknown;
  decision: ToolCallGateResult;
};

export type ProposedCall = Omit<ToolCall, 'request'> & { request: () => string };
export type ToolReview =
  | { source: 'rule'; action: 'ask' | 'deny' }
  | {
      source: 'model';
      action: ToolCallGateResult['action'];
      decision: ToolCallGateResult;
      input: unknown;
    };

const guardModeSchema = z.enum(['enforce', 'shadow']).default('enforce');
const toolInputSchema = jsonValueSchema.optional();
export const ruleSchema = z.enum(['ask', 'deny']);
const rulesSchema = recordWithOwnKeys(nonEmptyText, ruleSchema);
export const skippedToolSchema = z.object({
  toolName: nonEmptyText,
  blocked: z.literal(true),
  executed: z.literal(false),
  message: z.string(),
});

export function configureGuard<Options extends GuardOptions>(
  options: Options,
  toolNames?: readonly string[],
) {
  const mode = guardModeSchema.parse(options.mode);
  if (options.onShadow && mode !== 'shadow')
    throw new Error('Use mode "shadow" when collecting shadow previews.');
  const rules = rulesSchema.parse(options.rules === undefined ? {} : options.rules);
  if (toolNames && options.rules !== undefined) {
    const available = new Set(toolNames);
    for (const name of Object.keys(rules))
      if (!available.has(name)) throw new Error(`Unknown tool in rules: ${name}`);
  }
  return { ...options, mode, rules };
}

export async function evaluateProposal(
  call: ProposedCall,
  options: ReviewOptions,
  signal?: AbortSignal,
): Promise<ToolReview> {
  if (options.rules && Object.hasOwn(options.rules, call.toolName))
    return { source: 'rule', action: options.rules[call.toolName]! };
  const input = toolInputSchema.parse(call.input);
  const decision = await reviewToolCall(
    { ...call, input, request: call.request() },
    options,
    signal,
  );
  return { source: 'model', action: decision.action, decision, input };
}

async function reviewToolCall(
  call: ToolCall,
  options: ReviewOptions,
  signal?: AbortSignal,
): Promise<ToolCallGateResult> {
  const { policy, context, minConfidence, onDecision, ...recipeOptions } = options;
  const decision = await toolCallGate(
    {
      request: call.request,
      toolCall: renderToolCall(call.toolName, call.input),
      ...(context === undefined ? {} : { context }),
      ...(policy === undefined ? {} : { policy }),
      ...(minConfidence === undefined ? {} : { minConfidence }),
    },
    withSignal(recipeOptions, signal),
  );
  onDecision?.(structuredClone({ toolName: call.toolName, input: call.input, decision }));
  return decision;
}

function renderToolCall(toolName: string, input: unknown): string {
  return input === undefined ? `${toolName}()` : `${toolName}(${JSON.stringify(input)})`;
}
