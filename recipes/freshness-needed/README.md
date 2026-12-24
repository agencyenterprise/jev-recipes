# Check information freshness needs

<!-- BEGIN GENERATED: usage -->

Does question require a current or time-specific state that can change, or stable conceptual knowledge?

Use when: You need to know whether a question depends on current or changing information.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { freshnessNeeded } from 'jev-recipes/freshness-needed';

const result = await freshnessNeeded({
  question: 'Is the API experiencing an outage right now?',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo freshness-needed`.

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
  "verdict": "current",
  "confidence": 0.96,
  "probabilities": {
    "current": 1,
    "stable": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`fact-stability`](../fact-stability/README.md): Use fact-stability to assess a particular fact rather than a question.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `question`      | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict   | Meaning                                                                       |
| --------- | ----------------------------------------------------------------------------- |
| `current` | The answer depends on current or explicitly time-specific facts.              |
| `stable`  | The question asks for general concepts that do not depend on a current state. |
| `unclear` | The intended time sensitivity cannot be determined.                           |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |            93% |         13% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |            93% |         13% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |            93% |         13% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `84b42c609ec94f4ff509ff8d10e39c916a9bf3f7649150f4c40b7a38547f6198`.

Scoring revision: 2.

14/16 cases correct; 14 ready, 2 review, 0 failed. Accuracy among ready cases: 93%.

Latency: p50 67.4 ms, p95 100.57 ms. Usage: 6671 input tokens and 625 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 13%                | 93%                       |
| 0.6             | 13%                | 93%                       |
| 0.7             | 13%                | 93%                       |
| 0.8             | 13%                | 93%                       |
| 0.9             | 13%                | 93%                       |
| 0.95            | 13%                | 93%                       |

No threshold reaches 95% accuracy on ready results in this dataset.

See the [full report, including misses](../../evals/results/freshness-needed.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Does not check timestamps, determine whether a source is up to date, or retrieve current information.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo freshness-needed` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe freshness-needed` shows the input and result schemas.
