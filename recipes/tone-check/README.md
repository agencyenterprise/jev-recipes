# Check writing criteria

<!-- BEGIN GENERATED: usage -->

Check a draft against each supplied writing criterion.

Use when: You want to check a draft against a supplied set of writing criteria.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { toneCheck } from 'jev-recipes/tone-check';

const result = await toneCheck({
  draft: 'You caused this problem. Read the manual.',
  criteria: [{ id: 'blame', text: 'Avoid blaming the customer.' }],
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo tone-check`.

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
  "allPassed": false,
  "checks": [
    {
      "id": "blame",
      "status": "ready",
      "verdict": "fail",
      "confidence": 0.96,
      "probabilities": {
        "pass": 0,
        "fail": 1,
        "unclear": 0
      }
    }
  ]
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`draft-compare`](../draft-compare/README.md): Use draft-compare to choose between two drafts under a rubric.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                                              |
| --------------- | -------- | -------------------------------------------------- |
| `draft`         | Yes      | string                                             |
| `criteria`      | Yes      | { id, text }[]; at least 1 items; at most 50 items |
| `minConfidence` | No       | number; minimum 0; maximum 1                       |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

`checks` contains the original ID, verdict, status, confidence, and probabilities for each item. `allPassed` is true only when every check is ready and has verdict `pass`. Any uncertain check makes overall status `review`.

| Verdict   | Meaning                                              |
| --------- | ---------------------------------------------------- |
| `pass`    | The wording satisfies this criterion.                |
| `fail`    | The wording violates this criterion.                 |
| `unclear` | The criterion or wording is too ambiguous to assess. |

`unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         25% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall.

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `894d27ce8dcaf1e527aea6dbd2f048a626cb63d71abedc367670ebf7fbf92197`.

Scoring revision: 2.

15/16 cases correct; 12 ready, 4 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 66.57 ms, p95 152.73 ms. Usage: 9193 input tokens and 1267 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

A case counts as correct only when every item in it is right. Across the 32 individual items, **97%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 25%                | 100%                      |
| 0.6             | 25%                | 100%                      |
| 0.7             | 25%                | 100%                      |
| 0.8             | 25%                | 100%                      |
| 0.9             | 25%                | 100%                      |
| 0.95            | 25%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/tone-check.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared item-check helper. This folder owns its question, verdict criteria, and aggregate decision. A live invocation makes one logical Jev request; SDK retries can add transport attempts. All item questions are sent in that request.

## Limits

Checks supplied writing criteria. It does not rewrite text, determine factual accuracy, or check exact character counts.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo tone-check` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe tone-check` shows the input and result schemas.
