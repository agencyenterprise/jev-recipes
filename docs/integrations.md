# Use a System One client

Every recipe sends its questions to Jev, the decision model from TypeSafe AI, through TypeSafe's **System One** API. The object that sends these requests is called a **client**. A client is any object with a `systemOne(request, options)` method.

You do not need to create a client for ordinary use. When you pass none, the recipe creates a TypeSafe client that reads `TYPESAFE_API_KEY` from the environment. Pass your own client when you want to:

- pin a model version or change the client's settings;
- send requests through Vercel AI Gateway instead of directly to TypeSafe;
- return saved responses in tests, so that no live request is made.

Recipe input validation, response parsing and the confidence threshold for `status: 'review'` stay the same with any client.

## Recipe options

Every recipe accepts an options object as its second argument:

| Option   | Meaning                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------ |
| `client` | The client that sends the request. The default is a new TypeSafe client created with `createClient()`. |
| `model`  | The Jev model ID for this call, such as `jev-1.13.0`. It overrides the client's default model.         |
| `signal` | An `AbortSignal`. Aborting it cancels the request, and the recipe call rejects.                        |

<a id="typesafe-direct"></a>

## Call TypeSafe directly

`createClient` from `jev-recipes/client` creates a client for the TypeSafe API. The following example pins a model version and routes one message:

```js
import { createClient } from 'jev-recipes/client';
import { route } from 'jev-recipes/route';

const client = createClient({
  apiKey: process.env.TYPESAFE_API_KEY,
  baseURL: 'https://api.typesafe.ai',
  defaultModel: 'jev-1.13.0',
});
const result = await route(
  {
    request: 'Please correct my invoice.',
    routes: { billing: 'Invoices', support: 'Product issues' },
  },
  { client },
);
```

