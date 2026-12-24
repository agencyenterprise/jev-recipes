# Check answer consistency

<!-- BEGIN GENERATED: usage -->

Do firstStatement and secondStatement make compatible claims about the same subject and circumstances?

Use when: You need to check whether two statements agree under the same conditions.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { answerConsistency } from 'jev-recipes/answer-consistency';

const result = await answerConsistency({
  firstStatement: 'Guests can export reports.',
  secondStatement: 'Guests cannot export reports.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo answer-consistency`.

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
  "verdict": "conflicting",
  "confidence": 0.96,
  "probabilities": {
    "consistent": 0,
    "conflicting": 1,
    "unrelated": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`verify`](../verify/README.md): Use verify to assess a claim against evidence rather than another statement.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field             | Required | Shape                        |
| ----------------- | -------- | ---------------------------- |
| `firstStatement`  | Yes      | string                       |
| `secondStatement` | Yes      | string                       |
| `context`         | No       | string                       |
| `minConfidence`   | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict       | Meaning                                                                                 |
| ------------- | --------------------------------------------------------------------------------------- |
| `consistent`  | Both statements concern the same subject and can hold under the supplied circumstances. |
| `conflicting` | The statements concern the same circumstances and make mutually incompatible claims.    |
| `unrelated`   | The statements concern different subjects or scopes that should not be compared.        |
| `unclear`     | The supplied circumstances do not resolve whether the statements conflict.              |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      81% |            90% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |      81% |            89% |         44% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |            92% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **81% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `02faef761059e027e3f0074ab3a6afb0da7600f5fbf123d3e7978ef76b6f5c5b`.

Scoring revision: 2.

13/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 90%.

Latency: p50 69.36 ms, p95 79.42 ms. Usage: 7595 input tokens and 821 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 57% to 93%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 91%                       |
| 0.6             | 31%                | 91%                       |
| 0.7             | 38%                | 90%                       |
| 0.8             | 38%                | 90%                       |
| 0.9             | 56%                | 86%                       |
| 0.95            | 63%                | 83%                       |

No threshold reaches 95% accuracy on ready results in this dataset.

See the [full report, including misses](../../evals/results/answer-consistency.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Checks semantic consistency between two statements. Exact numeric and date comparisons belong in code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo answer-consistency` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe answer-consistency` shows the input and result schemas.
