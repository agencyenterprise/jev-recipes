# Identify the purpose of a trip

<!-- BEGIN GENERATED: usage -->

What purpose does the traveler's message express for the trip: business, leisure, a family visit, medical care, relocation, or attending an event?

Use when: A travel assistant needs to route a traveler's message to the right search defaults, policy, or recommendations based on why they are traveling, using only what the message and any prior context say.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { tripPurposeKind } from 'jev-recipes/trip-purpose-kind';

const result = await tripPurposeKind({
  message:
    "We are moving to Lisbon for good at the end of October. My partner's job transfers her there permanently and the kids start school in January. I need one-way flights for the four of us and somewhere to stay for the first three weeks until our long-term lease begins on 20 November.",
  context: 'Traveler previously asked this assistant about shipping household goods overseas.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo trip-purpose-kind`.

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
  "verdict": "relocation",
  "confidence": 0.9,
  "probabilities": {
    "business": 0.02,
    "leisure": 0.01,
    "family_visit": 0.02,
    "medical": 0.01,
    "relocation": 0.9,
    "event": 0.01,
    "unclear": 0.03
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`turn-intent`](../turn-intent/README.md): Use turn-intent to classify what a message is doing conversationally, such as requesting or correcting, rather than why the person is traveling.
- [`buying-intent`](../buying-intent/README.md): Use buying-intent to judge how close the traveler is to booking; this recipe identifies only the reason for the trip.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `message`       | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas. `context` is optional and is omitted from the request when absent.

## Result

`verdict` is one of `business`, `leisure`, `family_visit`, `medical`, `relocation`, `event`, `unclear`. `unclear` means the supplied facts do not establish a decision and always requires review.

A result is `ready` when `confidence` meets `minConfidence` and the verdict is not `unclear`. Inspect the verdict as well as the status: a ready result can name an outcome your application treats as negative. `probabilities` covers every verdict.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         19% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         19% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `9b1bdf2ea0b00cfd5371e5a9ef6bd4f8fad68a71c6a9bbb6ff7997bac6c0ffe2`.

Scoring revision: 2.

15/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 71.57 ms, p95 84.6 ms. Usage: 10253 input tokens and 1146 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 93%                       |
| 0.6             | 13%                | 93%                       |
| 0.7             | 13%                | 93%                       |
| 0.8             | 19%                | 100%                      |
| 0.9             | 19%                | 100%                      |
| 0.95            | 19%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.75.

See the [full report, including misses](../../evals/results/trip-purpose-kind.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request.

## Limits

The verdict names the purpose the traveler's own words express; it does not verify that purpose or infer one from the destination, the season, or the price of the fare. Trips that mix purposes, such as a conference followed by a week of sightseeing, resolve to the dominant one or to unclear rather than to several labels, so segment such trips in your own logic if you need both. Any decision that depends on the purpose, such as applying a corporate travel policy, a tax treatment, or a medical-travel benefit, belongs in application code with its own eligibility rules.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo trip-purpose-kind` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe trip-purpose-kind` to inspect the input and result schemas.
