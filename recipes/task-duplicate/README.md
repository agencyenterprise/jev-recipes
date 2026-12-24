# Compare tasks for duplicate work

<!-- BEGIN GENERATED: usage -->

Decide whether two tasks request the same outcome, overlapping work, or distinct work.

Use when: You need to detect duplicate tasks before adding more work to a queue or plan.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { taskDuplicate } from 'jev-recipes/task-duplicate';

const result = await taskDuplicate({
  firstTask: 'Write a summary of the supplied onboarding guide for new hires.',
  secondTask:
    'Summarize the same supplied onboarding guide for new hires and translate the summary into Spanish.',
  context:
    'Both tasks require the same English summary; only the second also requires a Spanish translation.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo task-duplicate`.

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
  "verdict": "overlapping",
  "confidence": 0.96,
  "probabilities": {
    "duplicate": 0.013333333333333334,
    "overlapping": 0.96,
    "distinct": 0.013333333333333334,
    "unclear": 0.013333333333333334
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`repeated-attempt`](../repeated-attempt/README.md): Use repeated-attempt to compare the methods of two attempts toward one objective.
- [`task-dependency`](../task-dependency/README.md): Use task-dependency to check whether one task must finish before another starts.
- [`ticket-match`](../ticket-match/README.md): Use ticket-match to compare reported issues rather than requested work.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `firstTask`     | Yes      | string                       |
| `secondTask`    | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

Supply non-empty text for each required field. Optional `context` must also be non-empty when supplied. `minConfidence` defaults to `0.8` and accepts values from `0` to `1`.

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict       | Meaning                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `duplicate`   | Completing either task would fully satisfy the other under the same scope and constraints.       |
| `overlapping` | The tasks share requested work, but at least one includes material work the other does not.      |
| `distinct`    | The tasks have separate requested outcomes or incompatible scopes with no shared requested work. |
| `unclear`     | Their targets, scope, or intended outcomes cannot be compared from the supplied information.     |

The result has `status: 'ready'` when confidence meets `minConfidence` and the verdict is not `unclear`. Otherwise it has `status: 'review'`. An `unclear` verdict always requires review, even at high confidence or with a zero threshold. `ready` describes confidence in the assessment, not approval to act.

## Decision boundaries

These cases document the intended decision policy. They are not live model evaluation results.

| Supplied situation                                                                            | Intended verdict |
| --------------------------------------------------------------------------------------------- | ---------------- |
| Summarize the same document for the same audience, with different wording in the task titles. | `duplicate`      |
| Summarize a document, versus summarize it and translate that summary.                         | `overlapping`    |
| Summarize two different documents, each producing its own summary.                            | `distinct`       |
| Two tasks say "update the report" without identifying the report or requested changes.        | `unclear`        |

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      75% |           100% |         44% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |           100% |         44% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         31% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **75% accurate** overall (contested cases 0%, adversarial cases 80%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `b856d52c9f96c111db8eb3ece30e0f2a9c501f0ee8a94db9f04204f2a3f21287`.

Scoring revision: 2.

12/16 cases correct; 9 ready, 7 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 72.04 ms, p95 80.15 ms. Usage: 9375 input tokens and 809 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 51% to 90%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 25%                | 92%                       |
| 0.6             | 25%                | 92%                       |
| 0.7             | 31%                | 100%                      |
| 0.8             | 44%                | 100%                      |
| 0.9             | 44%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.65.

See the [full report, including misses](../../evals/results/task-duplicate.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse

This compares requested outcomes. repeated-attempt compares approaches, so two different approaches can still be duplicate tasks if they produce the same deliverable.

Uses the shared choice helper and makes one logical Jev request. It does not call another recipe or perform application actions.

## Limits

- Assesses described work only; does not merge queue entries, cancel tasks, or prove that an external action is safe to repeat.
- Shared topics or similar titles are insufficient to establish duplicate work.