Pin a model version when you compare evaluations. A model **alias**, such as the default `jev-latest`, is a name that TypeSafe can point to a different model over time. Each result reports the model that answered in its `model` field. See [TypeSafe models](https://docs.typesafe.ai/models).

### Client settings

`createClient(config)` returns a `TypeSafeClient` from the `@typesafe-ai/sdk` package. It passes every setting to that client, but it sets a 30-second timeout and turns logging off unless you supply other values. Settings that you omit fall back to environment variables and then to the SDK defaults:

| Setting        | Environment variable     | Default when omitted                                                                                      |
| -------------- | ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `apiKey`       | `TYPESAFE_API_KEY`       | None. The client throws an error if no key is found.                                                      |
| `baseURL`      | `TYPESAFE_BASE_URL`      | `https://api.typesafe.ai`                                                                                 |
| `defaultModel` | `TYPESAFE_DEFAULT_MODEL` | `jev-latest`                                                                                              |
| `timeout`      | None                     | 30,000 milliseconds                                                                                       |
| `logLevel`     | None                     | `off`. `TYPESAFE_LOG_LEVEL` has no effect unless you pass `logLevel` yourself.                            |
| `retry`        | None                     | The SDK's policy: up to two retries after HTTP 408, 429 or 5xx responses, connection errors and timeouts. |

Recipes add no retries of their own. The client refuses to run in a browser, because the page would expose your API key. Keep `TYPESAFE_API_KEY` and live calls on a server.

## Vercel AI Gateway

Vercel AI Gateway is a Vercel service that forwards requests to model providers and bills them to your Vercel account. It offers a TypeSafe-compatible endpoint. To use it, change the client's **base URL**, the address that the client sends requests to, and use a Gateway key instead of a TypeSafe key.

The following example reads `VERCEL_GATEWAY_API_KEY` first and `AI_GATEWAY_API_KEY` as a fallback:

```js
import { createClient } from 'jev-recipes/client';
import { route } from 'jev-recipes/route';

const apiKey = process.env.VERCEL_GATEWAY_API_KEY ?? process.env.AI_GATEWAY_API_KEY;
if (!apiKey?.trim()) throw new Error('Set VERCEL_GATEWAY_API_KEY or AI_GATEWAY_API_KEY.');
const client = createClient({
  apiKey,
  baseURL: 'https://ai-gateway.vercel.sh/typesafe',
  defaultModel: 'typesafe-ai/jev',
});
const result = await route(
  {
    request: 'Please correct my invoice.',
    routes: { billing: 'Invoices', support: 'Product issues' },
  },
  { client },
);
```

The example checks the key before it creates the client. Without this check, a missing key would leave `apiKey` undefined, and the client would fall back to `TYPESAFE_API_KEY`. A blank `VERCEL_GATEWAY_API_KEY` is rejected rather than replaced by `AI_GATEWAY_API_KEY`. The default client does not switch to the Gateway when these variables are set. You must pass the Gateway client explicitly.

The client posts to `/typesafe/v1/systemone`. This route keeps TypeSafe's `choice`, `score` and `noul` question types and response shapes. It is distinct from Gateway's `evaluate` API. Gateway handles billing for this configuration. See [Vercel's TypeSafe client documentation](https://vercel.com/changelog/ai-gateway-now-supports-typesafe-clients-and-http-api-for-jev).

## Run the examples

The examples are [clients.mjs](../examples/integrations/clients.mjs) and [run.mjs](../examples/integrations/run.mjs). To run them from a fresh copy of this repository:

1. Run `make setup` and `make build` from the repository root.
2. Set the credential for the transport you want to test: `TYPESAFE_API_KEY` for a direct request, or `VERCEL_GATEWAY_API_KEY` or `AI_GATEWAY_API_KEY` for the Gateway. The commands below also read a `.env` file in the repository root if one exists.
3. Run one of the following commands. Each makes a **paid live request**.

```sh
node --env-file-if-exists=.env examples/integrations/run.mjs direct --live
node --env-file-if-exists=.env examples/integrations/run.mjs gateway --live
```

The offline tests in `tests/tooling/integrations.test.mjs` use the real SDK with an intercepted HTTP transport. They check the URL, model, authentication header and parsed recipe result for both transports, and they confirm that the Gateway client never falls back to a TypeSafe credential. The [recorded live Gateway validation](gateway-validation.md) describes a separate, historical live run.

## Compatibility contract

A client is compatible when it sends System One requests and returns System One responses in the expected shape:

| Client                 | Required behavior                                                             | Verification                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| TypeSafe direct        | TypeSafe `systemOne` request and response format                              | Real SDK transport exercised offline in `tests/tooling/integrations.test.mjs`                        |
| Vercel Gateway         | `/typesafe/v1/systemone`, Gateway credentials, `typesafe-ai/jev` model        | Same offline transport tests; recorded live checks in `evals/evidence/`                              |
| Custom injected client | `systemOne(request, { signal })` returning the same answer and metadata shape | Recipe contract tests validate parsing; each custom transport needs its own integration verification |

A response contains `model`, `usage` with nonnegative integer `input_tokens` and `output_tokens`, and `answers` keyed by question name. Each answer has one of three shapes. See [TypeSafe's primitives](https://docs.typesafe.ai/introduction).

| Question type | Answer fields                                                                                                   |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| `choice`      | `choice`, one of the supplied labels; `confidence`; and `probabilities`, one for every label, summing to 1      |
| `score`       | `score`, the expected rubric level; `confidence`; and `probabilities`, one for every rubric level, summing to 1 |
| `noul`        | `noul`, the probability of a yes answer, from 0 to 1                                                            |

An injected client must honor the abort signal and must reject on failure. Recipes validate response shapes and reject malformed answers. They do not convert provider failures into successful judgments. Your application chooses retries and concurrency. A `ready` decision is not permission to execute an action.

## Model identity

In the recorded Gateway validation, both the request and the response identified the model as `typesafe-ai/jev`. This name is an alias. It does not verify which backend model version answered. Retain the requested and returned model names and the evaluation dates, and do not assume that the underlying model stayed the same across dates. A compatible transport does not establish a new model's accuracy or calibration.

To run a local archived evaluation through the Gateway, see [Gateway evaluation](evaluation.md#gateway-evaluation). A BYOK ("bring your own key") credential stored in Vercel is separate from the Gateway key that you use locally. A successful request verifies the connection. It does not by itself establish which upstream credential Vercel used.

## Agent frameworks

The [framework adapter guide](framework-adapters.md) covers `jev-recipes/ai-sdk` and `jev-recipes/langchain`. Both accept the same `{ client, model, signal }` options as a direct recipe call, so the clients above work unchanged.

## Coding assistants

Use the command-line tool to inspect a recipe's contract before you write an integration. These commands make no model calls:

```sh
npx jev-recipes list "customer follow-up"
npx jev-recipes describe followup-timing
npx jev-recipes example followup-timing
npx jev-recipes demo followup-timing
npx jev-recipes evidence followup-timing
```

Import the chosen recipe from its own path, such as `jev-recipes/followup-timing`. Validate user data against its input schema, supply only the context it needs, handle `status: 'review'` and keep business state in application code. Test representative cases with [the evaluator](evaluation.md). No additional server or discovery protocol is required. The [coding assistant guide](coding-assistants.md) explains each command and gives a prompt for your assistant.

## Check another System One model

Before you describe another model as compatible, follow these steps:

1. Record its requested ID, returned ID, provider endpoint, SDK version and the date.
2. Run transport tests for Choice, Score and Noul questions, including malformed output and cancellation.
3. Run representative development cases and retain the responses.
4. Freeze the model and the confidence policy.
5. Evaluate fresh held-out case families.

Keep compatibility separate from accuracy and calibration. An alias alone does not establish that the model version is stable.

The [support routing evaluator](../evals/support-routing/README.md) uses Gateway structured chat completions for its [fallback step](../evals/support-routing/fallback.mjs). The primary recipe still requires a System One client. See [Vercel structured outputs](https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-chat-completions/structured-outputs).

## Observe calls without logging customer content

The [shared example recorder](../examples/shared/decisions.mjs) supports client injection, cancellation, elapsed time, model and token metadata, and an optional `onDecision` observer. The [customer queue](../examples/customer-queue/README.md#observe-decisions) shows how to use it. By default, its events omit raw inputs, outputs and provider error text. An observer that fails does not change the decision. The recorder is example code. It is not a runtime dependency of the package or a hosted telemetry service.
