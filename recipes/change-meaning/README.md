# Assess a text revision

<!-- BEGIN GENERATED: usage -->

Does the revision from before to after change material meaning, conditions, or obligations?

Use when: You need to know whether a revision changes material meaning or obligations.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { changeMeaning } from 'jev-recipes/change-meaning';

const result = await changeMeaning({
  before: 'Guests may export reports.',
  after: 'Only workspace owners may export reports.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo change-meaning`.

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
  "verdict": "meaning_changed",
  "confidence": 0.96,
  "probabilities": {
    "meaning_changed": 1,
    "editorial_only": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`answer-invalidation`](../answer-invalidation/README.md): Use answer-invalidation to assess how changed evidence affects a saved claim.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `before`        | Yes      | string                       |
| `after`         | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict           | Meaning                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `meaning_changed` | The revision changes a material fact, condition, instruction, or implication.                         |
| `editorial_only`  | The revision preserves material meaning and changes only wording or presentation, or makes no change. |
| `unclear`         | The material effect cannot be determined from the supplied text.                                      |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      81% |            92% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |            92% |         19% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |            92% |         19% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **81% accurate** overall (contested cases 0%, adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `d992feb3afba4302ca36bb7941e43499c5bde44920d671161c6be574ea394c53`.

Scoring revision: 2.

13/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 92%.

Latency: p50 63.62 ms, p95 74.81 ms. Usage: 7306 input tokens and 718 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 57% to 93%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 86%                       |
| 0.6             | 13%                | 86%                       |
| 0.7             | 13%                | 86%                       |
| 0.8             | 19%                | 92%                       |
| 0.9             | 25%                | 100%                      |
| 0.95            | 31%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.9.

See the [full report, including misses](../../evals/results/change-meaning.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Compares supplied passages. It does not parse a repository diff or perform exact numeric and date comparisons.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo change-meaning` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe change-meaning` shows the input and result schemas.
