# jev-recipes

**Ready-made AI decisions for JavaScript and TypeScript applications.** Each recipe answers one specific question about your data, such as "Which team should handle this message?" or "Should this agent be allowed to run this tool?" It returns a typed result and states how confident the answer is.

[![npm version](https://img.shields.io/npm/v/jev-recipes)](https://www.npmjs.com/package/jev-recipes)
[![CI](https://github.com/agencyenterprise/jev-recipes/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/agencyenterprise/jev-recipes/actions/workflows/ci.yml)
[![Node.js version](https://img.shields.io/node/v/jev-recipes)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/agencyenterprise/jev-recipes/blob/main/LICENSE)

[What it is](#what-jev-recipes-does) · [Try it](#try-it-without-an-api-key) · [Quickstart](#use-a-recipe) · [Recipe catalog](https://jev-recipes.com/recipes/) · [Examples](#examples-and-applications) · [Agent frameworks](#use-inside-an-agent-framework) · [Contributing](#contributing-and-support)

## What jev-recipes does

Many applications need small judgments about text. A support tool must decide which team receives a message. A search feature must decide which passages answer a question. An AI agent must decide whether an action is safe to take without asking a person. Writing these judgments as fixed rules is difficult, and asking a general chat model requires careful prompting and result checking.

jev-recipes packages each of these judgments as a **recipe**: a single JavaScript function with a defined input, a defined output and a tested policy for uncertain cases. Each recipe sends your input to **Jev**, a decision model from TypeSafe AI that assigns a probability to each possible answer. The recipe then applies a confidence threshold:

- If Jev is confident enough, the result has `status: 'ready'` and your application can act on it.
- If Jev is not confident enough, the result has `status: 'review'`. Your application should ask for more information or pass the case to a person.

The recipe only returns a decision. Your application stays in control of what happens next.

<!-- BEGIN GENERATED: summary -->

248 focused recipes for JavaScript and TypeScript. Route messages, check evidence, and label model responses with a function call.

<!-- END GENERATED: summary -->

## Try it without an API key

The following command runs a saved demonstration of the `route` recipe, which sends a customer message to the right team. It requires Node.js 22.23.4 or newer, works in any folder and makes no model calls.

```sh
npx jev-recipes demo route --compare
```

The demonstration uses three hand-written messages and a confidence threshold of 80%.

| Customer message                                                          | Result                                                                       |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| “I was charged twice for my subscription. Can someone check the invoice?” | Ready: send to `billing`. Jev is 90% confident.                              |
| “The payment page froze. Was I charged?”                                  | Review: `technical` was the best guess, but only at 60% confidence.          |
| “Are you hiring designers?”                                               | Review: the message fits neither team, so the recipe makes no suggestion.    |

Only send a message onward when `status` is `ready`. A `review` result always has `route: null`. If the service itself fails, the function throws an error instead of returning a result.

A second demonstration shows how the threshold affects mistakes. It replays 217 saved routing decisions at three different thresholds.

```sh
npx jev-recipes demo route-many --compare
```

In this saved data, raising the threshold from 90% to 95% sent 11 more tickets to a person for review but did not remove the two wrong assignments. The labels in this sample have not been independently verified. Before choosing a threshold, [measure it on your own tickets](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/evaluation.md#how-many-tickets-would-go-to-the-wrong-team).

## Use a recipe

You need **Node.js 22.23.4 or newer**, a project that uses ES modules, and a **[TypeSafe API key](https://console.typesafe.ai/keys)**. Live calls send your input to TypeSafe and use your API quota.

**1. Install the package** in your project folder.

```sh
npm install jev-recipes
```

**2. Add the code below to your application**, or save it as `route-message.mjs` to try it on its own.

The `.mjs` extension tells Node.js to treat the file as an ES module without any project configuration. In an existing project you can use `.js` with `"type": "module"` in `package.json`, or `.ts` with your usual TypeScript setup. See [Node.js module formats](https://nodejs.org/api/packages.html#type) for details.

<!-- BEGIN GENERATED: quickstart -->

```js
import { route } from 'jev-recipes/route';

const result = await route({
  request: 'I was charged twice for my subscription. Can someone check the invoice?',
  routes: {
    billing: 'Payments, invoices, subscriptions, and refunds',
    technical: 'Errors, outages, and broken integrations',
  },
});

if (result.status === 'ready') {
  console.log('Send this message to:', result.route);
} else {
  console.log('Needs review: ask for more detail or send to a person.');
}
```

<!-- END GENERATED: quickstart -->

**3. Set your API key and run the file.** Replace `your-api-key` with your TypeSafe key.

```sh
export TYPESAFE_API_KEY='your-api-key'
node route-message.mjs
```

If you saved the file as `route-message.js` in an ES module project, run `node route-message.js`. In an existing application or TypeScript project, use its normal start command.

<details>
<summary>Windows PowerShell</summary>

```powershell
$env:TYPESAFE_API_KEY = 'your-api-key'
node route-message.mjs
```

</details>

The expected output is:

```text
Send this message to: billing
```

A live result can differ from this example. When Jev is uncertain, the script prints the review message instead.

**Adapt it to your application.** Replace `request` with an incoming message and `routes` with your own team names and descriptions. Replace `console.log` with the code that assigns the message. Keep your API key and live calls on the server, never in browser code.

<a id="try-a-decision"></a>

<details>
<summary>Inspect a saved result without an API key</summary>

```sh
npx jev-recipes demo route
```

This command prints a saved JSON result with `result.status: "ready"` and `result.route: "billing"`. No model is called. Use it to inspect the result format before you set up a key.

</details>

<a id="understand-the-result"></a>

## Work with results

Every recipe returns a structured result or throws an error. The table below describes the possible outcomes.

| Outcome                                                 | Meaning and recommended action                                                                                   |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `status: 'ready'`                                       | Jev is confident enough. For `route`, `result.route` holds the chosen team, and your application can act on it.  |
| `status: 'review'`                                      | Jev is not confident enough. For `route`, `result.route` is `null`. Ask for more detail or involve a person.     |
| Results with several checks                             | Recipes such as `verify` return an overall verdict and a result for each item. Inspect both before acting.       |
| Invalid input, malformed model response, service error  | The function throws an error. Handle it as you would any failed network call.                                    |

A confidence score is not a guarantee. A confident answer can still be wrong, so measure each recipe on examples from your own application before you rely on it. Results also include the model name and token usage, which you can log for cost tracking and audits.

To configure a call, pass `{ client, model, signal }` as an optional second argument. The [shared options guide](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/README.md#shared-options-and-behavior) describes configuration, input limits and uncertainty handling.

In TypeScript, `route()` keeps the exact team names you supplied as its result type. After you check that `status` is `ready`, you can look up a handler by name without extra type checks. [See the dispatch example](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/route/README.md#dispatch-in-typescript).

<a id="find-the-right-recipe"></a>

## Find your recipe

The table lists common starting points. The [complete catalog](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/README.md) describes every recipe, and each recipe guide covers its inputs, results, limitations and related recipes.

| Your task                                              | Start with                                                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Send a request to the right team                       | [`route`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/route/README.md)                     |
| Route a large backlog of messages in fewer calls       | [`route-many`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/route-many/README.md)           |
| Find the passages that best answer a question          | [`rerank`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/rerank/README.md)                   |
| Check whether the evidence is enough to answer         | [`answerability`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/answerability/README.md)     |
| Check claims against supplied evidence                 | [`verify`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/verify/README.md)                   |
| Find missing or ambiguous requirements                 | [`clarify`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/clarify/README.md)                 |
| Label whether a response agrees with a claim           | [`claim-stance`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/claim-stance/README.md)       |
| Allow, ask about or deny an agent's tool call          | [`tool-call-gate`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/tool-call-gate/README.md)   |
| Check an agent's claim that a task is finished         | [`completion-gate`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/completion-gate/README.md) |
| Choose a model size and effort level for each request  | [`model-route`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/model-route/README.md)         |
| Choose a move from a game's available actions          | [`choose-action`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/choose-action/README.md)     |
| Choose a checkers move from a board and its legal moves | [`checkers-move`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/checkers-move/README.md)    |

You can search the catalog, inspect a recipe's inputs and view a saved result from the terminal without an API key:

```sh
npx jev-recipes list "enough evidence" --limit 5
npx jev-recipes describe answerability
npx jev-recipes demo answerability
```

Some recipes are also grouped into collections by topic:

- **[Agent harness](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/README.md#agent-harness)** covers decisions inside an AI agent's loop. For example, `tool-call-gate` reviews a tool call before it runs, `context-prune` selects old context to remove, and `completion-gate` checks a result before it is accepted. Search with `npx jev-recipes list harness`.
- **[Psychology & behavior](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/README.md#psychology--behavior)** covers wording annotations such as gain or loss framing, causal explanations and stated motivation. Search with `npx jev-recipes list psychology`.
- **[Music & sound](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/README.md#music--sound)** covers music generation and listener requests, such as `next-note` and `listener-request-kind`. Search with `npx jev-recipes list music`.

For games, [`game-action`](https://github.com/agencyenterprise/jev-recipes/blob/main/recipes/game-action/README.md) accepts your existing JSON game state and list of actions, and returns the selected action with your original IDs.

<a id="run-your-own-input-from-the-terminal"></a>

## Use the terminal

You can run any recipe from the command line, which is useful for testing or for calling recipes from other programming languages. First, create an example input file:

```sh
npx jev-recipes example route > input.json
```

Edit `request` and `routes` in `input.json`. Then set `TYPESAFE_API_KEY` and run the recipe:

```sh
npx jev-recipes run route input.json
```

The output is JSON. Read `result.status` and `result.route` to see the decision. To use a different recipe, replace `route` with its name in both commands. Run `npx jev-recipes --help` to list all commands.

The `run` command accepts JSON as a file or through standard input, encoded as UTF-8 or as UTF-16 with a byte-order mark. Text in any language is preserved.

The command reads environment variables but does not load `.env` files. Errors are written to standard error with exit code `1`. A `review` result is a successful run, so check the status before acting on the output.

## Why use a recipe?

You can ask Jev questions directly through TypeSafe's API or SDK. A recipe adds the parts that each decision needs on top of that: the question wording, input validation, response validation, the confidence policy and a typed result.

| Approach         | What you write yourself                                                     |
| ---------------- | --------------------------------------------------------------------------- |
| **Raw API**      | HTTP handling, the question, the choices, validation and review logic       |
| **TypeSafe SDK** | The question, the choices, task-specific validation and review logic        |
| **jev-recipes**  | `route({ request, routes })` and the application code that uses the result  |

All three approaches use the same service. [See the same task written all three ways](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/api-sdk-recipes.md).

## Go further

### Process many inputs at once

A single Jev request can answer several questions in parallel, so related inputs can share one call. `route-many` routes up to 500 messages, in groups of 20 by default, with one call per group:

```js
import { routeMany } from 'jev-recipes/route-many';

const result = await routeMany({
  requests: tickets.map((ticket) => ({ id: ticket.id, text: ticket.body })),
  routes: { billing: 'Payments and refunds', technical: 'Errors and outages' },
  batchSize: 20,
});

for (const item of result.items) {
  if (item.status === 'ready') assign(item.id, item.route);
  else queueForReview(item.id, item.suggestedRoute);
}
console.log(`${result.requestsMade} calls for ${result.requestCount} tickets`);
```

Accuracy can decrease as groups grow larger. Measure on your own labeled examples and adjust `batchSize`; the [evaluation tools](https://github.com/agencyenterprise/jev-recipes/blob/main/CONTRIBUTING.md#model-evaluation) report accuracy at each threshold.

### Use inside an agent framework

The `jev-recipes/ai-sdk` and `jev-recipes/langchain` modules connect recipes to agents built with the Vercel AI SDK or LangChain.js. With the AI SDK, `guardTools` reviews every tool call with `tool-call-gate`, `routeModelStep` chooses a model for each step with `model-route`, and `completionCheck` accepts a claim of completion only when `completion-gate` finds supporting evidence:

```js
import { generateText, stepCountIs } from 'ai';
import { completionCheck, guardTools, routeModelStep } from 'jev-recipes/ai-sdk';

const done = completionCheck();
const result = await generateText({
  model: careful,
  prompt: 'Run the account tests and publish release 1.2.0.',
  tools: { ...guardTools(tools, { rules: { publish_release: 'ask' } }), ...done.tools },
  prepareStep: routeModelStep({ candidates: [{ id: 'fast', text: 'Small edits.', model: fast }] }),
  stopWhen: [stepCountIs(8), done.stopWhen],
});
```

`recipeTools(['route', 'verify'])` turns any recipe into an agent tool. The LangChain adapter offers the same features for `bindTools`, `ToolNode` and `createAgent`. Install `ai` or `@langchain/core` yourself; jev-recipes does not install them. See the [framework adapter guide](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/framework-adapters.md) and the offline [AI SDK](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/ai-sdk-agent/README.md) and [LangChain](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/langchain-tools/README.md) examples.

### Test an agent with shadow mode

Shadow mode lets you compare Jev's recommendations with the decisions your team or agent already makes, without changing what happens. For example, an agent may propose a refund. Jev reviews a copy of the proposal and records whether it would allow the refund, ask a manager or deny it, while your existing process handles the actual request. You can then replay the saved decisions offline to see how a stricter rule, such as "always ask before refunds," would change the number of missed approvals and the number of extra reviews.

- To compare Jev with your team's decisions, use `shadowToolCall`. See [shadow mode in the evaluation guide](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/evaluation.md#preview-tool-calls-in-shadow-mode).
- To dry-run an agent's tools, wrap them with `mode: 'shadow'`. The wrapped tools never run, even when Jev would allow them. See [shadow mode in the framework adapter guide](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/framework-adapters.md#shadow-mode-and-tool-rules).

To try an offline example from a source checkout, run `make setup` and `make build`, then run the two commands below. The example contains five hand-written tool calls from a coding workflow. The second command adds a rule that requires approval for `edit_shared_draft`.

```sh
node dist/cli/index.js shadow
node dist/cli/index.js shadow --ask edit_shared_draft
```

With the rule, `unexpectedAllows` falls from 1 to 0 and `wouldAsk` rises from 2 to 3: one extra review catches the missed approval. Neither command needs an API key or runs a tool. Run `node dist/cli/index.js evidence tool-call-gate` to see how `tool-call-gate` was measured.

### Use a local or alternative model server

Recipes work with any server that implements TypeSafe's `systemOne` request format. Create a client with that server's `baseURL`, or set `TYPESAFE_BASE_URL` in the environment, and pass the client to a recipe:

```js
import { createClient } from 'jev-recipes/client';
import { route } from 'jev-recipes/route';

const client = createClient({
  baseURL: 'http://localhost:11434',
  apiKey: 'local',
});

const result = await route({ request, routes }, { client, model: 'my-local-model' });
```

The `model` option selects a model on that server. Recipes check every response against the same schemas, so a server that returns malformed data causes an error rather than a silent wrong answer.

### Build a complete support conversation

The [support conversation starter](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/support-routing/README.md) is a small web application. It checks a customer message for missing details, asks a follow-up question and continues with the customer's answer. It then proposes a team or asks a person to review the conversation.

```sh
cd examples/support-routing
npm ci --ignore-scripts
npm run dev
```

Open `http://localhost:3000` and choose **Ask and continue**. This folder works on its own and does not need the rest of the repository to be built. Edit `config.mjs` to set your teams, required details, questions and review policy. Run `npm run demo` for a command-line version. Saved scenarios work without an API key; the starter's guide explains live calls.

A separate, experimental [comparison of rules, Jev and a fallback](https://github.com/agencyenterprise/jev-recipes/blob/main/evals/support-routing/README.md) covers single-message routing only, not this conversation flow.

## Examples and applications

<a id="play-a-simulation"></a>

**Simulations.** The [examples gallery](https://jev-recipes.com/typesafeai-examples/) contains step-by-step simulations of recipes inside an application: an [email agent that tries to send a draft](https://github.com/agencyenterprise/jev-recipes/tree/main/examples/agent-authority), [a client call that turns into extra work](https://github.com/agencyenterprise/jev-recipes/tree/main/examples/scope-creep) and [a caller changing an appointment](https://github.com/agencyenterprise/jev-recipes/tree/main/examples/appointment-rebooking). Choose **Play simulation** and pause at any step to inspect the inputs, the recipe decisions and the action the application takes. The simulations use fictional conversations and saved model responses. They make no live calls and take no real actions.

**Workflow examples.** The [getting-started examples](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/getting-started/README.md) show ready results, uncertain results and service failures in runnable code. The [agent workflow](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/agent-loop/README.md) and [customer queue](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/customer-queue/README.md) examples show how decisions fit into larger applications. For live calls, you can use [TypeSafe directly or Vercel AI Gateway](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/integrations.md).

**Checkers.** The video below shows Jev playing checkers against itself with the `checkers-move` recipe. The [checkers example](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/checkers/README.md) explains how to run it locally.

[![Jev plays checkers against Jev using the checkers-move recipe](https://raw.githubusercontent.com/agencyenterprise/jev-recipes/main/examples/checkers/jev-vs-jev.gif)](https://www.youtube.com/shorts/Z282rGKysTg)

**Jevthoven.** [Jevthoven](https://jev-ai-music.com/) is a music application built with jev-recipes by this package's maintainer. Listeners choose a style, key and tempo, and the application shows Jev's musical decisions on a piano roll. Playback requires sign-in. [Read the integration example](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/jevthoven/README.md). Because the maintainer built it, it is a demonstration, not evidence of independent adoption or of recipe accuracy.

## Accuracy and testing

The tests in this repository check that the software behaves correctly. They do not measure how often Jev gives the right answer.

- **Software tests** use saved model responses. They cover valid and invalid inputs, confidence thresholds and malformed responses. The [CI workflow](https://github.com/agencyenterprise/jev-recipes/actions/workflows/ci.yml) runs them on Node.js 22 and 24 without live model calls.
- **Package tests** build the npm package, install it into a separate project and check every import, type declaration and offline command.
- **Accuracy** depends on your data. Use the [installed evaluator](https://jev-recipes.com/docs/evaluation/) to measure a recipe on your own labeled examples, save the model responses and replay different confidence thresholds offline.

The [Jev benchmark](https://jev-recipes.com/typesafeai-benchmark/) compares saved runs of different Jev versions on the same test cases. For each recipe, **Gained** counts answers that became correct and **Lost** counts answers that became incorrect. After a benchmark, the recipe's README shows development accuracy by model, separately from any held-out results. The [benchmark guide](https://github.com/agencyenterprise/jev-recipes/blob/main/site/benchmark-data/README.md) explains which cases qualify and how to reproduce the comparison.

The npm package contains compiled code, type declarations, catalog data and offline demonstration data. Importing a single recipe, such as `jev-recipes/route`, loads only that recipe and its dependencies, although installation downloads the whole package. [Release details](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/maintaining.md#release-a-new-version).

## AI alignment research

Researchers can use recipes as candidate annotation tools in controlled experiments. For example, `claim-stance` labels whether a response agrees with a claim, `verify` checks claims against supplied evidence, and `draft-compare` compares two responses using a rubric.

The [research guide](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/ai-alignment-research.md) explains how to validate these labels against human annotations, handle uncertainty and record reproducible results. The labels describe what a text says. They do not reveal a model's internal motives or prove that a model is aligned.

## Documentation versions

Links in this README point to the `main` branch, which can include unreleased changes. To read the documentation for your installed version, run `npm ls jev-recipes` in your project, then open the matching `v<version>` tag from the [list of release tags](https://github.com/agencyenterprise/jev-recipes/tags). The [release notes](https://github.com/agencyenterprise/jev-recipes/releases) describe new features and any changes you need to make when upgrading.

<a id="contribute"></a>
<a id="help-and-contributions"></a>

## Contributing and support

- [Ask a usage question](https://github.com/agencyenterprise/jev-recipes/issues/new?template=usage-question.yml) or [request a recipe](https://github.com/agencyenterprise/jev-recipes/issues/new?template=recipe-request.yml).
- [Report a software bug](https://github.com/agencyenterprise/jev-recipes/issues/new?template=bug-report.yml). Include the recipe name, the package and Node.js versions and a [minimal reproduction](https://github.com/agencyenterprise/jev-recipes/tree/main/examples/reproduction).
- [Report an unexpected model decision](https://github.com/agencyenterprise/jev-recipes/issues/new?template=model-decision.yml) and explain what you expected.
- [Tell us about your integration](https://github.com/agencyenterprise/jev-recipes/issues/new?template=share-integration.yml), even without a public link, or [contribute an example](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/README.md#add-your-project).

GitHub issues are public. Remove API keys and private data from inputs and logs before posting.

To contribute code or documentation, read the [contributing guide](https://github.com/agencyenterprise/jev-recipes/blob/main/CONTRIBUTING.md). It explains setup, the checks to run for each kind of change and how to submit a pull request. A typical first step from the repository root is:

```sh
make setup
make test RECIPE=route
```

## License

[MIT](https://github.com/agencyenterprise/jev-recipes/blob/main/LICENSE). This is an independent community project. Jev and TypeSafe are products of TypeSafe AI.
