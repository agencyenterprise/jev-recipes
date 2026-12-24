# Check a cached answer

<!-- BEGIN GENERATED: usage -->

Does cachedAnswer address question with the same relevant meaning and conditions as originalQuestion?

Use when: You want to know whether a saved answer applies to a new question.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { cacheMatch } from 'jev-recipes/cache-match';

const result = await cacheMatch({
  question: 'Where can I get my invoices?',
  originalQuestion: 'How do I download invoices?',
  cachedAnswer: 'Open Billing and select Download invoice.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo cache-match`.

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
  "verdict": "reusable",
  "confidence": 0.96,
  "probabilities": {
    "reusable": 1,
    "unsuitable": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`query-equivalence`](../query-equivalence/README.md): Use query-equivalence to compare questions without assessing a saved answer.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field              | Required | Shape                        |
| ------------------ | -------- | ---------------------------- |
| `question`         | Yes      | string                       |
| `originalQuestion` | Yes      | string                       |
| `cachedAnswer`     | Yes      | string                       |
| `context`          | No       | string                       |
| `minConfidence`    | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict      | Meaning                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| `reusable`   | The cached answer addresses the new question without a material mismatch in meaning or stated conditions. |
| `unsuitable` | The cached answer leaves a material part unanswered or applies to a different stated condition.           |
| `unclear`    | Missing or ambiguous conditions prevent establishing a match.                                             |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      75% |            83% |         25% |
| `jev-1.14.0` | 2026-12-24 |    16 |      75% |            91% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |      81% |            91% |         31% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **75% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `3a6bf3aaac81d1d9d7afd979ead21db894a6dcce0e01145bbcff7632e6771c8e`.

Scoring revision: 2.

12/16 cases correct; 12 ready, 4 review, 0 failed. Accuracy among ready cases: 83%.

Latency: p50 65.54 ms, p95 70.85 ms. Usage: 7883 input tokens and 720 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 51% to 90%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 19%                | 85%                       |
| 0.6             | 19%                | 85%                       |
| 0.7             | 19%                | 85%                       |
| 0.8             | 25%                | 83%                       |
| 0.9             | 31%                | 82%                       |
| 0.95            | 50%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.95.

See the [full report, including misses](../../evals/results/cache-match.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Enforce tenant, permissions, version, and freshness checks in code before calling. A semantic match does not verify the cached answer.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo cache-match` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe cache-match` shows the input and result schemas.
