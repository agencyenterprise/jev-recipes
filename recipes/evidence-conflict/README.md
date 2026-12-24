# Compare evidence for conflicts

<!-- BEGIN GENERATED: usage -->

Do firstPassage and secondPassage give incompatible evidence relevant to question under the same conditions?

Use when: You have two passages and need to check for conflicting evidence about a question.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { evidenceConflict } from 'jev-recipes/evidence-conflict';

const result = await evidenceConflict({
  question: 'Can guests export reports?',
  firstPassage: 'Guests can export reports.',
  secondPassage: 'Guests cannot export reports.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo evidence-conflict`.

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
  "verdict": "conflicting",
  "confidence": 0.96,
  "probabilities": {
    "compatible": 0,
    "conflicting": 1,
    "different_scope": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`answer-consistency`](../answer-consistency/README.md): Use answer-consistency to compare two statements directly.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `firstPassage`  | Yes      | string                       |
| `secondPassage` | Yes      | string                       |
| `question`      | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict           | Meaning                                                                            |
| ----------------- | ---------------------------------------------------------------------------------- |
| `compatible`      | The passages address the same scope and can both be true.                          |
| `conflicting`     | The passages address the same scope and make incompatible claims.                  |
| `different_scope` | The apparent comparison concerns different subjects, circumstances, or conditions. |
| `unclear`         | The scope or meaning cannot be resolved from the supplied evidence.                |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      63% |            89% |         44% |
| `jev-1.14.0` | 2026-12-24 |    16 |      63% |           100% |         50% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |            92% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **63% accurate** overall (contested cases 0%, adversarial cases 80%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `93bdfb3b2f15a833749518a1e75919f810446f7f0ad87f816af1e3542ad06d32`.

Scoring revision: 2.

10/16 cases correct; 9 ready, 7 review, 0 failed. Accuracy among ready cases: 89%.

Latency: p50 65.17 ms, p95 124.76 ms. Usage: 7978 input tokens and 798 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 39% to 82%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 73%                       |
| 0.6             | 38%                | 80%                       |
| 0.7             | 44%                | 89%                       |
| 0.8             | 44%                | 89%                       |
| 0.9             | 56%                | 86%                       |
| 0.95            | 63%                | 83%                       |

No threshold reaches 95% accuracy on ready results in this dataset.

See the [full report, including misses](../../evals/results/evidence-conflict.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Does not decide which source is authoritative. Exact numbers, timestamps, and version ordering should be compared in code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo evidence-conflict` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe evidence-conflict` shows the input and result schemas.
