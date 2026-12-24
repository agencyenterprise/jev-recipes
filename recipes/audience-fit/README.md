# Check audience fit

<!-- BEGIN GENERATED: usage -->

Does the level of explanation in document fit the knowledge and needs explicitly described in audience?

Use when: You need to check whether a document suits the stated audience knowledge and needs.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { audienceFit } from 'jev-recipes/audience-fit';

const result = await audienceFit({
  document: 'Rotate the OAuth refresh token and invalidate the active session grant.',
  audience:
    'A customer unfamiliar with authentication terminology who wants to sign out of all devices.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo audience-fit`.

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
  "verdict": "too_technical",
  "confidence": 0.96,
  "probabilities": {
    "appropriate": 0,
    "too_technical": 1,
    "too_basic": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`tone-check`](../tone-check/README.md): Use tone-check to evaluate specific writing criteria.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `document`      | Yes      | string                       |
| `audience`      | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict         | Meaning                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `appropriate`   | The terminology and explanation suit the described knowledge and needs.                          |
| `too_technical` | The document assumes knowledge the supplied audience description says is absent.                 |
| `too_basic`     | The document spends its explanation below the stated needs without supplying the required depth. |
| `unclear`       | The audience or explanation is not specified enough to judge.                                    |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |     100% |           100% |         44% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         44% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         38% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **100% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `c799ac20b81cb63860ddb620177abf565faef40f9d431dd6db5b705b81c14e12`.

Scoring revision: 2.

16/16 cases correct; 9 ready, 7 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 65.69 ms, p95 91.71 ms. Usage: 7518 input tokens and 818 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 81% to 100%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 38%                | 100%                      |
| 0.6             | 38%                | 100%                      |
| 0.7             | 44%                | 100%                      |
| 0.8             | 44%                | 100%                      |
| 0.9             | 50%                | 100%                      |
| 0.95            | 50%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/audience-fit.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Uses only the supplied audience description. It does not infer ability from identity or rewrite the document.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo audience-fit` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe audience-fit` shows the input and result schemas.
