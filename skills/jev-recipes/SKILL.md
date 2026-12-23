---
name: jev-recipes
description: Add jev-recipes decisions to JavaScript or TypeScript applications. Use when the user mentions jev-recipes, when the project depends on or imports `jev-recipes`, or when the user asks to use a jev-recipes recipe for routing messages, ranking evidence, reviewing an agent's tool calls or another bounded decision about text.
---

# Build with jev-recipes

jev-recipes is an npm package of **recipes**. Each recipe is one function that answers one bounded question about the caller's data, such as "Which team should handle this message?" A recipe sends the input to **Jev**, a decision model served through TypeSafe's System One API, and returns a typed result:

- `status: 'ready'` means Jev was confident enough. The application can act on the result.
- `status: 'review'` means Jev was not confident enough. The application should ask for more detail or involve a person.
- Invalid input, a malformed model response or a service failure throws an error.

The recipe only recommends a decision. The application stays responsible for what happens next.

Follow the four steps below in order. Choose the smallest recipe that answers the user's question, and keep the project's existing architecture and provider setup.

## 1. Find the recipe

If the project does not depend on jev-recipes yet, add it with the project's existing package manager as part of the requested work. Then use the installed command-line tool. These commands work offline and need no API key:

```sh
npx --no-install jev-recipes list "route support tickets" --limit 5
npx --no-install jev-recipes describe route
npx --no-install jev-recipes example route
npx --no-install jev-recipes demo route
npx --no-install jev-recipes evidence route
```

Replace the search text and recipe name with the user's task.

- `list` finds recipes that match a search.
- `describe` gives the input and result schemas, the limitations and related recipes. Read it before writing code; do not rely on memory, because recipes change between versions.
- `example` prints valid input as JSON.
- `demo` prints a saved result without calling the model.
- `evidence` shows how the recipe's accuracy was measured, or that it has not been measured. Report this honestly to the user instead of claiming accuracy.

## 2. Write the integration

Import the recipe from its own path, such as `jev-recipes/route`. Validate input that comes from outside the application with the recipe's exported input schema, which is named `<recipeName>InputSchema`.

Handle every outcome explicitly:

```js
import { route } from 'jev-recipes/route';

try {
  const result = await route({ request, routes });
  if (result.status === 'ready') {
    await assignToTeam(result.route);
  } else {
    await sendToPerson(request);
  }
} catch (error) {
  await reportFailure(error);
}
```

Also follow these rules:

- Read the result schema from `describe`, including values that can be `null`. For example, `game-action` returns `null` when no legal actions are supplied.
- Check the decision itself before acting on a `ready` result. A confident answer can still be wrong.
- Keep dispatch, permissions, tool execution, audio playback and application state in application code, not inside the recipe call.
- Keep `TYPESAFE_API_KEY` and live calls on the server. Never place them in browser code.
- To configure a call, pass `{ client, model, signal }` as the optional second argument. A custom client must implement TypeSafe's `systemOne` contract; general chat clients do not work.

For provider setup, use the [integration guide](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/integrations.md). The Vercel AI Gateway example reads `VERCEL_GATEWAY_API_KEY` or `AI_GATEWAY_API_KEY`. The default client does not switch to the Gateway when those variables are set.

## 3. Test without live calls

Write tests that inject a fixture client returning saved responses. Cover the `ready` path, the `review` path and a thrown service error. These tests need no API key and cost nothing.

Live calls send the user's data to TypeSafe and use their API quota. Before running one, explain what it will send and ask the user to approve it.

## 4. Measure accuracy when the user needs it

Passing fixture tests show that the code handles each outcome. They do not show how often Jev is right. When the user wants to know accuracy, follow the [evaluation guide](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/evaluation.md):

- Keep the model responses and record where each expected label came from.
- Choose the confidence threshold using development cases only.
- Measure the final result on held-out cases that were not used for tuning.
- If there is no measurement, or the measurement does not meet the user's needs, describe the recipe as experimental.

## Starting points for common tasks

- **Routing, evidence selection or action review:** start from the [three workflow examples](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/getting-started/README.md).
- **Vercel AI SDK or LangChain.js agents:** use the [framework adapters](https://github.com/agencyenterprise/jev-recipes/blob/main/docs/framework-adapters.md). Both adapters provide `guardTools` and `recipeTools`. The AI SDK adapter also provides `routeModelStep` and `completionCheck`, and the LangChain.js adapter provides `completionTool`. To preview guarded tool calls without running the original tools, use `mode: 'shadow'` in a separate run. Reviews in shadow mode still call the model and use quota unless a local rule or fixture handles the call.
- **A support conversation that asks for missing details:** use the [support-routing starter](https://github.com/agencyenterprise/jev-recipes/blob/main/examples/support-routing/README.md). Keep the original request and the customer's answers across turns. Its optional second opinion runs only when the first result is uncertain but still suggests a team. A request that fits no team stays in review. Its [comparison harness](https://github.com/agencyenterprise/jev-recipes/blob/main/evals/support-routing/README.md) measures single-message routing only, so evaluate the conversation flow separately.
