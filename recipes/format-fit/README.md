# Check requested format compliance

<!-- BEGIN GENERATED: usage -->

Does response follow the structure or format request explicitly asks for, such as a list, table, JSON, item count, sections, or language?

Use when: You need a yes/no check that a generated response honored the format the prompt or user explicitly asked for.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { formatFit } from 'jev-recipes/format-fit';

const result = await formatFit({
  request: 'Give me three benefits of unit testing as a numbered list, one sentence each.',
  response:
    '1. Unit tests catch regressions close to the change that caused them.\n2. They document how each function is expected to behave.\n3. They make refactoring safer because failures point to a specific unit.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo format-fit`.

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
  "probability": 0.95,
  "confidence": 0.95,
  "verdict": "follows"
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`instruction-fit`](../instruction-fit/README.md): Use instruction-fit to check the response against all instructions, not only format.
- [`tone-check`](../tone-check/README.md): Use tone-check when the requirement is about voice or register rather than structure.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `request`       | Yes      | string                       |
| `response`      | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is `follows` when Jev's yes probability is at least 0.5 and `deviates` otherwise. `probability` is that yes probability. `confidence` is the probability of the chosen side, so a 0.1 yes probability yields `deviates` with 0.9 confidence.

A result is `ready` when `confidence` meets `minConfidence`. Otherwise it is `review`. A sensible default for review is to regenerate or route the response to a person rather than send it.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |          6% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |          6% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |          6% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `3caab8779c697125903887f411993b6c5cbf432d75e158f64ce7714517abb4c9`.

Scoring revision: 2.

15/16 cases correct; 15 ready, 1 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 68.01 ms, p95 195.27 ms. Usage: 7011 input tokens and 320 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 94%                       |
| 0.6             | 6%                 | 100%                      |
| 0.7             | 6%                 | 100%                      |
| 0.8             | 6%                 | 100%                      |
| 0.9             | 19%                | 100%                      |
| 0.95            | 38%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.55.

See the [full report, including misses](../../evals/results/format-fit.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared gate helper, a single yes/no question. This folder owns the question wording, the outcome descriptions, and the review policy. A live invocation makes one logical Jev request.

## Limits

The recipe checks the format instructions stated in `request`: list or table shape, machine formats, item counts, named sections, and the language of the answer. It does not judge whether the content is correct, and a request with no format instruction grades `follows`. The judgment is semantic, so strict machine formats such as JSON, CSV, or a schema should also be validated in code; use this recipe for the parts a parser cannot see, such as "three items" or "answer in Spanish".

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo format-fit` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe format-fit` to inspect the input and result schemas.
