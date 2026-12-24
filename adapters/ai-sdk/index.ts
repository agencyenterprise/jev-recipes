import { asSchema, jsonSchema, tool } from 'ai';
import type {
  FlexibleSchema,
  LanguageModel,
  PrepareStepFunction,
  StopCondition,
  Tool,
  ToolSet,
} from 'ai';
import { z } from 'zod';
import type { RecipeName } from '../../catalog/schema.js';
import { modelRoute } from '../../recipes/model-route/index.js';
import type { ModelRouteResult } from '../../recipes/model-route/index.js';
import type { RecipeOptions } from '../../src/schema.js';
import {
  COMPLETION_TOOL_DESCRIPTION,
  COMPLETION_TOOL_INPUT_SCHEMA,
  DEFAULT_COMPLETION_TOOL_NAME,
  reviewCompletion,
  type CompletionOptions,
  type CompletionToolOutput,
} from '../completion.js';
import {
  blockedToolOutputSchema,
  configureGuard,
  guardToolCall,
  type BlockedToolOutput,
  type GuardOptions,
  type RuleBlockedToolOutput,
} from '../guard.js';
import { defineRecipeTool, type RecipeToolOptions, type RecipeToolOutput } from '../recipe-tool.js';
import type { ShadowToolOutput } from '../shadow.js';
import { ensureInvocationIsActive, requireText, resolveRecipeOptions } from '../shared.js';

export type { CompletionEvent, CompletionOptions, CompletionToolOutput } from '../completion.js';
export type {
  BlockedToolOutput,
  GuardEvent,
  GuardOptions,
  RuleBlockedToolOutput,
} from '../guard.js';
export type { RecipeToolOptions, RecipeToolOutput } from '../recipe-tool.js';
export type { ShadowToolOutput } from '../shadow.js';

export type RecipeTool = Tool<Record<string, unknown>, RecipeToolOutput>;

export function recipeTool(name: RecipeName, options: RecipeToolOptions = {}): RecipeTool {
  const definition = defineRecipeTool(name, options);
  return tool({
    description: definition.description,
    inputSchema: jsonSchema<Record<string, unknown>>(
      definition.inputSchema as Parameters<typeof jsonSchema>[0],
    ),
    execute: async (input, executionOptions) =>
      definition.execute(input, executionOptions.abortSignal),
  });
}

export function recipeTools(
  names: readonly RecipeName[],
  options: RecipeToolOptions = {},
): Record<string, RecipeTool> {
  return Object.fromEntries(names.map((name) => [name, recipeTool(name, options)]));
}

export type GuardToolsOptions = GuardOptions & { request?: string };

type ToolExecution<DEFINITION extends ToolSet[string]> = NonNullable<DEFINITION['execute']>;
type ToolOutput<RESULT> = RESULT extends AsyncIterable<infer OUTPUT> ? OUTPUT : Awaited<RESULT>;
type GuardedOutput<
  DEFINITION extends ToolSet[string],
  OPTIONS extends GuardToolsOptions,
> = OPTIONS extends { mode: 'shadow' }
  ? ShadowToolOutput
  : | ToolOutput<ReturnType<ToolExecution<DEFINITION>>>
    | BlockedToolOutput
    | ('rules' extends keyof OPTIONS ? RuleBlockedToolOutput : never)
    | ('mode' extends keyof OPTIONS
        ? 'shadow' extends OPTIONS['mode']
          ? ShadowToolOutput
          : never
        : never);
type GuardedExecution<DEFINITION extends ToolSet[string], OUTPUT> = {
  [KEY in keyof Pick<DEFINITION, 'execute'>]: (
    ...args: Parameters<ToolExecution<DEFINITION>>
  ) => AsyncGenerator<OUTPUT>;
};

type GuardedTool<DEFINITION extends ToolSet[string], OUTPUT> = DEFINITION extends unknown
  ? Omit<DEFINITION, 'execute' | 'toModelOutput' | 'outputSchema'> &
      GuardedExecution<DEFINITION, OUTPUT> & {
        outputSchema?: FlexibleSchema<OUTPUT>;
        toModelOutput?: NonNullable<
          Tool<Parameters<ToolExecution<DEFINITION>>[0], OUTPUT>['toModelOutput']
        >;
      }
  : never;

