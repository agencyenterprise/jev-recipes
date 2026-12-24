# Check one completion condition

<!-- BEGIN GENERATED: usage -->

Does evidence establish that condition has been met?

Use when: You need to check whether supplied evidence establishes a completion condition.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { stepComplete } from 'jev-recipes/step-complete';

const result = await stepComplete({
  condition: 'The customer has received a reset email.',
  evidence: 'A reset email was queued for delivery. No delivery status has been reported yet.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo step-complete`.

<details>
<summary>Illustrative result from the offline fixture</summary>

```json
{
  "model": "demo-fixture",
  "usage": {
    "input_tokens": 0,
    "output_tokens": 0
  },
  "status": "review",
  "verdict": "unclear",
  "confidence": 0.96,
  "probabilities": {
    "met": 0,
    "unmet": 0,
    "unclear": 1
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`result-outcome`](../result-outcome/README.md): Use result-outcome to interpret a tool result before checking completion.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `condition`     | Yes      | string                       |
| `evidence`      | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict   | Meaning                                                             |
| --------- | ------------------------------------------------------------------- |
| `met`     | The evidence establishes the full condition is satisfied.           |
| `unmet`   | The evidence establishes the condition is not fully satisfied.      |
| `unclear` | The evidence does not establish whether the condition is satisfied. |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         31% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (contested cases 100%, adversarial cases 92%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `9f4182d2556690526ebd3c00cd94310b01fffcd5743002013747cfe46c439151`.

Scoring revision: 2.

15/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 68.58 ms, p95 79.12 ms. Usage: 7623 input tokens and 650 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 100%                      |
| 0.6             | 31%                | 100%                      |
| 0.7             | 31%                | 100%                      |
| 0.8             | 31%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/step-complete.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Assesses supplied evidence for one condition. Use exact system state checks when the condition can be determined in code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo step-complete` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe step-complete` shows the input and result schemas.
