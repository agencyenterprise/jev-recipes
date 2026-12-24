# Compare two listings for a request

<!-- BEGIN GENERATED: usage -->

Which of firstListing and secondListing better satisfies request?

Use when: You need a head-to-head preference between two product listings for a shopper request, for tie-breaking, recommendation evaluation, or ranker calibration.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { listingCompare } from 'jev-recipes/listing-compare';

const result = await listingCompare({
  request:
    'Wireless over-ear headphones with active noise cancelling and at least 30 hours of battery. Must fold flat for travel.',
  firstListing:
    'AeroSound X3 over-ear wireless headphones. Hybrid active noise cancelling, 40-hour battery, foldable design with travel case. Bluetooth 5.3.',
  secondListing:
    'PulseBeat Studio wired over-ear headphones. Passive noise isolation, detachable 3 m cable, rigid headband. Studio-grade 50 mm drivers.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo listing-compare`.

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
  "confidence": 0.93,
  "probabilities": {
    "first": 0.93,
    "second": 0.01,
    "tie": 0.01,
    "neither": 0.03,
    "unclear": 0.02
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`passage-compare`](../passage-compare/README.md): Use passage-compare for the same pairwise judgment over text passages and a question.
- [`rerank`](../rerank/README.md): Use rerank to score many listings independently against one request.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `request`       | Yes      | string                       |
| `firstListing`  | Yes      | string                       |
| `secondListing` | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is `first`, `second`, `tie`, `neither`, or `unclear`. `first` and `second` name the listing that better satisfies the request. `tie` means both fit about equally. `neither` means no listing describes a product that satisfies the request, which is a confident answer rather than a failure.

A result is `ready` when `confidence` meets `minConfidence` and the verdict is not `unclear`. `probabilities` covers all five outcomes.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |            92% |         19% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `1c0cab57ffdf504fccbd796300ffae44cea1846196a06b9c372d6d07f6065ba7`.

Scoring revision: 2.

14/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 62.18 ms, p95 84.02 ms. Usage: 8426 input tokens and 867 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 6%                 | 87%                       |
| 0.6             | 19%                | 92%                       |
| 0.7             | 25%                | 100%                      |
| 0.8             | 38%                | 100%                      |
| 0.9             | 50%                | 100%                      |
| 0.95            | 56%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.7.

See the [full report, including misses](../../evals/results/listing-compare.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared comparison helper, which fixes the five outcomes and tells Jev that presentation order is irrelevant. This folder owns the question wording and the four outcome descriptions. A live invocation makes one logical Jev request.

## Limits

The recipe compares exactly two listings. For many candidates, use [`rerank`](../rerank/README.md) or run pairwise comparisons in application code. It judges how well each described product fits the request, weighing must-have attributes before preferences, and does not consider price, stock, or seller reputation unless the request mentions them. It cannot verify that a listing's claims are true. When building evaluation data, run each pair in both orders and keep only agreeing results.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo listing-compare` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe listing-compare` to inspect the input and result schemas.
