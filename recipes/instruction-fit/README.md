# Check instruction applicability

<!-- BEGIN GENERATED: usage -->

Does the explicit scope of instruction cover task and context?

Use when: You need to check whether an instruction applies to the current task and context.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { instructionFit } from 'jev-recipes/instruction-fit';

const result = await instructionFit({
  instruction: 'For customer-facing replies, use plain language.',
  task: 'Write an email explaining a password reset to a customer.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo instruction-fit`.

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
  "verdict": "applies",
  "confidence": 0.96,
  "probabilities": {
    "applies": 1,
    "does_not_apply": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`action-scope`](../action-scope/README.md): Use action-scope to check the boundaries of a proposed action.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `instruction`   | Yes      | string                       |
| `task`          | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict          | Meaning                                               |
| ---------------- | ----------------------------------------------------- |
| `applies`        | The task falls within the instruction's stated scope. |
| `does_not_apply` | The task falls outside the stated scope.              |
| `unclear`        | Missing or ambiguous scope facts prevent deciding.    |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      69% |            75% |         75% |
| `jev-1.14.0` | 2026-12-24 |    16 |      56% |            75% |         75% |
| `jev-1.16.0` | 2026-12-24 |    16 |      69% |            90% |         38% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **69% accurate** overall (contested cases 0%, adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `f432d8af237cbe4c8361fd7735b51d4a1cb26b6d73d51495189bd6b2b223a66a`.

Scoring revision: 2.

11/16 cases correct; 4 ready, 12 review, 0 failed. Accuracy among ready cases: 75%.

Latency: p50 69.33 ms, p95 106.63 ms. Usage: 7287 input tokens and 719 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 44% to 86%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 73%                       |
| 0.6             | 44%                | 89%                       |
| 0.7             | 56%                | 86%                       |
| 0.8             | 75%                | 75%                       |
| 0.9             | 75%                | 75%                       |
| 0.95            | 75%                | 75%                       |

No threshold reaches 95% accuracy on ready results in this dataset.

See the [full report, including misses](../../evals/results/instruction-fit.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Checks semantic applicability. Instruction priority, trust, permissions, and conflicts must remain application policy.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo instruction-fit` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe instruction-fit` shows the input and result schemas.
