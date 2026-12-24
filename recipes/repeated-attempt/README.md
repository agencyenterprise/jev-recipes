# Compare attempted approaches

<!-- BEGIN GENERATED: usage -->

Does proposedAttempt use essentially the same approach as previousAttempt for objective?

Use when: You need to detect whether a proposed retry repeats an earlier approach.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { repeatedAttempt } from 'jev-recipes/repeated-attempt';

const result = await repeatedAttempt({
  objective: 'Find reset documentation.',
  previousAttempt: 'Search the help center for password reset.',
  proposedAttempt: 'Search the same help center for reset password.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo repeated-attempt`.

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
  "verdict": "same_approach",
  "confidence": 0.96,
  "probabilities": {
    "same_approach": 1,
    "different_approach": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`step-progress`](../step-progress/README.md): Use step-progress to assess what an attempted step actually changed.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field             | Required | Shape                        |
| ----------------- | -------- | ---------------------------- |
| `objective`       | Yes      | string                       |
| `previousAttempt` | Yes      | string                       |
| `proposedAttempt` | Yes      | string                       |
| `minConfidence`   | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict              | Meaning                                                                    |
| -------------------- | -------------------------------------------------------------------------- |
| `same_approach`      | The proposed attempt repeats the material method and relevant assumptions. |
| `different_approach` | The proposed attempt changes a material method, source, or assumption.     |
| `unclear`            | The attempts are not described precisely enough to compare.                |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      81% |            92% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **81% accurate** overall (adversarial cases 86%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `390016e47e7ecdc780729f33d7ebb8d7502f1fd556e3589bb2dc39a6e03e6348`.

Scoring revision: 2.

13/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 92%.

Latency: p50 67.31 ms, p95 126.41 ms. Usage: 7712 input tokens and 766 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 57% to 93%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 19%                | 92%                       |
| 0.6             | 19%                | 92%                       |
| 0.7             | 19%                | 92%                       |
| 0.8             | 19%                | 92%                       |
| 0.9             | 19%                | 92%                       |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.95.

See the [full report, including misses](../../evals/results/repeated-attempt.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Compares two attempts only. Counting repeats, deciding whether a retry is justified, and stopping loops belong in application code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo repeated-attempt` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe repeated-attempt` shows the input and result schemas.
