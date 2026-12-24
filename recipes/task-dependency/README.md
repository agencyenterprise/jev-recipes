# Check the dependency between two tasks

<!-- BEGIN GENERATED: usage -->

Identify whether either of two tasks requires the other to finish before it can start.

Use when: You need to decide whether two tasks can run in parallel or require a particular order.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { taskDependency } from 'jev-recipes/task-dependency';

const result = await taskDependency({
  firstTask: 'Build the release archive from the source code.',
  secondTask: 'Upload the completed release archive to the artifact store.',
  context:
    'The source code is available. No release archive exists yet, and uploading requires the completed archive.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo task-dependency`.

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
  "verdict": "first_before_second",
  "confidence": 0.96,
  "probabilities": {
    "first_before_second": 0.96,
    "second_before_first": 0.01,
    "independent": 0.01,
    "cyclic": 0.01,
    "unclear": 0.01
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`task-duplicate`](../task-duplicate/README.md): Use task-duplicate to detect repeated outcomes before scheduling tasks.
- [`step-complete`](../step-complete/README.md): Use step-complete to check whether evidence establishes a known prerequisite is already satisfied.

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

| Verdict               | Meaning                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `first_before_second` | The second task needs the first task to finish, and the first does not need the second to finish. |
| `second_before_first` | The first task needs the second task to finish, and the second does not need the first to finish. |
| `independent`         | Neither task needs the other to finish before it can start under the supplied conditions.         |
| `cyclic`              | Each task requires the other to finish before it can start.                                       |
| `unclear`             | The supplied descriptions do not establish the prerequisite relationship.                         |

The result has `status: 'ready'` when confidence meets `minConfidence` and the verdict is not `unclear`. Otherwise it has `status: 'review'`. An `unclear` verdict always requires review, even at high confidence or with a zero threshold. `ready` describes confidence in the assessment, not approval to act.

## Decision boundaries

These cases document the intended decision policy. They are not live model evaluation results.

| Supplied situation                                                               | Intended verdict      |
| -------------------------------------------------------------------------------- | --------------------- |
| Build an archive, then upload that archive when it does not yet exist.           | `first_before_second` |
| Upload a missing archive, paired with the task that builds it.                   | `second_before_first` |
| Proofread two separate supplied documents, with both documents available.        | `independent`         |
| Each task explicitly requires the other task's completed output before starting. | `cyclic`              |
| Two tasks are mentioned without enough information about their prerequisites.    | `unclear`             |

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (contested cases 100%, adversarial cases 80%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `d80dd1ea48078bdabd8e465acd1f1ee31d0a1d0c507619d6e69546774011b6eb`.

Scoring revision: 2.

15/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 67.56 ms, p95 77.62 ms. Usage: 9715 input tokens and 987 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 25%                | 92%                       |
| 0.6             | 25%                | 92%                       |
| 0.7             | 25%                | 92%                       |
| 0.8             | 31%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.75.

See the [full report, including misses](../../evals/results/task-dependency.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse

This checks a necessary execution order between two tasks. It does not check completion, pick a tool, or select the next task.

Uses the shared choice helper and makes one logical Jev request. It does not call another recipe or perform application actions.

## Limits

- Assesses only the supplied pair and prerequisites; does not build or validate a complete dependency graph.
- Independence of prerequisites does not establish that parallel execution is safe: shared resources, locks, permissions, and scheduling remain the caller's responsibility.
