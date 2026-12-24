# Detect an explicit urgency request

<!-- BEGIN GENERATED: usage -->

Does message explicitly request urgent attention?

Use when: You need to detect whether a message explicitly asks for urgent attention.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { urgencySignal } from 'jev-recipes/urgency-signal';

const result = await urgencySignal({
  message: 'Please treat this as urgent; we need someone to look at it immediately.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo urgency-signal`.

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
  "verdict": "expressed",
  "confidence": 0.96,
  "probabilities": {
    "expressed": 1,
    "not_expressed": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`issue-impact`](../issue-impact/README.md): Use issue-impact to assess the reported practical consequences.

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

| Verdict         | Meaning                                                                    |
| --------------- | -------------------------------------------------------------------------- |
| `expressed`     | The message explicitly asks for immediate, urgent, or expedited attention. |
| `not_expressed` | The message does not explicitly ask for urgent attention.                  |
| `unclear`       | The urgency language is too ambiguous to interpret.                        |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      81% |            92% |         25% |
| `jev-1.14.0` | 2026-12-24 |    16 |      81% |            92% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |      81% |            92% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **81% accurate** overall (contested cases 33%, adversarial cases 88%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `eb2808986879480070c9d9d7997a38584b33676c3f93b1beb72e58ddb79871e8`.

Scoring revision: 2.

13/16 cases correct; 12 ready, 4 review, 0 failed. Accuracy among ready cases: 92%.

Latency: p50 80.29 ms, p95 116.45 ms. Usage: 6939 input tokens and 695 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 57% to 93%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 79%                       |
| 0.6             | 19%                | 85%                       |
| 0.7             | 25%                | 92%                       |
| 0.8             | 25%                | 92%                       |
| 0.9             | 25%                | 92%                       |
| 0.95            | 25%                | 92%                       |

No threshold reaches 95% accuracy on ready results in this dataset.

See the [full report, including misses](../../evals/results/urgency-signal.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Detects an expressed urgency request. Compute deadline proximity and apply incident or service priority rules in code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo urgency-signal` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe urgency-signal` shows the input and result schemas.
