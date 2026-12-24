# Use recipes inside an agent framework

An **agent framework** is a library that runs a text model in a loop. In each step, the model can answer in text or request a **tool call**: a request to run one of the functions (**tools**) that your application provides, with arguments that the model chose. The [Vercel AI SDK](https://ai-sdk.dev/) and [LangChain.js](https://js.langchain.com/) are two such frameworks.

jev-recipes includes one **adapter** for each framework. An adapter converts recipes into objects that the framework already accepts, such as tools, a hook that runs before each step and a stop condition. The framework still runs the text model and the loop. Jev, the decision model from TypeSafe AI that every recipe calls, makes small decisions around the loop:

| Decision                                                        | Recipe            | Vercel AI SDK               | LangChain.js                |
| --------------------------------------------------------------- | ----------------- | --------------------------- | --------------------------- |
| Should this tool call run now, wait for a person or be refused? | `tool-call-gate`  | `guardTools`                | `guardTools`                |
| Which text model should handle this request?                    | `model-route`     | `routeModelStep`            | Not provided                |
| Does the reported work, with its evidence, complete the task?   | `completion-gate` | `completionCheck`           | `completionTool`            |
| Any recipe, offered to the text model as a tool                 | any               | `recipeTool`, `recipeTools` | `recipeTool`, `recipeTools` |

Each adapter calls the same recipe functions as a direct call. Input validation, response validation and the confidence threshold for `status: 'review'` are the same.

## Install a framework

The adapters need the framework package itself. Both framework packages are optional **peer dependencies** of jev-recipes: your project installs them, and jev-recipes uses the copy that your project installed. npm does not install them for you. Install the package for the framework you use, for example `npm install jev-recipes ai` or `npm install jev-recipes @langchain/core`.

| Import from             | Framework     | Peer dependency                  | Version used by this repository's tests |
| ----------------------- | ------------- | -------------------------------- | --------------------------------------- |
| `jev-recipes/ai-sdk`    | Vercel AI SDK | `ai` 7.0.0 or newer              | `ai` 7.0.137                            |
| `jev-recipes/langchain` | LangChain.js  | `@langchain/core` 1.0.0 or newer | `@langchain/core` 1.2.17                |

### Options that every adapter function accepts

Every adapter function accepts the three recipe options. They work as they do in a direct recipe call.

| Option   | Meaning                                                                                                                                                                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `client` | The object that sends requests to Jev. Without it, each recipe creates a TypeSafe client that reads `TYPESAFE_API_KEY`. To use Vercel AI Gateway or saved test responses instead, pass a client as described in [the integration guide](integrations.md). |
| `model`  | The Jev model ID, such as `jev-1.13.0`. This option does not select the text model that the framework runs.                                                                                                                                               |
| `signal` | An `AbortSignal` that cancels pending Jev requests. Guards, completion checks and recipe tools also stop when the framework aborts the tool call. `routeModelStep` uses only the signal that you supply.                                                  |

Live calls send data to TypeSafe and use your API quota. The [AI SDK example](../examples/ai-sdk-agent/README.md) and the [LangChain example](../examples/langchain-tools/README.md) run offline with saved responses.

## Vercel AI SDK

The following example gives the text model guarded tools, two recipe tools and a completion tool. It also chooses between two text models before the first step. In this example, `run_tests` and `publish_release` are AI SDK tools that your application defines, and `fast` and `careful` are AI SDK language models.

```js
import { generateText, stepCountIs, tool } from 'ai';
import { completionCheck, guardTools, recipeTools, routeModelStep } from 'jev-recipes/ai-sdk';

const done = completionCheck();
const result = await generateText({
  model: careful,
  prompt: 'Run the account tests and publish release 1.2.0.',
  tools: {
    ...guardTools(
      { run_tests, publish_release },
      { policy: 'Local reads and tests are allowed.', rules: { publish_release: 'ask' } },
    ),
    ...recipeTools(['route', 'verify']),
    ...done.tools,
  },
  prepareStep: routeModelStep({
    candidates: [
      {
        id: 'fast',
        text: 'Cheap and quick. Good for small edits and routine tool use.',
        model: fast,
      },
      {
        id: 'careful',
        text: 'Expensive. Best for hard debugging and ambiguous changes.',
        model: careful,
      },
    ],
  }),
  stopWhen: [stepCountIs(8), done.stopWhen],
});
```

The call proceeds as follows:

1. Before the first step, `routeModelStep` asks `model-route` which candidate should handle the prompt. The chosen model runs every step of this `generateText` call.
2. When the text model calls `run_tests`, `guardTools` sends the call and the policy to `tool-call-gate`. The tool runs only if Jev confidently allows it.
3. When the text model calls `publish_release`, the local rule `ask` applies. The tool does not run, and no Jev request is made. The text model receives a result that explains why.
4. The text model can call the `route` and `verify` recipes as ordinary tools.
5. When the text model calls `report_completion`, `completion-gate` checks the report against the task. An accepted report ends the loop. Otherwise the loop ends after eight steps.

The [runnable example](../examples/ai-sdk-agent/README.md) exercises the guard, model routing and completion check offline with a scripted text model.

### Functions

| Function                      | Recipe            | AI SDK setting         | Behavior                                                                                                                                                                                                                                         |
| ----------------------------- | ----------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `recipeTool(name, options)`   | any               | `tools`                | Returns one tool whose description and JSON input schema come from the recipe catalog. The text model writes the recipe input. The recipe validates that input and returns its full result.                                                      |
| `recipeTools(names, options)` | any               | `tools`                | Returns several recipe tools in an object keyed by recipe ID.                                                                                                                                                                                    |
| `guardTools(tools, options)`  | `tool-call-gate`  | `tools`                | Wraps each tool that has a local `execute` function. In enforce mode, allowed calls run and blocked calls return a reason. Other tools pass through unchanged, except as described in [shadow mode and tool rules](#shadow-mode-and-tool-rules). |
| `routeModelStep(options)`     | `model-route`     | `prepareStep`          | Chooses a candidate model once per `generateText` or `streamText` call and applies it to every step. An uncertain decision uses `fallback` when supplied, otherwise the call's own model.                                                        |
| `completionCheck(options)`    | `completion-gate` | `tools` and `stopWhen` | Adds a `report_completion` tool. Its stop condition fires when the last step contains an accepted report. A rejected report returns the reason to the model. Other conditions, such as a step limit, can also end the loop.                      |

### Options

The three recipe options above apply to every function. The other options are listed below.

| Option          | Used by                                           | Meaning                                                                                                    |
| --------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `description`   | `recipeTool`, `recipeTools`                       | Replaces the catalog description of the tool.                                                              |
| `request`       | `guardTools`, `routeModelStep`                    | The user request that Jev judges against. By default it comes from the conversation, as described below.   |
| `task`          | `completionCheck`                                 | The task that a completion report must satisfy. By default it comes from the conversation.                 |
| `policy`        | `guardTools`                                      | Your rules for tool calls, in plain text. Jev applies them in place of its default judgment.               |
| `context`       | `guardTools`, `routeModelStep`                    | Additional text that Jev considers.                                                                        |
| `rules`         | `guardTools`                                      | Exact tool names mapped to `ask` or `deny`. See [shadow mode and tool rules](#shadow-mode-and-tool-rules). |
| `mode`          | `guardTools`                                      | `enforce` (the default) or `shadow`.                                                                       |
| `onShadow`      | `guardTools`                                      | Receives each preview in shadow mode. It is allowed only in shadow mode.                                   |
| `candidates`    | `routeModelStep`                                  | Required. At least one `{ id, text, model }` entry, where `model` is an AI SDK language model.             |
| `fallback`      | `routeModelStep`                                  | The model to use when the decision is uncertain.                                                           |
| `evidence`      | `completionCheck`                                 | Evidence that the application adds to the evidence in every report.                                        |
| `toolName`      | `completionCheck`                                 | The tool name. The default is `report_completion`.                                                         |
| `minConfidence` | `guardTools`, `routeModelStep`, `completionCheck` | The confidence threshold that the recipe applies. Each recipe's default is 0.8.                            |
| `onDecision`    | `guardTools`, `routeModelStep`, `completionCheck` | Receives a copy of each Jev decision for logging. See [shared behavior](#shared-behavior).                 |

### Where the request text comes from

Jev judges a tool call against the user's request, and a completion report against the task. When you do not supply this text, the adapter reads it from the conversation:

- `guardTools` uses the text of the last user message, unless you supply `request`.
- `routeModelStep` uses the text of the first user message, unless you supply `request`.
- `completionCheck` uses the text of the first user message, unless you supply `task`.

A Jev review that needs this text throws an error if it cannot find any, so the tool does not run. A local tool rule applies before the guard looks for the request, so a rule needs no request text.

### Results of a guarded tool

In enforce mode, a guarded tool returns one of three results:

| Result                     | Type                    | Contents                                                                                                                      |
| -------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| The original tool's result | Your tool's output type | Returned when Jev allowed the call and the tool ran.                                                                          |
| A block from a Jev review  | `BlockedToolOutput`     | `{ kind: 'jev-recipes/blocked-tool-output', blocked: true, action, verdict, status, detected, confidence, message }`          |
| A block from a local rule  | `RuleBlockedToolOutput` | `{ kind: 'jev-recipes/rule-blocked-tool-output', toolName, source: 'rule', action, blocked: true, executed: false, message }` |

In shadow mode, a guarded tool returns only previews (`ShadowToolOutput`).

The `action` of a block is `ask` or `deny`. An uncertain Jev decision becomes `ask`. The `message` tells the text model that the call did not run and that it should not retry it unattended. The application decides whether to show an `ask` to a person. The adapter does not queue approval requests.

Guarded tools support regular results and streaming results. The wrapper's `execute` function returns an async iterable: `generateText` collects its final result, and `streamText` can also expose preliminary results. If you call `execute` directly, read it with `for await`:

```js
for await (const output of guarded.run_tests.execute(input, executionOptions)) {
  console.log(output);
}
```

If your tool declares an output schema, the adapter extends it to accept guard results. A successful tool result still passes through the tool's own `toModelOutput` formatter. A guard result is sent to the text model as JSON and skips that formatter. Ordinary tool data that happens to contain `blocked: true` still uses the original formatter, because the adapter recognizes guard results by their `kind`. For the same reason, save the complete output, including `kind`, when you store a conversation. Restored guard results are then still recognized.

### Recipe tool results

Recipe tools return `RecipeToolOutput`, which is typed as `Record<string, unknown> | null`. Some recipes return `null` for valid input. For example, `game-action` returns `null` without a Jev request when `legalActions` is empty. Check for `null` before you read fields of the output. Earlier versions of the adapter type declarations omitted `null`, so TypeScript code written for those versions may need this check.

The text model writes the whole recipe input. If the recipe's input schema includes a threshold such as `minConfidence`, the text model can set it.

### Model candidates

`routeModelStep` candidates carry the application's model instances. Jev sees only the `id` and `text` of each candidate. `model-route` prefers the cheapest model whose description clearly covers the request, so each `text` should state the model's cost and strengths.

## LangChain.js

The following example builds four LangChain tools. `runTests` and `dropTable` are existing LangChain tools in your application.

```js
import { tool } from '@langchain/core/tools';
import { completionTool, guardTools, recipeTools } from 'jev-recipes/langchain';

const request = 'Route this ticket and clean up the temporary test table.';
const tools = [
  ...recipeTools(['route']),
  ...guardTools([runTests, dropTable], {
    request,
    rules: { drop_table: 'ask' },
  }),
  completionTool({ task: request }),
];
```

Pass the tools to `bindTools`, a LangGraph `ToolNode` or `createAgent`. Object results become JSON in the tool message. The [runnable example](../examples/langchain-tools/README.md) invokes each tool directly with saved responses.

| Function                      | Recipe            | Behavior                                                                                                                                                             |
| ----------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `recipeTool(name, options)`   | any               | Returns a `DynamicStructuredTool` named after the recipe, with the catalog description and JSON input schema.                                                        |
| `recipeTools(names, options)` | any               | Returns several recipe tools in an array, in the order of `names`.                                                                                                   |
| `guardTools(tools, options)`  | `tool-call-gate`  | Wraps each tool and keeps its name, description, schema and `returnDirect` setting. An allowed call is passed to the original tool.                                  |
| `completionTool(options)`     | `completion-gate` | Returns a `report_completion` tool that returns `{ accepted, verdict, status, detected, confidence, message }`. Your application stops the loop on `accepted: true`. |

The LangChain functions accept the same options as the AI SDK functions, with these differences:

- `guardTools` accepts any object with `name`, `description`, `schema` and `invoke`.
- LangChain tools do not receive the conversation. For this reason, the `request` option of `guardTools` is required. It can be a string, or a function that receives the tool input and the run configuration and returns the request text for that call.
- `completionTool` requires `task`. It also accepts `evidence`, `toolName`, `minConfidence` and `onDecision`.

The guard reviews the arguments as the caller supplied them, before the original tool validates or transforms them. An allowed call passes the original input, or the original tool-call envelope, and the configuration to the original tool once. The original tool's validation, transformations, callbacks and returned artifacts are preserved. A blocked call skips the original tool entirely, including its validation and transformations. When the call has a tool-call ID, the guard returns a `ToolMessage` with that ID. Otherwise it returns the blocked object itself.

## Shadow mode and tool rules

`guardTools` has two modes in both adapters:

- **Enforce mode** (`mode: 'enforce'`, the default). Only a call that Jev allows runs. Other calls return a block.
- **Shadow mode** (`mode: 'shadow'`). No wrapped tool runs, even when Jev would allow it. Each call returns a **preview** that records what the guard would have done. Shadow mode is a dry run for testing a policy.

Because shadow mode disables the wrapped tools, use it in a separate run, not in the agent that does the real work. To compare Jev with a workflow that is already running, leave its tools unchanged and [review a copy of each proposal](evaluation.md#preview-tool-calls-in-shadow-mode) with `shadowToolCall` from `jev-recipes/evaluation`.

### Rules

**Rules** are local decisions that apply in both modes. The `rules` option maps exact tool names to `ask` or `deny`. A call to a tool with a rule does not reach Jev. It never runs the original tool and does not call `onDecision`. A rule cannot allow a call. Use `policy` to give Jev context for the calls that have no rule.

`guardTools` throws an error when it wraps the tools if `rules` names a tool that is not in the list, if `mode` is not `enforce` or `shadow`, or if `onShadow` is supplied in enforce mode. Remove `onShadow` when you switch from shadow mode to enforce mode.

### Example

The following example runs locally without an API key, because a rule decides the call. The rule marks the proposed call as requiring approval. The application decides how to request that approval.

```js
import { jsonSchema, tool } from 'ai';
import { guardTools } from 'jev-recipes/ai-sdk';
import { summarizeShadow } from 'jev-recipes/evaluation';

const observations = [];
const publish = tool({
  inputSchema: jsonSchema({ type: 'object' }),
  execute: async () => {
    throw new Error('The publish tool should never run during a preview.');
  },
});
const guarded = guardTools(
  { publish_release: publish },
  {
    request: 'Prepare a release for review.',
    mode: 'shadow',
    rules: { publish_release: 'ask' },
    onShadow: (preview) => observations.push({ preview }),
  },
);

const execution = { toolCallId: 'release-42', messages: [], context: {} };
for await (const preview of guarded.publish_release.execute({ version: '1.2.0' }, execution)) {
  console.log(preview.wouldAction, preview.executed);
}
console.log(summarizeShadow(observations));
```

The loop prints `ask false`. The summary counts one observed call with `wouldAsk: 1`. With LangChain, pass an array of tools to `guardTools` from `jev-recipes/langchain` and supply the same options.

### Preview contents

Every preview has `kind: 'jev-recipes/shadow-tool-output'`, the tool name, the tool-call ID when one is available, `source` (`rule` or `model`), `wouldAction`, `blocked: true`, `executed: false` and a `message`. A preview from a Jev review also contains the Jev model name, the confidence of the main verdict and a `reason`:

| `reason`                  | Meaning                                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| `verdict`                 | The guard would follow Jev's verdict: `allow`, `ask` or `deny`.                                    |
| `unclear`                 | Jev could not decide, so the guard would ask.                                                      |
| `low-confidence`          | Jev's confidence was below `minConfidence`, so the guard would ask.                                |
| `irreversible`            | Jev allowed the call but found that its effects cannot be undone, so the guard would ask.          |
| `uncertain-reversibility` | Jev allowed the call but could not tell whether its effects can be undone, so the guard would ask. |

A provider error rejects the call, and no preview is produced. To count such failures with `summarizeShadow`, record them as `{ failed: true }`.

A rule block in enforce mode and a preview have different `kind` values: `jev-recipes/rule-blocked-tool-output` and `jev-recipes/shadow-tool-output`. A rule block has no model confidence.

### The tool receives the arguments that Jev reviewed

Both adapters copy the arguments before the Jev review, and an allowed tool runs with that copy. `onDecision` receives a separate copy. A logger can therefore redact its own event without changing the tool input or the decision. Completion checks also give observers a separate copy of the decision.

Reviewed arguments must be JSON values. Omit optional properties whose value is `undefined`. For example, pass `{ amount: 120 }` when there is no note. Values such as `NaN`, `Map` and `Date` fail validation before the Jev review. A tool that takes no arguments can still receive `undefined`. A call that matches a local rule skips this check.

### AI SDK approvals, provider tools and callbacks

The AI SDK can ask for approval before it calls a wrapped tool. When `needsApproval` pauses a call, the wrapper has not run, so there is no shadow preview yet. To evaluate the proposed call while approval is pending, pass a copy to `shadowToolCall` and keep the SDK approval in place.

In shadow mode, and for any tool with a rule, the AI SDK adapter must control execution locally. For these tools:

- `guardTools` throws an error for provider-managed tools and for tools without a local `execute` function.
- The wrapper removes the tool's input callbacks (`onInputStart`, `onInputDelta` and `onInputAvailable`).

The host application still owns schema validation, request construction, logging callbacks, authorization and any work outside the wrapper. Use callbacks without side effects during a dry run.

## Shared behavior

- Each recipe validates its inputs and Jev's responses. Guards, completion checks and model routing accept `minConfidence` in their options. For `recipeTool` and `recipeTools`, a threshold is part of the recipe input when the recipe's schema supports one.
- A provider failure or an invalid Jev response rejects the tool call. The framework reports it as a tool error, and the guarded tool does not run.
- Guards, completion checks and model routing support `onDecision` for logging Jev decisions. Guard events include the tool name and input. Completion events include the report and evidence. Keep these events out of logs that must not contain customer content.
- In enforce mode, an allowed call runs the original tool. Your application must still enforce permissions, handle approvals and verify the outcome before it marks a task complete.
- The fixture tests and the examples verify control flow. They do not measure how accurate the recipes are on your tasks. See [evaluation](evaluation.md).
