# Identify a conversation turn

<!-- BEGIN GENERATED: usage -->

What is the primary communicative purpose of message in context?

Use when: You need to classify a message as a request, answer, correction, cancellation, or acknowledgment.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { turnIntent } from 'jev-recipes/turn-intent';

const result = await turnIntent({
  message: 'Actually, use the staging account, not production.',
  context: 'The assistant is preparing a deployment.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo turn-intent`.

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
  "verdict": "correction",
  "confidence": 0.96,
  "probabilities": {
    "request": 0,
    "answer": 0,
    "correction": 1,
    "cancellation": 0,
    "acknowledgment": 0,
    "other": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`intent-change`](../intent-change/README.md): Use intent-change to assess how the message changes an existing goal.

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

| Verdict          | Meaning                                                                     |
| ---------------- | --------------------------------------------------------------------------- |
| `request`        | The message asks for new work or information.                               |
| `answer`         | The message supplies information requested earlier.                         |
| `correction`     | The message corrects a prior fact or instruction.                           |
| `cancellation`   | The message asks to stop or pause an existing task.                         |
| `acknowledgment` | The message acknowledges prior content without requesting substantive work. |
| `other`          | The purpose is clear but does not fit the listed purposes.                  |
| `unclear`        | The primary purpose cannot be established.                                  |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         13% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (contested cases 0%, adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `c0f03c358f71308e69085894a70719efe4803388c8ac219ffb7187aefcbbede4`.

Scoring revision: 2.

15/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 67.64 ms, p95 103.59 ms. Usage: 8457 input tokens and 1235 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 100%                      |
| 0.6             | 19%                | 100%                      |
| 0.7             | 19%                | 100%                      |
| 0.8             | 19%                | 100%                      |
| 0.9             | 31%                | 100%                      |
| 0.95            | 31%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/turn-intent.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Returns the primary purpose only. It does not split a message into separate requests or execute instructions.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo turn-intent` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe turn-intent` shows the input and result schemas.
