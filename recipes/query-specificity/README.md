# Check question specificity

<!-- BEGIN GENERATED: usage -->

Does question, interpreted with context, identify a focused information need?

Use when: You need to know whether a question identifies a focused information need.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { querySpecificity } from 'jev-recipes/query-specificity';

const result = await querySpecificity({ question: 'Tell me everything about software.' });
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo query-specificity`.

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
  "verdict": "too_broad",
  "confidence": 0.96,
  "probabilities": {
    "specific": 0,
    "too_broad": 1,
    "ambiguous": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`clarify`](../clarify/README.md): Use clarify to check named requirements for missing or ambiguous information.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `question`      | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict     | Meaning                                                                                 |
| ----------- | --------------------------------------------------------------------------------------- |
| `specific`  | The subject and requested information are sufficiently clear and focused.               |
| `too_broad` | The intended subject is clear but the request spans an open-ended range of information. |
| `ambiguous` | The subject, reference, or intended information has multiple unresolved meanings.       |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `ambiguous` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         63% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         75% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         44% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall.

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `f9ee9539fbd55c3c2b0c49e828e028f7f3d99406adcdf0d808d4fc3efdcb5694`.

Scoring revision: 2.

15/16 cases correct; 6 ready, 10 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 69.64 ms, p95 92.84 ms. Usage: 6884 input tokens and 710 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 100%                      |
| 0.6             | 50%                | 100%                      |
| 0.7             | 50%                | 100%                      |
| 0.8             | 63%                | 100%                      |
| 0.9             | 69%                | 100%                      |
| 0.95            | 75%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/query-specificity.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Assesses focus only. Use clarify when the application has explicit required fields to check.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo query-specificity` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe query-specificity` shows the input and result schemas.
