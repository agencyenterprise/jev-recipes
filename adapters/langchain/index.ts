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
import { configureGuard, guardToolCall, type GuardOptions } from '../guard.js';
import { defineRecipeTool, type RecipeToolOptions } from '../recipe-tool.js';
import { requireText } from '../shared.js';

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
    const { request, ...options } = this.guardOptions;
    const invocationConfig = config && { ...config };
    options.signal?.throwIfAborted();
    invocationConfig?.signal?.throwIfAborted();
    const enveloped = isToolCall(input);
    const args = enveloped ? input.args : input;
    const requestConfig = enveloped ? { ...config, toolCall: input } : config;
    const envelope = requestConfig?.toolCall && { ...requestConfig.toolCall };
    const output = await guardToolCall(
      {
        toolName: this.name,
        toolCallId: envelope?.id,
        input: args,
        request: () => (typeof request === 'function' ? request(args, requestConfig) : request),
      },
      options,
      invocationConfig?.signal,
    );
    options.signal?.throwIfAborted();
    invocationConfig?.signal?.throwIfAborted();
    if (!output.blocked) {
      const reviewedCall = envelope && { ...envelope, args: output.input };
      const reviewedConfig = invocationConfig?.toolCall
        ? { ...invocationConfig, toolCall: reviewedCall }
        : invocationConfig;
      return this.original.invoke(enveloped ? reviewedCall : output.input, reviewedConfig);
    }
    const toolCallId = envelope?.id;
    return toolCallId === undefined
      ? output
      : new ToolMessage({
          name: this.name,
          tool_call_id: toolCallId,
          content: JSON.stringify(output),
        });
  }

  override call(input: unknown, config?: ToolRunnableConfig, tags?: string[]): Promise<any> {
    return this.invoke(
      input,
      tags === undefined ? config : { ...config, tags: config?.tags ?? tags },
    );
  }
}

function isToolCall(input: unknown): input is ToolCall {
  return (
    typeof input === 'object' && input !== null && 'type' in input && input.type === 'tool_call'
  );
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
