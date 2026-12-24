# Check a previously attempted step

<!-- BEGIN GENERATED: usage -->

Does conversation establish whether the customer already performed step?

Use when: You need to know whether a customer already tried a troubleshooting step.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { attemptedStep } from 'jev-recipes/attempted-step';

const result = await attemptedStep({
  step: 'Clear the browser cache and try again.',
  conversation: 'I already cleared my browser cache and tried again. The error is still there.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo attempted-step`.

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
  "verdict": "tried",
  "confidence": 0.96,
  "probabilities": {
    "tried": 1,
    "not_tried": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`troubleshooting-fit`](../troubleshooting-fit/README.md): Use troubleshooting-fit to check whether the procedure fits the symptoms.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `step`          | Yes      | string                       |
| `conversation`  | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict     | Meaning                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------- |
| `tried`     | The conversation explicitly states or unambiguously reports that this step was performed. |
| `not_tried` | The conversation explicitly establishes the step has not been performed.                  |
| `unclear`   | There is no reliable statement of whether the step was performed.                         |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         38% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |           100% |         38% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `e5494f906b8b85717d63b563ed68afffef41dc1a7256a7d2d5cf4237dde13815`.

Scoring revision: 2.

15/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 70.71 ms, p95 81.87 ms. Usage: 7289 input tokens and 693 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 91%                       |
| 0.6             | 31%                | 91%                       |
| 0.7             | 38%                | 100%                      |
| 0.8             | 38%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.65.

See the [full report, including misses](../../evals/results/attempted-step.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Interprets reports of an attempt. It does not verify that the step was completed correctly or repeat the action.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo attempted-step` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe attempted-step` shows the input and result schemas.
