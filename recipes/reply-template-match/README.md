# Select a reply template

<!-- BEGIN GENERATED: usage -->

Which supplied approved template applies to request and context?

Use when: You want to select a supplied approved reply template for a request.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { replyTemplateMatch } from 'jev-recipes/reply-template-match';

const result = await replyTemplateMatch({
  request: 'How do I reset my password?',
  templates: [
    {
      id: 'reset',
      text: 'For password reset requests: Select Forgot password on the sign-in page.',
    },
    {
      id: 'invoice',
      text: 'For invoice requests: Open Billing and select Download invoice.',
    },
  ],
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo reply-template-match`.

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
  "verdict": "matched",
  "selection": "reset",
  "suggestedSelection": "reset",
  "confidence": 0.96,
  "probabilities": {
    "candidates": {
      "reset": 1,
      "invoice": 0
    },
    "none": 0,
    "ambiguous": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`route`](../route/README.md): Use route to select a handler rather than a response template.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                                              |
| --------------- | -------- | -------------------------------------------------- |
| `request`       | Yes      | string                                             |
| `templates`     | Yes      | { id, text }[]; at least 1 items; at most 50 items |
| `context`       | No       | string                                             |
| `minConfidence` | No       | number; minimum 0; maximum 1                       |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

`verdict` is `matched`, `none`, or `ambiguous`. A confident match returns the original item ID in `selection`. A low-confidence match keeps that ID only in `suggestedSelection`. `none` returns a null selection and can be `ready`; `ambiguous` always requires review. Probabilities are grouped under `candidates` by your original IDs, plus `none` and `ambiguous`.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         13% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |          6% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (contested cases 100%, adversarial cases 67%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `497c9a29efbc72e0db99b820a5e3daa94667fb65170a7cb1631a6a82dda80e31`.

Scoring revision: 2.

15/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 67.28 ms, p95 83.46 ms. Usage: 8131 input tokens and 838 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

A case counts as correct only when every item in it is right. Across the 32 individual items, **94%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 100%                      |
| 0.6             | 13%                | 100%                      |
| 0.7             | 13%                | 100%                      |
| 0.8             | 19%                | 100%                      |
| 0.9             | 19%                | 100%                      |
| 0.95            | 38%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/reply-template-match.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared candidate-selection helper. This folder owns its selection question and input schema. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Selects a supplied template. It does not fill placeholders, approve its content, personalize it, or send a response.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo reply-template-match` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe reply-template-match` shows the input and result schemas.
