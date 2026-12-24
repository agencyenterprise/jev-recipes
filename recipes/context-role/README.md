# Identify a passage role

<!-- BEGIN GENERATED: usage -->

What role does passage play in answering question?

Use when: You want to identify the role a passage plays in answering a question.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { contextRole } from 'jev-recipes/context-role';

const result = await contextRole({
  question: 'How do I reset my password?',
  passage: 'Passwords help protect access to accounts.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo context-role`.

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
  "verdict": "background",
  "confidence": 0.96,
  "probabilities": {
    "direct_evidence": 0,
    "background": 1,
    "unrelated": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`rerank`](../rerank/README.md): Use rerank to select and order passages by relevance.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `question`      | Yes      | string                       |
| `passage`       | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict           | Meaning                                                                          |
| ----------------- | -------------------------------------------------------------------------------- |
| `direct_evidence` | The passage directly supplies information needed to answer the question.         |
| `background`      | The passage helps interpret the topic but does not directly answer the question. |
| `unrelated`       | The passage contributes neither an answer nor useful background.                 |
| `unclear`         | Its relationship to the question cannot be established.                          |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         50% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         50% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |            92% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `02dded624212379c2016cf08f173e47cb8f3476177da33ec0f42b82d5b8eeded`.

Scoring revision: 2.

15/16 cases correct; 8 ready, 8 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 65.67 ms, p95 75.09 ms. Usage: 7208 input tokens and 843 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 91%                       |
| 0.6             | 44%                | 89%                       |
| 0.7             | 50%                | 100%                      |
| 0.8             | 50%                | 100%                      |
| 0.9             | 50%                | 100%                      |
| 0.95            | 50%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.65.

See the [full report, including misses](../../evals/results/context-role.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Classifies a passage contribution. It does not rank sources or prove the answer is supported.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo context-role` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe context-role` shows the input and result schemas.
