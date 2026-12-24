# Check whether now is a moment to change key

<!-- BEGIN GENERATED: usage -->

Is now a musically suitable moment to modulate away from key, judged on the phrase position, cadence, and stability described in recentMaterial?

Use when: A generation loop wants to introduce a key change and needs to know whether the current point is a natural seam, such as the end of a phrase or a settled cadence, or whether a change now would cut a line off mid-thought.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { modulationMoment } from 'jev-recipes/modulation-moment';

const result = await modulationMoment({
  recentMaterial:
    'Bar 3 of a four-bar phrase. The melody is climbing F4 G4 A4 toward the phrase peak on an upbeat, the harmony has just moved from ii to V, and there has been no cadence or rest since the phrase began.',
  key: 'C major',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo modulation-moment`.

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
  "probability": 0.06,
  "confidence": 0.94,
  "verdict": "unsuitable"
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`topic-shift`](../topic-shift/README.md): Use topic-shift to detect whether a conversation message moves to a new topic, not whether a passage is ready to move to a new key.
- [`step-complete`](../step-complete/README.md): Use step-complete when supplied evidence must establish a stated completion condition, rather than judging a musical seam from the passage itself.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field            | Required | Shape                        |
| ---------------- | -------- | ---------------------------- |
| `recentMaterial` | Yes      | string                       |
| `key`            | Yes      | string                       |
| `minConfidence`  | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is `suitable` when Jev's yes probability is at least 0.5 and `unsuitable` otherwise. `probability` is that yes probability. `confidence` is the probability of the chosen side, so a 0.1 yes probability yields `unsuitable` with 0.9 confidence.

A result is `ready` when `confidence` meets `minConfidence`. Otherwise it is `review`. Treat a review result as unknown and fall back to your safe default.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |            93% |          6% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |            94% |          0% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |          6% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `76ab44c700fe1dd351e749c22fc53ae06313fb7f5d408bacf7b2bf9b72635e2a`.

Scoring revision: 2.

15/16 cases correct; 15 ready, 1 review, 0 failed. Accuracy among ready cases: 93%.

Latency: p50 64.29 ms, p95 86.37 ms. Usage: 8818 input tokens and 320 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 94%                       |
| 0.6             | 0%                 | 94%                       |
| 0.7             | 0%                 | 94%                       |
| 0.8             | 6%                 | 93%                       |
| 0.9             | 19%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.85.

See the [full report, including misses](../../evals/results/modulation-moment.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared gate helper, a single yes/no question. This folder owns the question wording, the outcome descriptions, and the review policy. A live invocation makes one logical Jev request.

## Limits

The verdict is a judgment of phrase position and stability from the description supplied, not a theory analysis: which key the notes actually imply, which chord could pivot to the new key, and whether the bar is complete are exact questions for application code, which should state them in `recentMaterial` when they matter. A `suitable` moment is a seam where a key change would not cut a line off, not a recommendation to modulate; whether to change key, to which key, and by what route are decided elsewhere. Styles differ in how abruptly they move, so a moment `unsuitable` for a chorale can be fine for a film cue or a pop pre-chorus; describe the style in the text when it would change the reading.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo modulation-moment` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe modulation-moment` to inspect the input and result schemas.
