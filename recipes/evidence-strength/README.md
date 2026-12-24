# Grade evidence strength

<!-- BEGIN GENERATED: usage -->

How strongly does evidence support the entire claim, on a five-level rubric?

Use when: You need a graded strength for weighting or ranking evidence, not just a supported or unsupported label.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { evidenceStrength } from 'jev-recipes/evidence-strength';

const result = await evidenceStrength({
  claim: 'Guests can export reports as CSV.',
  evidence:
    'Guest accounts may export any report they can view. Export formats include CSV and PDF.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo evidence-strength`.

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
  "score": 3.83,
  "level": 4,
  "confidence": 0.86,
  "probabilities": {
    "0": 0.01,
    "1": 0.01,
    "2": 0.03,
    "3": 0.09,
    "4": 0.86
  },
  "strength": "conclusive"
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`verify`](../verify/README.md): Use verify for a categorical supported, contradicted, or unsupported verdict per claim.
- [`answerability`](../answerability/README.md): Use answerability to decide whether evidence can answer a whole question.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `claim`         | Yes      | string                       |
| `evidence`      | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`strength` is one of `none`, `weak`, `moderate`, `strong`, or `conclusive`, taken from the most likely rubric level. `level` is that level's index from 0 to 4. `score` is Jev's expected value across the rubric and can fall between levels; use it for ranking or weighting where a single label loses information.

A result is `ready` when `confidence` meets `minConfidence`. Otherwise it is `review` and still carries the graded values for inspection. `probabilities` is keyed by level index.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |     100% |           100% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         19% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         19% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **100% accurate** overall.

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `d7c25d6cc11335a14359a14d77dfda59e5d75c8fbc8769567cf62d2d1d02333c`.

Scoring revision: 2.

16/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 74.34 ms, p95 140.32 ms. Usage: 7489 input tokens and 272 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 81% to 100%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 100%                      |
| 0.6             | 6%                 | 100%                      |
| 0.7             | 13%                | 100%                      |
| 0.8             | 19%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 56%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/evidence-strength.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared score helper. This folder owns the strength question, the rubric wording, and the review policy. A live invocation makes one logical Jev request.

## Limits

The rubric grades support for the whole claim. Evidence that contradicts the claim scores at the lowest level alongside irrelevant evidence; use [`verify`](../verify/README.md) when contradiction must be distinguished. The recipe does not check whether the evidence itself is accurate or current.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo evidence-strength` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe evidence-strength` to inspect the input and result schemas.
