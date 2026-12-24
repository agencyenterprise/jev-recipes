# Check answer coverage

<!-- BEGIN GENERATED: usage -->

Check whether a draft answers each supplied question.

Use when: You have a draft and need to check whether it answers each supplied question.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { answerCoverage } from 'jev-recipes/answer-coverage';

const result = await answerCoverage({
  draft: 'Select Forgot password on the sign-in page.',
  questions: [
    { id: 'reset', text: 'How do I reset my password?' },
    { id: 'expiry', text: 'When does the link expire?' },
  ],
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo answer-coverage`.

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
  "allAnswered": false,
  "checks": [
    {
      "id": "reset",
      "status": "ready",
      "verdict": "answered",
      "confidence": 0.96,
      "probabilities": {
        "answered": 1,
        "partial": 0,
        "missing": 0,
        "unclear": 0
      }
    },
    {
      "id": "expiry",
      "status": "ready",
      "verdict": "missing",
      "confidence": 0.96,
      "probabilities": {
        "answered": 0,
        "partial": 0,
        "missing": 1,
        "unclear": 0
      }
    }
  ]
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`answer-relevance`](../answer-relevance/README.md): Use answer-relevance to assess how directly the draft addresses the overall request.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                                              |
| --------------- | -------- | -------------------------------------------------- |
| `draft`         | Yes      | string                                             |
| `questions`     | Yes      | { id, text }[]; at least 1 items; at most 50 items |
| `minConfidence` | No       | number; minimum 0; maximum 1                       |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

`checks` contains the original ID, verdict, status, confidence, and probabilities for each item. `allAnswered` is true only when every check is ready and has verdict `answered`. Any uncertain check makes overall status `review`.

| Verdict    | Meaning                                                  |
| ---------- | -------------------------------------------------------- |
| `answered` | Every material part of this question is answered.        |
| `partial`  | Some material parts are answered but others are missing. |
| `missing`  | No substantive answer to this question appears.          |
| `unclear`  | The wording prevents a reliable coverage decision.       |

`unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      75% |           100% |         44% |
| `jev-1.14.0` | 2026-12-24 |    16 |      75% |            91% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |      75% |            85% |         19% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **75% accurate** overall (adversarial cases 80%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `1de8aeed0604de5a2ef7022ed056d07ded8f5be88792d00580083bdbc12b1b0e`.

Scoring revision: 2.

12/16 cases correct; 9 ready, 7 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 70.48 ms, p95 89.35 ms. Usage: 10376 input tokens and 1488 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 51% to 90%.

A case counts as correct only when every item in it is right. Across the 32 individual items, **81%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 19%                | 92%                       |
| 0.6             | 25%                | 100%                      |
| 0.7             | 31%                | 100%                      |
| 0.8             | 44%                | 100%                      |
| 0.9             | 56%                | 100%                      |
| 0.95            | 63%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.55.

See the [full report, including misses](../../evals/results/answer-coverage.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared item-check helper. This folder owns its question, verdict criteria, and aggregate decision. A live invocation makes one logical Jev request; SDK retries can add transport attempts. All item questions are sent in that request.

## Limits

Checks supplied question IDs only. It does not extract questions or verify the draft against sources.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo answer-coverage` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe answer-coverage` shows the input and result schemas.
