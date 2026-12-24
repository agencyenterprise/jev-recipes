# Check an answer after a source change

<!-- BEGIN GENERATED: usage -->

Does updatedEvidence still support the entire claim that was based on previousEvidence?

Use when: You need to check whether updated evidence still supports a previously supported claim.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { answerInvalidation } from 'jev-recipes/answer-invalidation';

const result = await answerInvalidation({
  claim: 'Guests can export reports.',
  previousEvidence: 'Guests can export reports.',
  updatedEvidence: 'Exporting reports is restricted to workspace owners. Guests cannot export.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo answer-invalidation`.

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
  "verdict": "invalidated",
  "confidence": 0.96,
  "probabilities": {
    "still_supported": 0,
    "invalidated": 1,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`cache-match`](../cache-match/README.md): Use cache-match to check reuse for a new question when evidence has not changed.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field              | Required | Shape                        |
| ------------------ | -------- | ---------------------------- |
| `claim`            | Yes      | string                       |
| `previousEvidence` | Yes      | string                       |
| `updatedEvidence`  | Yes      | string                       |
| `minConfidence`    | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict           | Meaning                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| `still_supported` | The updated evidence supports the entire claim.                                                                 |
| `invalidated`     | The previous evidence supported the claim, but the updated evidence contradicts it or removes required support. |
| `unclear`         | Previous support or the effect of the new evidence cannot be established.                                       |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      75% |            77% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |      75% |            83% |         25% |
| `jev-1.16.0` | 2026-12-24 |    16 |      81% |            92% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **75% accurate** overall (adversarial cases 71%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `f20d2355237c16a3ee989fe9267896e595bbaf22a1faf927deb7d3818258c3c4`.

Scoring revision: 2.

12/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 77%.

Latency: p50 63.31 ms, p95 72.4 ms. Usage: 7701 input tokens and 726 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 51% to 90%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 75%                       |
| 0.6             | 13%                | 79%                       |
| 0.7             | 13%                | 79%                       |
| 0.8             | 19%                | 77%                       |
| 0.9             | 44%                | 78%                       |
| 0.95            | 50%                | 75%                       |

No threshold reaches 95% accuracy on ready results in this dataset.

See the [full report, including misses](../../evals/results/answer-invalidation.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Assesses one supplied claim and source revision. It does not monitor changes, compare release dates, or invalidate a cache automatically.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo answer-invalidation` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe answer-invalidation` shows the input and result schemas.
