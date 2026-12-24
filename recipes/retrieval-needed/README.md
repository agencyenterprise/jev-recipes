# Check whether retrieval is needed

<!-- BEGIN GENERATED: usage -->

Does request require facts beyond context?

Use when: You need to decide whether answering requires facts beyond the current context.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { retrievalNeeded } from 'jev-recipes/retrieval-needed';

const result = await retrievalNeeded({
  request: 'Summarize this policy in one sentence.',
  context: 'Customers may cancel their subscription from Account settings.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo retrieval-needed`.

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
  "verdict": "unnecessary",
  "confidence": 0.96,
  "probabilities": {
    "needed": 0,
    "unnecessary": 1,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`freshness-needed`](../freshness-needed/README.md): Use freshness-needed to check whether those facts must be current.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `request`       | Yes      | string                       |
| `context`       | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict       | Meaning                                                                       |
| ------------- | ----------------------------------------------------------------------------- |
| `needed`      | Answering the request requires information missing from the supplied context. |
| `unnecessary` | The requested work can be completed using only the supplied context.          |
| `unclear`     | The request is too ambiguous to establish its information needs.              |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |           100% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `55184a9d5d80a95c06613e6758af60e6c3e391e78b136563bf2b36d25fabb682`.

Scoring revision: 2.

14/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 72.52 ms, p95 98.44 ms. Usage: 7124 input tokens and 670 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 25%                | 100%                      |
| 0.6             | 25%                | 100%                      |
| 0.7             | 25%                | 100%                      |
| 0.8             | 31%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/retrieval-needed.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Assesses information needs without searching. A no-retrieval decision does not establish source truth.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo retrieval-needed` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe retrieval-needed` shows the input and result schemas.