export type GuardedTools<TOOLS extends ToolSet, OPTIONS extends GuardToolsOptions = {}> = {
  [NAME in keyof TOOLS]: 'execute' extends keyof TOOLS[NAME]
    ? ToolExecution<TOOLS[NAME]> extends never
      ? TOOLS[NAME]
      : GuardedTool<TOOLS[NAME], GuardedOutput<TOOLS[NAME], OPTIONS>>
    : TOOLS[NAME];
};

export function guardTools<TOOLS extends ToolSet, const OPTIONS extends GuardToolsOptions = {}>(
  tools: TOOLS,
  options?: GuardToolsOptions & OPTIONS,
): GuardedTools<TOOLS, OPTIONS> {
  const config = configureGuard(options ?? {}, Object.keys(tools));
  return Object.fromEntries(
    Object.entries(tools).map(([name, definition]) => [name, guardTool(name, definition, config)]),
  ) as GuardedTools<TOOLS, OPTIONS>;
}

function guardTool(
  toolName: string,
  definition: ToolSet[string],
  options: GuardToolsOptions,
): ToolSet[string] {
  const execute = definition.execute;
  const neverExecute = options.mode === 'shadow' || Object.hasOwn(options.rules ?? {}, toolName);
  if (neverExecute && definition.type === 'provider')
    throw new Error(`Cannot guard provider-managed tool ${toolName} locally.`);
  if (typeof execute !== 'function') {
    if (neverExecute) throw new Error(`Cannot guard ${toolName} without a local execute function.`);
    return definition;
  }
  const toModelOutput = definition.toModelOutput;
  const guarded = { ...definition };
  if (neverExecute) {
    delete guarded.onInputStart;
    delete guarded.onInputDelta;
    delete guarded.onInputAvailable;
  }
  return {
    ...guarded,
    execute: async function* (input, executionOptions) {
      ensureInvocationIsActive(options.signal, executionOptions.abortSignal);
      const guardResult = await guardToolCall(
        {
          toolName,
          toolCallId: executionOptions.toolCallId,
          input,
          request: () =>
            options.request ?? requireText(lastUserText(executionOptions.messages), 'request'),
        },
        options,
        executionOptions.abortSignal,
      );
      ensureInvocationIsActive(options.signal, executionOptions.abortSignal);
      if (guardResult.blocked) {
        yield guardResult;
        return;
      }
      const output = execute(guardResult.input, executionOptions);
      if (isAsyncIterable(output)) yield* output;
      else yield await output;
    },
    ...(toModelOutput === undefined
      ? {}
      : {
          toModelOutput: (result: Parameters<NonNullable<Tool['toModelOutput']>>[0]) =>
            blockedToolOutputSchema.safeParse(result.output).success
              ? { type: 'json' as const, value: result.output }
              : toModelOutput(result),
        }),
    ...(definition.outputSchema === undefined
      ? {}
      : { outputSchema: includeBlockedOutput(definition.outputSchema) }),
  };
}

function isAsyncIterable(value: unknown): value is AsyncIterable<unknown> {
  return (
    typeof (value as AsyncIterable<unknown> | null | undefined)?.[Symbol.asyncIterator] ===
    'function'
  );
}

function includeBlockedOutput(outputSchema: FlexibleSchema): FlexibleSchema {
  const original = asSchema(outputSchema);
  return jsonSchema(
    async () => ({
      anyOf: [
        { $id: 'urn:jev-recipes:tool-output', ...(await original.jsonSchema) },
        z.toJSONSchema(blockedToolOutputSchema),
      ],
    }),
    {
      validate: async (value) => {
        const blocked = blockedToolOutputSchema.safeParse(value);
        if (blocked.success) return { success: true, value: blocked.data };
        return original.validate ? original.validate(value) : { success: true, value };
      },
    },
  );
}

