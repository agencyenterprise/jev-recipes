# Check new evidence

<!-- BEGIN GENERATED: usage -->

Does passage add material information relevant to question beyond existingEvidence?

Use when: You need to decide whether a new passage adds useful information to existing evidence.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { evidenceNovelty } from 'jev-recipes/evidence-novelty';

const result = await evidenceNovelty({
  question: 'How do I reset my password and when does the link expire?',
  passage: 'Reset links expire after 30 minutes.',
  existingEvidence: [{ id: 'steps', text: 'Select Forgot password to receive a reset link.' }],
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo evidence-novelty`.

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
  "verdict": "adds_information",
  "confidence": 0.96,
  "probabilities": {
    "adds_information": 1,
    "repeats_information": 0,
    "irrelevant": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`passage-duplicate`](../passage-duplicate/README.md): Use passage-duplicate to compare overlap between two passages.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field              | Required | Shape                                              |
| ------------------ | -------- | -------------------------------------------------- |
| `passage`          | Yes      | string                                             |
| `existingEvidence` | Yes      | { id, text }[]; at least 1 items; at most 50 items |
| `question`         | Yes      | string                                             |
| `minConfidence`    | No       | number; minimum 0; maximum 1                       |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict               | Meaning                                                                           |
| --------------------- | --------------------------------------------------------------------------------- |
| `adds_information`    | The passage adds a material relevant fact or distinction not already represented. |
| `repeats_information` | It only repeats information already represented.                                  |
| `irrelevant`          | It contributes no information relevant to the question.                           |
| `unclear`             | Its contribution cannot be determined from the supplied material.                 |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         44% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         44% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |           100% |         31% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `9c7a1c4e44815d64f872176435d435ef0ee6b81d4296b3ecda1378bb7058fc55`.

Scoring revision: 2.

14/16 cases correct; 9 ready, 7 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 68.17 ms, p95 140.77 ms. Usage: 8063 input tokens and 860 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 25%                | 92%                       |
| 0.6             | 38%                | 100%                      |
| 0.7             | 38%                | 100%                      |
| 0.8             | 44%                | 100%                      |
| 0.9             | 44%                | 100%                      |
| 0.95            | 56%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.55.

See the [full report, including misses](../../evals/results/evidence-novelty.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Assesses novelty within the supplied set. It does not establish correctness or decide when retrieval must stop.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo evidence-novelty` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe evidence-novelty` shows the input and result schemas.
