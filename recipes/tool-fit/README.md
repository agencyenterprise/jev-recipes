# Check a tool fit

<!-- BEGIN GENERATED: usage -->

Can the capabilities explicitly described in tool perform task?

Use when: You need to check whether a tool has the stated capability to perform a task.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { toolFit } from 'jev-recipes/tool-fit';

const result = await toolFit({
  task: 'Read the current incident status.',
  tool: 'Status reader: retrieves active incidents. It cannot create or modify incidents.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo tool-fit`.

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
  "verdict": "fits",
  "confidence": 0.96,
  "probabilities": {
    "fits": 1,
    "does_not_fit": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`argument-fit`](../argument-fit/README.md): Use argument-fit to validate the meaning of a proposed tool argument.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `task`          | Yes      | string                       |
| `tool`          | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict        | Meaning                                                                    |
| -------------- | -------------------------------------------------------------------------- |
| `fits`         | The described capabilities can perform the requested task.                 |
| `does_not_fit` | The described capabilities do not cover the task or explicitly exclude it. |
| `unclear`      | The capability description lacks facts needed to decide.                   |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      81% |           100% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |           100% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         31% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **81% accurate** overall (contested cases 0%, adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `f1cb86c0413c42037a1dc5a2ed88fc918bdbf8c2bc5bf85ecb68e7941c6f3364`.

Scoring revision: 2.

13/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 71.55 ms, p95 82.68 ms. Usage: 7304 input tokens and 672 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 57% to 93%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 25%                | 92%                       |
| 0.6             | 25%                | 92%                       |
| 0.7             | 25%                | 92%                       |
| 0.8             | 31%                | 100%                      |
| 0.9             | 31%                | 100%                      |
| 0.95            | 38%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.8.

See the [full report, including misses](../../evals/results/tool-fit.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Assesses a supplied capability description. It does not discover tools, validate credentials, or grant permission.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo tool-fit` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe tool-fit` shows the input and result schemas.
