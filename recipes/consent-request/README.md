# Detect an explicit consent request

<!-- BEGIN GENERATED: usage -->

Does text explicitly ask the reader for agreement or permission before something proceeds?

Use when: You need a yes/no check that a message, prompt, or notice actually asks for consent instead of announcing or assuming it before an action proceeds.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { consentRequest } from 'jev-recipes/consent-request';

const result = await consentRequest({
  text: 'Before we enable call recording on your account, we need your permission. Do you agree to have your support calls recorded for quality review? Reply YES to agree or NO to keep recording off.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo consent-request`.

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
  "probability": 0.95,
  "confidence": 0.95,
  "verdict": "requested"
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`confirmation-match`](../confirmation-match/README.md): Use confirmation-match to check whether a reply actually grants the consent that was requested.
- [`promise-check`](../promise-check/README.md): Use promise-check to detect commitments the text makes to the reader rather than permission it asks of them.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `text`          | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is `requested` when Jev's yes probability is at least 0.5 and `absent` otherwise. `probability` is that yes probability. `confidence` is the probability of the chosen side, so a 0.1 yes probability yields `absent` with 0.9 confidence.

A result is `ready` when `confidence` meets `minConfidence`. Otherwise it is `review`. Treat a review result as unknown and fall back to your safe default, such as holding the action until a person checks the wording.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         13% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |            94% |          0% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |            93% |          6% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 88%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `6b7ebf80c0bca66a68ef6753e879cdf0d898d5123effe13d1af4c1fb030f15e5`.

Scoring revision: 2.

15/16 cases correct; 14 ready, 2 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 67.02 ms, p95 73.91 ms. Usage: 7008 input tokens and 320 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 94%                       |
| 0.6             | 0%                 | 94%                       |
| 0.7             | 0%                 | 94%                       |
| 0.8             | 13%                | 100%                      |
| 0.9             | 25%                | 100%                      |
| 0.95            | 38%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.75.

See the [full report, including misses](../../evals/results/consent-request.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared gate helper, a single yes/no question. This folder owns the question wording, the outcome descriptions, and the review policy. A live invocation makes one logical Jev request.

## Limits

The recipe detects that the text asks for agreement or permission. It does not judge whether the request is specific, informed, or freely given enough to count as valid consent under any regulation, and it does not know whether the action actually waited for the answer. Notices that say continuing implies agreement are `absent`, since they inform rather than ask. To check whether a reply then grants the consent, use [`confirmation-match`](../confirmation-match/README.md).

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo consent-request` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe consent-request` to inspect the input and result schemas.
