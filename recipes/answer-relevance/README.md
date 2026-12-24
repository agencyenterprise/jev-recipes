# Check answer relevance

<!-- BEGIN GENERATED: usage -->

How directly does draft address request?

Use when: You need to check whether a draft stays relevant to the request.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { answerRelevance } from 'jev-recipes/answer-relevance';

const result = await answerRelevance({
  request: 'How do I reset my password?',
  draft: 'You can download invoices from the Billing page.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo answer-relevance`.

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
  "verdict": "off_topic",
  "confidence": 0.96,
  "probabilities": {
    "relevant": 0,
    "partly_relevant": 0,
    "off_topic": 1,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`answer-coverage`](../answer-coverage/README.md): Use answer-coverage to check separate question parts individually.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `request`       | Yes      | string                       |
| `draft`         | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict           | Meaning                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| `relevant`        | The draft directly addresses the requested subject and task.                                           |
| `partly_relevant` | The draft mixes relevant content with a substantial unrelated tangent or addresses a neighboring task. |
| `off_topic`       | The draft does not address the requested subject or task.                                              |
| `unclear`         | The request or draft is too ambiguous to assess alignment.                                             |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      75% |            85% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |      75% |           100% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |      81% |            92% |         19% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **75% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `25dbf1ee5b838fcdd654884fba86310bd263593540a170974f79982d50136a80`.

Scoring revision: 2.

12/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 85%.

Latency: p50 68.29 ms, p95 81.29 ms. Usage: 7374 input tokens and 880 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 51% to 90%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 86%                       |
| 0.6             | 13%                | 86%                       |
| 0.7             | 19%                | 85%                       |
| 0.8             | 19%                | 85%                       |
| 0.9             | 38%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.85.

See the [full report, including misses](../../evals/results/answer-relevance.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Relevance does not establish correctness or complete coverage. Use answer-coverage and verify for those decisions.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo answer-relevance` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe answer-relevance` shows the input and result schemas.