export type ModelCandidate = { id: string; text: string; model: LanguageModel };

export type RouteModelStepOptions = RecipeOptions & {
  candidates: readonly ModelCandidate[];
  request?: string;
  context?: string;
  minConfidence?: number;
  fallback?: LanguageModel;
  onDecision?: (event: { decision: ModelRouteResult; model: LanguageModel | undefined }) => void;
};

export function routeModelStep(options: RouteModelStepOptions): PrepareStepFunction<any, any> {
  const { request, ...routing } = options;
  if (!routing.candidates.length) throw new Error('Supply at least one model candidate.');
  const selectedModelBySteps = new WeakMap<object, LanguageModel | undefined>();
  return async ({ initialMessages, steps }) => {
    if (!selectedModelBySteps.has(steps)) {
      const userRequest = request ?? requireText(firstUserText(initialMessages), 'request');
      const selected = await selectModelForRequest(userRequest, routing);
      selectedModelBySteps.set(steps, selected);
    }
    const model = selectedModelBySteps.get(steps);
    return model === undefined ? {} : { model };
  };
}

async function selectModelForRequest(request: string, options: RouteModelStepOptions) {
  const { candidates, context, minConfidence, fallback, onDecision } = options;
  const decision = await modelRoute(
    {
      request,
      models: candidates.map(({ id, text }) => ({ id, text })),
      ...(context === undefined ? {} : { context }),
      ...(minConfidence === undefined ? {} : { minConfidence }),
    },
    resolveRecipeOptions(options),
  );
  const model =
    decision.status === 'ready' && decision.selection !== null
      ? candidates.find((candidate) => candidate.id === decision.selection)?.model
      : fallback;
  onDecision?.({ decision, model });
  return model;
}

export type CompletionCheck = {
  tools: Record<string, Tool<{ report: string; evidence?: string }, CompletionToolOutput>>;
  stopWhen: StopCondition<any, any>;
};

export function completionCheck(options: CompletionOptions = {}): CompletionCheck {
  const toolName = options.toolName ?? DEFAULT_COMPLETION_TOOL_NAME;
  const report = tool({
    description: COMPLETION_TOOL_DESCRIPTION,
    inputSchema: jsonSchema<{ report: string; evidence?: string }>(COMPLETION_TOOL_INPUT_SCHEMA),
    execute: async (input, executionOptions) =>
      reviewCompletion(
        {
          task: options.task ?? requireText(firstUserText(executionOptions.messages), 'task'),
          report: input.report,
          evidence: input.evidence,
        },
        options,
        executionOptions.abortSignal,
      ),
  });
  return {
    tools: { [toolName]: report },
    stopWhen: ({ steps }) => {
      const last = steps.at(-1);
      return (
        last?.toolResults.some(
          (result) =>
            result.toolName === toolName &&
            typeof result.output === 'object' &&
            result.output !== null &&
            (result.output as CompletionToolOutput).accepted === true,
        ) ?? false
      );
    },
  };
}

function lastUserText(messages: readonly { role: string; content: unknown }[]) {
  return messageText(messages, 'user', 'last');
}

function firstUserText(messages: readonly { role: string; content: unknown }[]) {
  return messageText(messages, 'user', 'first');
}

function messageText(
  messages: readonly { role: string; content: unknown }[],
  role: 'user' | 'assistant',
  position: 'first' | 'last',
): string | undefined {
  const ordered = position === 'first' ? messages : [...messages].reverse();
  for (const message of ordered) {
    if (message.role !== role) continue;
    const text = contentText(message.content);
    if (text) return text;
  }
  return undefined;
}

function contentText(content: unknown): string {
  if (typeof content === 'string') return content.trim();
  if (!Array.isArray(content)) return '';
  return content
    .map((part: unknown) =>
      typeof part === 'object' && part !== null && 'text' in part && typeof part.text === 'string'
        ? part.text
        : '',
    )
    .filter((text) => text.trim())
    .join('\n')
    .trim();
}
