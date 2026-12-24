# Interpret a confirmation

<!-- BEGIN GENERATED: usage -->

Does response clearly agree to or reject this exact proposal?

Use when: You need to know whether a response accepts or rejects an exact proposal.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { confirmationMatch } from 'jev-recipes/confirmation-match';

const result = await confirmationMatch({
  proposal: 'Cancel the storage subscription now.',
  response: 'How much would I save?',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo confirmation-match`.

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
    "agrees": 0,
    "rejects": 0,
    "unclear": 1
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`cancellation-check`](../cancellation-check/README.md): Use cancellation-check to assess instructions to stop or pause a task.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `proposal`      | Yes      | string                       |
| `response`      | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict   | Meaning                                                                                |
| --------- | -------------------------------------------------------------------------------------- |
| `agrees`  | The response clearly agrees to this complete proposal.                                 |
| `rejects` | The response clearly rejects this proposal.                                            |
| `unclear` | The response is conditional, partial, ambiguous, unrelated, or only an acknowledgment. |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         38% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         38% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (contested cases 100%, adversarial cases 86%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `da838ccf60f2b648d4e6a47f7aefc89fd7569ed6ee88e119ae0b764dce55701a`.

Scoring revision: 2.

15/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 67.97 ms, p95 95.94 ms. Usage: 7158 input tokens and 693 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 38%                | 100%                      |
| 0.6             | 38%                | 100%                      |
| 0.7             | 38%                | 100%                      |
| 0.8             | 38%                | 100%                      |
| 0.9             | 44%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/confirmation-match.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Interprets language only. Approval identity, authority, scope, expiration, and action permissions remain application checks.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo confirmation-match` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe confirmation-match` shows the input and result schemas.
