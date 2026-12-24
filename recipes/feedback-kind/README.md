# Classify customer feedback

<!-- BEGIN GENERATED: usage -->

What is the primary kind of feedback in message?

Use when: You need to classify the kind of feedback expressed in a message.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { feedbackKind } from 'jev-recipes/feedback-kind';

const result = await feedbackKind({
  message: 'Could you add CSV export to the activity page?',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo feedback-kind`.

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
  "verdict": "feature_request",
  "confidence": 0.96,
  "probabilities": {
    "bug_report": 0,
    "feature_request": 1,
    "question": 0,
    "praise": 0,
    "complaint": 0,
    "other": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`turn-intent`](../turn-intent/README.md): Use turn-intent for the broader purpose of a conversational turn.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `message`       | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict           | Meaning                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `bug_report`      | Reports existing functionality behaving incorrectly.                                             |
| `feature_request` | Requests a new capability or changed behavior.                                                   |
| `question`        | Asks for information or instructions.                                                            |
| `praise`          | Primarily expresses positive feedback without another requested outcome.                         |
| `complaint`       | Primarily expresses dissatisfaction without a specific bug report, feature request, or question. |
| `other`           | The feedback has a clear purpose outside these categories.                                       |
| `unclear`         | The primary kind cannot be established.                                                          |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |     100% |           100% |         13% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         13% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         13% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **100% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `45782afa1572945cc2d5fe0d8281ec3d674f29f11c25cfb6c1296623e7db7f33`.

Scoring revision: 2.

16/16 cases correct; 14 ready, 2 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 65.51 ms, p95 88.71 ms. Usage: 8028 input tokens and 1148 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 81% to 100%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 100%                      |
| 0.6             | 13%                | 100%                      |
| 0.7             | 13%                | 100%                      |
| 0.8             | 13%                | 100%                      |
| 0.9             | 13%                | 100%                      |
| 0.95            | 19%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/feedback-kind.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Returns one primary category. It does not create a ticket, extract multiple issues, or set a priority.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo feedback-kind` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe feedback-kind` shows the input and result schemas.
