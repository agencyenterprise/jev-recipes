# Get started with Jev recipes

This guide takes you from a first offline demonstration to a tested decision in your own application. It assumes you have read, or skimmed, the [README](../README.md#use-a-recipe), which shows the shortest path to a live call.

jev-recipes is a JavaScript and TypeScript library. Each **recipe** is a function that asks **Jev**, a decision model from TypeSafe AI, one narrowly defined question. Examples include "Which team should handle this message?", "Which passages answer this question?" and "Should this agent run this tool?" The recipe validates your input, sends it to TypeSafe's System One API, validates the response and returns a typed result. Your application keeps control of tools, permissions and what happens next.

Every recipe call ends in one of three ways:

| Outcome            | Meaning                                                                                        | What your application does                         |
| ------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `status: 'ready'`  | Jev's confidence meets the recipe's threshold.                                                 | Act on the result.                                 |
| `status: 'review'` | Jev is not confident enough, or no available answer fits.                                      | Ask for more information or pass the case to a person. |
| Thrown error       | The input was invalid, the response was malformed, or the provider call failed.                | Handle it as you would any failed network call.    |

## Requirements

| Requirement                    | When you need it                                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Node.js 22.23.4 or newer       | Always.                                                                                                                    |
| A project that uses ES modules | When you import the library. The package defines only `import` entry points, so `require()` cannot load it.               |
| A TypeSafe API key             | Only for live calls. Set it as `TYPESAFE_API_KEY` on your server. The demonstrations in the next section work without one. |

## Try the library without an API key

The commands in this section use saved model responses. They make no model calls, need no account and work in any folder.

### Route three support tickets

```sh
npx jev-recipes demo route --compare
```

The `route` recipe sends a message to one of the teams you define. This demonstration uses two teams, `billing` and `technical`, and a confidence threshold of 80%. A **confidence threshold** is the minimum confidence Jev must report before the recipe returns `ready`.

1. The first ticket reports a duplicate charge. Jev chooses `billing` with 90% confidence, so the result is `ready`.
2. The second ticket asks whether a frozen payment page caused a charge. Jev's best guess is `technical`, but only at 60% confidence. The result is `review`, and `suggestedRoute` holds the guess.
3. The third ticket asks about a job opening. Neither team fits, so Jev selects the recipe's reserved review choice. The result is `review` and `suggestedRoute` is `null`.

Both `review` results have `route: null`, so code that dispatches on `route` cannot act on an uncertain decision by mistake.

### See how the threshold changes outcomes

```sh
npx jev-recipes demo route-many --compare
```

This command replays 217 saved tickets at thresholds of 80%, 90% and 95%. For each threshold it reports how many tickets would be dispatched, how many of those would go to the wrong team, and how many would go to review. A higher threshold sends more tickets to review but does not always remove wrong assignments. The [evaluation guide](evaluation.md#how-many-tickets-would-go-to-the-wrong-team) presents the results and the limits of this data.

### Preview agent actions in shadow mode

**Shadow mode** records what Jev would decide about an agent's tool call without running the tool. You can compare those decisions with the decisions your team actually made.

```sh
npx jev-recipes shadow
```

The output covers five hand-written tool calls from a coding workflow. Find the entry for `edit_shared_draft`. Jev would allow it (`wouldAction: "allow"`), but the comparison label says the team asked for confirmation (`actual: "ask"`). The summary counts this as one unexpected allow (`unexpectedAllows: 1`).

Next, add a rule that always requires confirmation for that tool:

```sh
npx jev-recipes shadow --ask edit_shared_draft
```

With the rule, `unexpectedAllows` falls from 1 to 0 and `wouldAsk` rises from 2 to 3. One extra review catches the missed approval. Neither command calls a model or runs a tool.

To see how the `tool-call-gate` recipe was measured, including the model, the case counts and the source of the labels, run `npx jev-recipes evidence tool-call-gate`. Before you let an agent act without confirmation, [record and replay observations from your own workflow](evaluation.md#preview-tool-calls-in-shadow-mode).

## Install the package

Install the library in your project:

```sh
npm install jev-recipes
```

For a new TypeScript project, also install the compiler and the Node.js type definitions:

```sh
npm install --save-dev typescript @types/node
```

## Make your first live call

Set `TYPESAFE_API_KEY` in your server environment. A live call sends the input to TypeSafe and uses your API quota. Keep the key and live calls on the server, never in browser code.

The following TypeScript example routes one message and handles all three outcomes:

```ts
import { route } from 'jev-recipes/route';

const handlers = {
  billing: () => console.log('Send to billing'),
  technical: () => console.log('Send to technical support'),
};

try {
  const result = await route({
    request: 'Please correct a duplicate charge.',
    routes: {
      billing: 'Payments, invoices, and refunds',
      technical: 'Errors, outages, and integrations',
    },
    minConfidence: 0.8,
  });
  if (result.status === 'ready') {
    handlers[result.route]();
  } else {
    console.log('Review required:', result.suggestedRoute);
  }
} catch (error) {
  console.error('Decision failed:', error);
}
```

The example has three separate paths:

- **Ready:** the `ready` branch calls the handler for the chosen team.
- **Review:** the `else` branch logs Jev's suggestion, which may be `null`. In an application, this branch asks for more detail or queues the message for a person.
- **Failure:** the `catch` block handles invalid input and provider errors.

A validated decision does not perform any action. Dispatch and access checks remain in your application.

**Types.** Let TypeScript infer the type of `result`. In the `ready` branch, `result.route` can only be `'billing'` or `'technical'`, so `handlers[result.route]` needs no extra type check. In the `review` branch, `result.route` is `null`. If you annotate the variable explicitly as `RouteResult`, it keeps the broader schema type, in which `route` is any string or `null`. The recipe also validates its input and the model response at runtime.

## Route requests and handle uncertainty

The [route recipe](../recipes/route/README.md) takes a request and an object that maps each route name to a description. Your application maps those names to handlers, as in the example above.

The recipe returns `review` in two situations:

1. Jev's confidence is below `minConfidence`. The default is `0.8` (80%).
2. Jev selects the reserved review choice, which means that no route fits or the request is ambiguous. This returns `review` regardless of confidence.

Confidence is the model's own estimate. It is not a measured accuracy. In the saved routing example, Jev reports 90% confidence for `billing`. With a threshold of 80% the result is `ready`. With a threshold of 95% the same response requires review. To compare thresholds on the same recorded responses without another model call, record an evaluation and use `replay`, as described in the next sections.

## Rerank evidence

The [rerank recipe](../recipes/rerank/README.md) takes a query and a list of retrieved passages, each with an `id` and `text`. It scores each passage for relevance to the query and returns the relevant passages in order, with their original IDs.

| Option         | Default | Effect                                                         |
| -------------- | ------- | -------------------------------------------------------------- |
| `topK`         | `5`     | The maximum number of passages returned (1 to 100).            |
| `minRelevance` | `0.5`   | The minimum relevance score a passage needs to be returned.    |

If no passage reaches `minRelevance`, the result has `status: 'review'`. The recipe does not retrieve documents, and a high relevance score does not show that a passage is true. Read each recipe's guide for its full contract and limitations before you use its result.

## Evaluate on your own data

A confidence threshold that works on demonstration data may not suit your application. The command-line tool can measure a recipe on your own labeled examples.

1. **Prepare labeled cases.** Write one JSON object per line in `routing-cases.jsonl`. Each case holds a recipe input and the answer you expect. The [labeling guide](evaluation.md#label-the-decision) describes the format.
2. **Run a live evaluation.** This step sends every input to TypeSafe and uses API quota. The output directory must not already exist.
3. **Replay at another threshold.** This step reuses the saved responses offline.
4. **Compare the two runs.** This step is also offline.

```sh
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --out ./results/baseline
npx jev-recipes replay ./results/baseline --min-confidence 0.9 --out ./results/review-at-90
npx jev-recipes compare ./results/baseline ./results/review-at-90
```

When you read the reports, keep these points in mind:

- **Overall accuracy** counts failed cases as incorrect. **Ready accuracy** counts only the cases that returned `ready`. The **review rate** is the share of completed cases that returned `review`. Each figure answers a different question.
- **Related cases are not independent.** Keep near-duplicate cases and variations of one example in the same `family`, and keep each family within one split. A **split** is a labeled subset of the cases: use `development` cases to choose a threshold and keep `held-out` cases unseen until the threshold is fixed.
- **Replay holds the responses fixed.** It changes only the threshold. A new recipe version or a different model needs a new live evaluation.
- **Saved fixtures and synthetic examples do not establish production accuracy.** Measurements made with an earlier version of a recipe remain labeled as earlier evidence.

The [evaluation guide](evaluation.md) covers datasets, splits, run limits and the archive format.

## Connect your workflow

The [integration guide](integrations.md) explains how to call TypeSafe directly or through Vercel AI Gateway, how to pass your own client, and how to cancel a call by passing an `AbortSignal` as the `signal` option. Both connections use the System One request format. A working connection does not establish that a recipe is accurate.

For further examples:

- The [getting-started examples](../examples/getting-started/README.md) show ready, review and failure paths for `route`, `rerank` and `tool-call-gate` in runnable code.
- The [support-routing starter](../examples/support-routing/README.md) is a small web application. It asks the customer for missing details before it proposes a team.
- The [framework adapter guide](framework-adapters.md) connects recipes to the Vercel AI SDK and LangChain.js.
- The [coding assistant guide](coding-assistants.md) explains how to ask an AI coding tool to add a recipe to your project.
