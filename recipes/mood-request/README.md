# Identify a requested mood

<!-- BEGIN GENERATED: usage -->

What mood does the listener's message ask to hear?

Use when: A listener's message asks for a feeling from a musical performance and you need one of a fixed set of moods to steer the next passage.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { moodRequest } from 'jev-recipes/mood-request';

const result = await moodRequest({
  message: 'long day, can we get something soft and dreamy? trying to wind down before bed',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo mood-request`.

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
  "verdict": "calm",
  "confidence": 0.9,
  "probabilities": {
    "happy": 0.01,
    "sad": 0.02,
    "calm": 0.9,
    "energetic": 0.01,
    "tense": 0.01,
    "romantic": 0.03,
    "unclear": 0.02
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`emotion-kind`](../emotion-kind/README.md): Use emotion-kind to label the emotion the writer expresses, rather than the mood they ask the music to take on.
- [`turn-intent`](../turn-intent/README.md): Use turn-intent to find out what a message is doing conversationally before asking which mood it requests.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `message`       | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is one of `happy`, `sad`, `calm`, `energetic`, `tense`, `romantic`, `unclear`. `unclear` means the supplied facts do not establish a decision and always requires review.

A result is `ready` when `confidence` meets `minConfidence` and the verdict is not `unclear`. Inspect the verdict as well as the status: a ready result can name an outcome your application treats as negative. `probabilities` covers every verdict.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |            92% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 80%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `7e131585eab9f43c7db43b8e99d3468a7be2a90ffe1e820c4f6ff9595a1c4d87`.

Scoring revision: 2.

15/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 92%.

Latency: p50 69.4 ms, p95 79.99 ms. Usage: 9933 input tokens and 1185 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 19%                | 92%                       |
| 0.6             | 19%                | 92%                       |
| 0.7             | 19%                | 92%                       |
| 0.8             | 19%                | 92%                       |
| 0.9             | 25%                | 100%                      |
| 0.95            | 25%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.85.

See the [full report, including misses](../../evals/results/mood-request.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request.

## Limits

The label is the mood the listener asks the music to take on, which is not the same as how the listener feels, so it should not be used as a read on the listener's emotional state. Requests phrased as a tempo, style, or named piece carry no explicit feeling and land on `unclear`; use a separate classifier for those controls. One label is returned, so a message that asks for two moods at once is resolved to the one pressed hardest and application code should decide how to blend or sequence them.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo mood-request` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe mood-request` to inspect the input and result schemas.
