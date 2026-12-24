# Assess a candidate memory

<!-- BEGIN GENERATED: usage -->

How useful is fact for future work under purpose?

Use when: You need to assess whether a candidate fact is useful to remember for a stated purpose.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { memoryValue } from 'jev-recipes/memory-value';

const result = await memoryValue({
  fact: 'The user prefers short, direct support replies.',
  purpose: 'Help the user draft customer support replies across sessions.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo memory-value`.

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
  "verdict": "ongoing_value",
  "confidence": 0.96,
  "probabilities": {
    "ongoing_value": 1,
    "task_only": 0,
    "incidental": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`memory-scope`](../memory-scope/README.md): Use memory-scope to determine where a fact applies.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `fact`          | Yes      | string                       |
| `purpose`       | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict         | Meaning                                                                       |
| --------------- | ----------------------------------------------------------------------------- |
| `ongoing_value` | The fact has a clear recurring use for the supplied purpose beyond this task. |
| `task_only`     | The fact helps the current task but has no established recurring use.         |
| `incidental`    | The fact has no clear use for the supplied purpose.                           |
| `unclear`       | Its future usefulness cannot be established.                                  |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      81% |            91% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      81% |           100% |         44% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **81% accurate** overall (adversarial cases 80%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `b67fa10b030206142081bd047499f37e8129e133850d0c7a4ae0379316bab953`.

Scoring revision: 2.

13/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 91%.

Latency: p50 66.21 ms, p95 77.34 ms. Usage: 7489 input tokens and 843 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 57% to 93%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 86%                       |
| 0.6             | 19%                | 85%                       |
| 0.7             | 25%                | 92%                       |
| 0.8             | 31%                | 91%                       |
| 0.9             | 44%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.9.

See the [full report, including misses](../../evals/results/memory-value.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Assesses usefulness only. Storage consent, sensitive-data policy, retention, and deletion must be enforced separately.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo memory-value` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe memory-value` shows the input and result schemas.
