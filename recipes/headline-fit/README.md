# Check headline fit

<!-- BEGIN GENERATED: usage -->

Does headline accurately represent what body says, without promising more than the body delivers?

Use when: You publish or review articles and want to catch headlines that overstate, contradict, or misdirect from the body before they go live.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { headlineFit } from 'jev-recipes/headline-fit';

const result = await headlineFit({
  headline: 'New Study Proves Coffee Cures Depression',
  body: 'A small observational study of 212 adults published this week found that participants who drank two or more cups of coffee a day reported fewer depressive symptoms over a six-month period. The authors caution that the design cannot establish causation and that unmeasured lifestyle factors may explain the association. They call for randomized trials before drawing clinical conclusions.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo headline-fit`.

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
  "probability": 0.08,
  "confidence": 0.92,
  "verdict": "misleading"
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`summary-coverage`](../summary-coverage/README.md): Use summary-coverage to judge whether a longer summary captures the main points of a source.
- [`attribution-match`](../attribution-match/README.md): Use attribution-match to check whether a quoted claim is attributed to the source that actually made it.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `headline`      | Yes      | string                       |
| `body`          | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is `accurate` when Jev's yes probability is at least 0.5 and `misleading` otherwise. `probability` is that yes probability. `confidence` is the probability of the chosen side, so a 0.1 yes probability yields `misleading` with 0.9 confidence.

A result is `ready` when `confidence` meets `minConfidence`. Otherwise it is `review`. Treat a review result as unknown and fall back to your safe default.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         25% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |          0% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `6f0222ac594e689b873fb965ac6c80730f09db311436fcb1cfcd2685bd934fa4`.

Scoring revision: 2.

14/16 cases correct; 12 ready, 4 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 61.27 ms, p95 106.98 ms. Usage: 8045 input tokens and 320 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 88%                       |
| 0.6             | 13%                | 100%                      |
| 0.7             | 19%                | 100%                      |
| 0.8             | 25%                | 100%                      |
| 0.9             | 50%                | 100%                      |
| 0.95            | 69%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.6.

See the [full report, including misses](../../evals/results/headline-fit.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared gate helper, a single yes/no question. This folder owns the question wording, the outcome descriptions, and the review policy. A live invocation makes one logical Jev request.

## Limits

The verdict compares the headline to the supplied body and nothing else, so an accurate headline over a false body still reads as accurate. It does not grade style, length, search performance, or emotional appeal; use a separate check for those. Publishing rules such as character limits, banned words, and required disclaimers belong in application code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo headline-fit` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe headline-fit` to inspect the input and result schemas.
