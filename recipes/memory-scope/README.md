# Identify memory scope

<!-- BEGIN GENERATED: usage -->

What is the narrowest explicitly supported scope of fact in context?

Use when: You need to identify the narrowest supported scope of a fact or preference.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { memoryScope } from 'jev-recipes/memory-scope';

const result = await memoryScope({
  fact: 'Use two-space indentation in this repository.',
  context: 'The user is describing the conventions for the billing service repository.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo memory-scope`.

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
  "verdict": "project",
  "confidence": 0.96,
  "probabilities": {
    "user": 0,
    "project": 1,
    "task": 0,
    "session": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`memory-subject`](../memory-subject/README.md): Use memory-subject to identify whom a candidate memory describes before assessing its scope.
- [`preference-kind`](../preference-kind/README.md): Use preference-kind to distinguish ongoing preferences from temporary instructions.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `fact`          | Yes      | string                       |
| `context`       | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict   | Meaning                                                                   |
| --------- | ------------------------------------------------------------------------- |
| `user`    | The fact explicitly applies to the user across projects or tasks.         |
| `project` | The fact applies to the identified project across its tasks.              |
| `task`    | The fact applies to the current task only.                                |
| `session` | The fact applies to this conversation session across its immediate tasks. |
| `unclear` | The intended scope is not established.                                    |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         38% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         19% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `b0c7a2cd8ac74b8d35e2e955607844c4bb12cd9041b8dad58208e36eeb2ff027`.

Scoring revision: 2.

14/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 68.59 ms, p95 92.32 ms. Usage: 7550 input tokens and 851 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 38%                | 100%                      |
| 0.6             | 38%                | 100%                      |
| 0.7             | 38%                | 100%                      |
| 0.8             | 38%                | 100%                      |
| 0.9             | 44%                | 100%                      |
| 0.95            | 63%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/memory-scope.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Identifies semantic scope. It does not identify a storage tenant, establish consent, or persist a memory.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo memory-scope` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe memory-scope` shows the input and result schemas.
