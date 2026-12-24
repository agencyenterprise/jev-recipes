# Compare passages for duplication

<!-- BEGIN GENERATED: usage -->

How much material information do firstPassage and secondPassage share?

Use when: You want to detect duplicate or overlapping information in two passages.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { passageDuplicate } from 'jev-recipes/passage-duplicate';

const result = await passageDuplicate({
  firstPassage: 'Select Forgot password to receive a reset email.',
  secondPassage: 'Use Forgot password and we will email a reset link.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo passage-duplicate`.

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
  "verdict": "duplicate",
  "confidence": 0.96,
  "probabilities": {
    "duplicate": 1,
    "overlapping": 0,
    "distinct": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`evidence-novelty`](../evidence-novelty/README.md): Use evidence-novelty to compare a passage with the evidence already collected.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `firstPassage`  | Yes      | string                       |
| `secondPassage` | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict       | Meaning                                                                   |
| ------------- | ------------------------------------------------------------------------- |
| `duplicate`   | Both passages convey substantially the same material information.         |
| `overlapping` | They share material information but at least one adds meaningful details. |
| `distinct`    | They convey materially different information.                             |
| `unclear`     | The meaning cannot be compared reliably.                                  |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      75% |           100% |         25% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |            92% |         19% |
| `jev-1.16.0` | 2026-12-24 |    16 |      75% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **75% accurate** overall (adversarial cases 67%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `f65b27397fc4204d63c5089ce2f6a35785214f004ae9167bd27f393310333a47`.

Scoring revision: 2.

12/16 cases correct; 12 ready, 4 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 66.08 ms, p95 76.15 ms. Usage: 7408 input tokens and 805 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 51% to 90%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 86%                       |
| 0.6             | 19%                | 92%                       |
| 0.7             | 25%                | 100%                      |
| 0.8             | 25%                | 100%                      |
| 0.9             | 25%                | 100%                      |
| 0.95            | 31%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.7.

See the [full report, including misses](../../evals/results/passage-duplicate.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Compares a supplied pair. It does not search a corpus, cluster documents, or remove content.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo passage-duplicate` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe passage-duplicate` shows the input and result schemas.
