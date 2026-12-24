# Compare a new fact with memory

<!-- BEGIN GENERATED: usage -->

How does newFact relate to existingMemory?

Use when: You need to compare a new fact with an existing memory for agreement or change.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { memoryRelation } from 'jev-recipes/memory-relation';

const result = await memoryRelation({
  existingMemory: 'The project uses npm.',
  newFact: 'We have switched this project from npm to pnpm.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo memory-relation`.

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
  "verdict": "updates",
  "confidence": 0.96,
  "probabilities": {
    "repeats": 0,
    "supplements": 0,
    "updates": 1,
    "conflicts": 0,
    "unrelated": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`memory-value`](../memory-value/README.md): Use memory-value to assess usefulness before deciding how to store a fact.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field            | Required | Shape                        |
| ---------------- | -------- | ---------------------------- |
| `existingMemory` | Yes      | string                       |
| `newFact`        | Yes      | string                       |
| `context`        | No       | string                       |
| `minConfidence`  | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict       | Meaning                                                                              |
| ------------- | ------------------------------------------------------------------------------------ |
| `repeats`     | The new fact restates the existing meaning without a material addition.              |
| `supplements` | The new fact adds compatible information while the existing memory still applies.    |
| `updates`     | The new fact explicitly changes or replaces the existing fact within the same scope. |
| `conflicts`   | The facts are incompatible within the same scope without an established replacement. |
| `unrelated`   | The facts concern unrelated subjects or scopes.                                      |
| `unclear`     | Their relationship cannot be resolved.                                               |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |           100% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |            93% |         13% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `227cae698e6c6a25fd15694b98090dd4a067565bf56b0efb041a3c82e9452b4e`.

Scoring revision: 2.

14/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 66.21 ms, p95 76.08 ms. Usage: 8191 input tokens and 1074 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 6%                 | 93%                       |
| 0.6             | 13%                | 93%                       |
| 0.7             | 25%                | 100%                      |
| 0.8             | 31%                | 100%                      |
| 0.9             | 31%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.65.

See the [full report, including misses](../../evals/results/memory-relation.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Compares two supplied facts. It does not select a memory to overwrite or resolve conflicts by timestamp alone.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo memory-relation` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe memory-relation` shows the input and result schemas.
