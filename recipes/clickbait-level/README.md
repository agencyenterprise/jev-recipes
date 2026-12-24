# Grade clickbait level

<!-- BEGIN GENERATED: usage -->

How much does headline rely on curiosity gaps, exaggeration, or emotional bait instead of stating what the content is?

Use when: You want to rank, flag, or reject headlines that manipulate readers into clicking rather than telling them what they will get.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { clickbaitLevel } from 'jev-recipes/clickbait-level';

const result = await clickbaitLevel({
  headline: 'This One Kitchen Habit Is Secretly Destroying Your Health - Doctors Are Stunned',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo clickbait-level`.

<details>
<summary>Illustrative result from the offline fixture</summary>

```json
{
  "model": "demo-fixture",
  "usage": {
    "input_tokens": 0,
    "output_tokens": 0
  },
  "status": "review",
  "score": 2.92,
  "level": 3,
  "confidence": 0.62,
  "probabilities": {
    "0": 0.01,
    "1": 0.04,
    "2": 0.15,
    "3": 0.62,
    "4": 0.18
  },
  "bait": "heavy"
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`outcome-framing`](../outcome-framing/README.md): Use outcome-framing to judge whether a message frames a result as a gain or a loss.
- [`question-leading`](../question-leading/README.md): Use question-leading to detect questions that push the reader toward a particular answer.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `headline`      | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`bait` is one of `none`, `mild`, `moderate`, `heavy`, `extreme`, taken from the most likely rubric level. `level` is that level's index from 0 to 4. `score` is Jev's expected value across the rubric and can fall between levels; use it for ranking or thresholds where a single label loses information.

A result is `ready` when `confidence` meets `minConfidence`. Otherwise it is `review` and still carries the graded values for inspection. `probabilities` is keyed by level index.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      63% |            82% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      75% |            82% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |      81% |            90% |         38% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **63% accurate** overall.

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `a0b7135a252b2808454f3d5402632b52bb9985af42e5fb196065c1d74216064d`.

Scoring revision: 2.

10/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 82%.

Latency: p50 70.7 ms, p95 80.32 ms. Usage: 9125 input tokens and 272 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 39% to 82%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 63%                       |
| 0.6             | 13%                | 71%                       |
| 0.7             | 13%                | 71%                       |
| 0.8             | 31%                | 82%                       |
| 0.9             | 31%                | 82%                       |
| 0.95            | 50%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.95.

See the [full report, including misses](../../evals/results/clickbait-level.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared score helper. This folder owns the question, the rubric wording, and the review policy. A live invocation makes one logical Jev request.

## Limits

The grade reflects how the headline is worded, not whether the article behind it delivers or whether the claim is true. It does not predict click-through, engagement, or reader trust. Deciding what level to block, rewrite, or flag for an editor belongs in application code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo clickbait-level` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe clickbait-level` to inspect the input and result schemas.
