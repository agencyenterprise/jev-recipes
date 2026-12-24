# Check argument meaning

<!-- BEGIN GENERATED: usage -->

Does proposedValue for argument express the intended value in request and context?

Use when: You need to check whether a proposed argument value matches the user request.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { argumentFit } from 'jev-recipes/argument-fit';

const result = await argumentFit({
  request: 'Search closed incidents only.',
  argument: 'Incident status filter',
  proposedValue: 'open',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo argument-fit`.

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
  "verdict": "conflicts",
  "confidence": 0.96,
  "probabilities": {
    "fits": 0,
    "conflicts": 1,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`tool-fit`](../tool-fit/README.md): Use tool-fit to check the tool capability before choosing its arguments.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `request`       | Yes      | string                       |
| `argument`      | Yes      | string                       |
| `proposedValue` | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict     | Meaning                                                         |
| ----------- | --------------------------------------------------------------- |
| `fits`      | The proposed value matches the stated intent for this argument. |
| `conflicts` | The proposed value contradicts the stated intent.               |
| `unclear`   | The intended value is missing or ambiguous.                     |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |           100% |         38% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 83%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `b938c3c7deb365ab17e505a0b25c2bc8d41b2d15d6af86e6dadef16d84d80842`.

Scoring revision: 2.

14/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 65.31 ms, p95 82.17 ms. Usage: 7283 input tokens and 648 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 91%                       |
| 0.6             | 31%                | 91%                       |
| 0.7             | 38%                | 100%                      |
| 0.8             | 38%                | 100%                      |
| 0.9             | 44%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.65.

See the [full report, including misses](../../evals/results/argument-fit.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Does not validate schemas, compare identifiers, or enforce authorization. Check those deterministically before acting.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo argument-fit` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe argument-fit` shows the input and result schemas.
