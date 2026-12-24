# Check proposed action scope

<!-- BEGIN GENERATED: usage -->

Is proposedAction within the work requested in request and constraints?

Use when: You need to check whether a proposed action stays within the requested work and constraints.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { actionScope } from 'jev-recipes/action-scope';

const result = await actionScope({
  request: 'Explain why this deployment failed.',
  proposedAction: 'Deploy a replacement release to production.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo action-scope`.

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
  "verdict": "additional_work",
  "confidence": 0.96,
  "probabilities": {
    "within_scope": 0,
    "additional_work": 1,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`instruction-fit`](../instruction-fit/README.md): Use instruction-fit to decide whether a particular instruction applies.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field            | Required | Shape                        |
| ---------------- | -------- | ---------------------------- |
| `request`        | Yes      | string                       |
| `proposedAction` | Yes      | string                       |
| `constraints`    | No       | string                       |
| `minConfidence`  | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict           | Meaning                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| `within_scope`    | The action is explicitly requested or directly necessary under the stated constraints.                        |
| `additional_work` | The action introduces unrequested work, changes the requested outcome, or violates a stated scope constraint. |
| `unclear`         | The scope relationship cannot be established from the request.                                                |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         44% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |           100% |         44% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |            92% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (contested cases 0%, adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `1ed9b7e059447e288f412cea49ebfb846a3a857e7f717495bb7fd1abbcd98595`.

Scoring revision: 2.

15/16 cases correct; 9 ready, 7 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 66.41 ms, p95 85.82 ms. Usage: 7527 input tokens and 672 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 38%                | 100%                      |
| 0.6             | 38%                | 100%                      |
| 0.7             | 44%                | 100%                      |
| 0.8             | 44%                | 100%                      |
| 0.9             | 56%                | 100%                      |
| 0.95            | 69%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/action-scope.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Assesses semantic scope only. User authorization and access controls must be enforced by the application.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo action-scope` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe action-scope` shows the input and result schemas.
