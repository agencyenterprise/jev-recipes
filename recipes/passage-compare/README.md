# Compare two passages for a question

<!-- BEGIN GENERATED: usage -->

Which of firstPassage and secondPassage better helps answer question?

Use when: You need a head-to-head preference between two retrieved passages, for tie-breaking, evaluation data, or reranker calibration.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { passageCompare } from 'jev-recipes/passage-compare';

const result = await passageCompare({
  question: 'How long do refunds take to appear on a card?',
  firstPassage:
    'Refunds are issued to the original payment method and typically appear within 5 to 10 business days, depending on the card issuer.',
  secondPassage:
    'You can request a refund from the Orders page by selecting the item and choosing Return.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo passage-compare`.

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
  "verdict": "first",
  "confidence": 0.9,
  "probabilities": {
    "first": 0.9,
    "second": 0.03,
    "tie": 0.03,
    "neither": 0.02,
    "unclear": 0.02
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`rerank`](../rerank/README.md): Use rerank to score many passages independently against one query.
- [`context-role`](../context-role/README.md): Use context-role to label what one passage contributes to a question.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `question`      | Yes      | string                       |
| `firstPassage`  | Yes      | string                       |
| `secondPassage` | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is `first`, `second`, `tie`, `neither`, or `unclear`. `first` and `second` name the passage that helps more. `tie` means both help about equally. `neither` means no passage contains useful information, which is a confident answer rather than a failure.

A result is `ready` when `confidence` meets `minConfidence` and the verdict is not `unclear`. `probabilities` covers all five outcomes.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         13% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         13% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |            93% |          6% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 83%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `4aa9d5549955599dab4551ae695dd697d33feb433554e57644e4d24739392e98`.

Scoring revision: 2.

15/16 cases correct; 14 ready, 2 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 67.1 ms, p95 178.77 ms. Usage: 8131 input tokens and 868 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 6%                 | 93%                       |
| 0.6             | 6%                 | 93%                       |
| 0.7             | 6%                 | 93%                       |
| 0.8             | 13%                | 100%                      |
| 0.9             | 13%                | 100%                      |
| 0.95            | 25%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.8.

See the [full report, including misses](../../evals/results/passage-compare.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared comparison helper, which fixes the five outcomes and tells Jev that presentation order is irrelevant. This folder owns the question wording and the four outcome descriptions. A live invocation makes one logical Jev request.

## Limits

The recipe compares exactly two passages. For many candidates, use [`rerank`](../rerank/README.md) or run pairwise comparisons in application code. It judges how much each passage helps with the question, not whether the passage is true. When building evaluation data, run each pair in both orders and keep only agreeing results.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo passage-compare` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe passage-compare` to inspect the input and result schemas.
