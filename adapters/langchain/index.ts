import { DynamicStructuredTool, tool } from '@langchain/core/tools';
import type { ToolRunnableConfig } from '@langchain/core/tools';
import { ToolMessage } from '@langchain/core/messages';
import type { ToolCall } from '@langchain/core/messages';
import type { RecipeName } from '../../catalog/schema.js';
import {
  COMPLETION_TOOL_DESCRIPTION,
  COMPLETION_TOOL_INPUT_SCHEMA,
  DEFAULT_COMPLETION_TOOL_NAME,
  reviewCompletion,
  type CompletionOptions,
  type CompletionToolOutput,
} from '../completion.js';
import {
  configureGuard,
  guardToolCall,
  type GuardOptions,
  type SkippedToolOutput,
} from '../guard.js';
import { defineRecipeTool, type RecipeToolOptions } from '../recipe-tool.js';
import { ensureInvocationIsActive, requireText } from '../shared.js';

export type { CompletionEvent, CompletionOptions, CompletionToolOutput } from '../completion.js';
export type {
  BlockedToolOutput,
  GuardEvent,
  GuardOptions,
  RuleBlockedToolOutput,
} from '../guard.js';
export type { RecipeToolOptions, RecipeToolOutput } from '../recipe-tool.js';
export type { ShadowToolOutput } from '../shadow.js';

type JsonSchema = Record<string, unknown>;

export type RecipeTool = DynamicStructuredTool<JsonSchema>;

export function recipeTool(name: RecipeName, options: RecipeToolOptions = {}): RecipeTool {
  const definition = defineRecipeTool(name, options);
  return tool(
    (input: unknown, config?: { signal?: AbortSignal }) =>
      definition.execute(input, config?.signal),
    {
      name: definition.name,
      description: definition.description,
      schema: definition.inputSchema as JsonSchema,
    },
  ) as RecipeTool;
}

export function recipeTools(
  names: readonly RecipeName[],
  options: RecipeToolOptions = {},
): RecipeTool[] {
  return names.map((name) => recipeTool(name, options));
}

export type GuardRequest = string | ((input: unknown, config: unknown) => string);

export type GuardToolsOptions = GuardOptions & { request: GuardRequest };

export type GuardableTool = {
  name: string;
  description: string;
  schema: unknown;
  returnDirect?: boolean;
  invoke(input: any, config?: any): Promise<unknown>;
};

export function guardTools(
  tools: readonly GuardableTool[],
  options: GuardToolsOptions,
): DynamicStructuredTool[] {
  const config = configureGuard(
    options,
    tools.map((tool) => tool.name),
  );
  return tools.map((original) => new GuardedTool(original, config));
}

class GuardedTool extends DynamicStructuredTool {
  constructor(
    private readonly original: GuardableTool,
    private readonly guardOptions: GuardToolsOptions,
  ) {
    super({
      name: original.name,
      description: original.description,
      schema: original.schema as JsonSchema,
      returnDirect: original.returnDirect ?? false,
      func: (input, _runManager, config) => this.invoke(input, config),
    });
  }

  override async invoke(input: unknown, config?: ToolRunnableConfig): Promise<any> {
    const { signal, request } = this.guardOptions;
    const invocationSignal = config?.signal;
    ensureInvocationIsActive(signal, invocationSignal);

    const invocation = captureInvocation(this.name, input, config, request);
    const guardResult = await guardToolCall(
      invocation.proposal,
      this.guardOptions,
      invocationSignal,
    );
    ensureInvocationIsActive(signal, invocationSignal);

    if (guardResult.blocked)
      return blockedResponse(this.name, invocation.proposal.toolCallId, guardResult);
    return invokeReviewedTool(this.original, invocation, guardResult.input);
  }

  override call(input: unknown, config?: ToolRunnableConfig, tags?: string[]): Promise<any> {
    return this.invoke(
      input,
      tags === undefined ? config : { ...config, tags: config?.tags ?? tags },
    );
  }
}

function captureInvocation(
  toolName: string,
  input: unknown,
  config: ToolRunnableConfig | undefined,
  request: GuardRequest,
) {
  const invocationConfig = config && { ...config };
  const inputIsToolCall = isToolCall(input);
  const args = inputIsToolCall ? input.args : input;
  const requestConfig = inputIsToolCall ? { ...config, toolCall: input } : config;
  const envelope = requestConfig?.toolCall && { ...requestConfig.toolCall };
  return {
    inputIsToolCall,
    config: invocationConfig,
    envelope,
    proposal: {
      toolName,
      toolCallId: envelope?.id,
      input: args,
      request: () => (typeof request === 'function' ? request(args, requestConfig) : request),
    },
  };
}

function isToolCall(input: unknown): input is ToolCall {
  return (
    typeof input === 'object' && input !== null && 'type' in input && input.type === 'tool_call'
  );
}

function blockedResponse(
  toolName: string,
  toolCallId: string | undefined,
  guardResult: SkippedToolOutput,
) {
  if (toolCallId === undefined) return guardResult;
  return new ToolMessage({
    name: toolName,
    tool_call_id: toolCallId,
    content: JSON.stringify(guardResult),
  });
}

function invokeReviewedTool(
  tool: GuardableTool,
  invocation: ReturnType<typeof captureInvocation>,
  reviewedInput: unknown,
) {
  const { inputIsToolCall, envelope, config } = invocation;
  const reviewedCall = envelope && { ...envelope, args: reviewedInput };
  const reviewedConfig = config?.toolCall ? { ...config, toolCall: reviewedCall } : config;
  return tool.invoke(inputIsToolCall ? reviewedCall : reviewedInput, reviewedConfig);
}

export function completionTool(
  options: CompletionOptions & { task: string },
): DynamicStructuredTool<typeof COMPLETION_TOOL_INPUT_SCHEMA> {
  return tool(
    (
      input: { report: string; evidence?: string },
      config?: { signal?: AbortSignal },
    ): Promise<CompletionToolOutput> =>
      reviewCompletion(
        { task: requireText(options.task, 'task'), report: input.report, evidence: input.evidence },
        options,
        config?.signal,
      ),
    {
      name: options.toolName ?? DEFAULT_COMPLETION_TOOL_NAME,
      description: COMPLETION_TOOL_DESCRIPTION,
      schema: COMPLETION_TOOL_INPUT_SCHEMA,
    },
  ) as DynamicStructuredTool<typeof COMPLETION_TOOL_INPUT_SCHEMA>;
}
