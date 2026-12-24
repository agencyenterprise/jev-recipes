# Route a request

<!-- BEGIN GENERATED: usage -->

Choose a named handler or return a review decision.

Use when: You need to send a request to the right handler, team, or department.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { route } from 'jev-recipes/route';

const result = await route({
  request: 'I was charged twice for my subscription. Can someone check the invoice?',
  routes: {
    billing: 'Payments, invoices, subscriptions, and refunds',
    technical: 'Errors, outages, and broken integrations',
  },
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo route`.

<details>
<summary>Illustrative result from the offline fixture</summary>

```json
{
  "model": "demo-fixture",
  "usage": {
    "input_tokens": 0,
    "output_tokens": 0
  },
  "status": "ready",
  "route": "billing",
  "suggestedRoute": "billing",
  "confidence": 0.9,
  "probabilities": {
    "billing": 0.95,
    "technical": 0.02,
    "__review__": 0.03
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`turn-intent`](../turn-intent/README.md): Use turn-intent to identify what a message is doing before choosing a handler.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `request`       | Yes      | string                       |
| `routes`        | Yes      | object                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

Run `npx jev-recipes demo route --compare` to try a clear match, a low-confidence suggestion and a request outside both queues. All three use hand-authored responses without a key.

A confident selection returns `status: "ready"` and the route name in `route`. A low-confidence result or the reserved `__review__` choice returns `status: "review"` and a null `route`.

`suggestedRoute` preserves a low-confidence suggestion. It is null when no route is selected. `confidence` and `probabilities` describe the model decision, including the `__review__` option.

The result includes model and token usage. Inspect the outcome as well as its review status.

## Dispatch in TypeScript

Keep the result inferred so a ready decision can index the handlers directly. This example makes a live call when you invoke `dispatch`.

```ts
import { route } from 'jev-recipes/route';

const handlers = {
  billing: (message: string) => console.log('Billing received', message),
  technical: (message: string) => console.log('Support received', message),
};

export async function dispatch(message: string) {
  const result = await route({
    request: message,
    routes: { billing: 'Payments and invoices', technical: 'Bugs and outages' },
  });
  if (result.status === 'review') {
    return { needsReview: true, suggestion: result.suggestedRoute };
  }
  handlers[result.route](message);
  return { needsReview: false };
}
```

After the review branch returns, `result.route` is `'billing' | 'technical'`. If you supply a dynamic `Record<string, string>`, the ready route is a string. A provider failure rejects the call before a handler runs.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |   110 |     100% |           100% |         35% |
| `jev-1.14.0` | 2026-12-24 |   110 |     100% |           100% |         33% |
| `jev-1.16.0` | 2026-12-24 |   110 |     100% |           100% |         21% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current mixed-source measurement; experimental.**

Measured on 110 golden cases against `jev-1.13.0`: **100% accurate** overall (contested cases 100%, adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `47f2015674f4ab7c9498d3ccfbd072384bc90f6c451edadcfe62cf24de2d402d`.

Scoring revision: 2.

110/110 cases correct; 72 ready, 38 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 70.02 ms, p95 128.37 ms. Usage: 47484 input tokens and 5416 output tokens across 110 logical requests.

Labels: unspecified (50 cases): Existing repository labels; independent review and original authorship were not recorded. author-synthetic (60 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 97% to 100%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 26%                | 100%                      |
| 0.6             | 28%                | 100%                      |
| 0.7             | 33%                | 100%                      |
| 0.8             | 35%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 43%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/route.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper. This folder owns the routing question, route criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Routes with overlapping descriptions can be difficult to distinguish. Describe their responsibilities clearly. Routing does not execute handlers or establish permission to act.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo route` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe route` to inspect the input and result schemas.

## Build a conversation

Use `route` for one request and [`route-many`](../route-many/README.md) for a batch of independent requests. If a request needs more detail, use [`clarify`](../clarify/README.md#build-a-conversation) to identify what to ask. Pass the original request and the customer's answer to `route` once you have the required information.
