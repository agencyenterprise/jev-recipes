# Steer the tempo

<!-- BEGIN GENERATED: usage -->

Should the beat slow down, hold, or speed up next, given what listeners said about pace in context and how fast recentMaterial moved?

Use when: A live loop has read chat about speed and must choose one pacing direction for the coming bars.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { tempoChange } from 'jev-recipes/tempo-change';

const result = await tempoChange({
  context:
    "Three chat messages in the last minute: 'pick it up a little', 'faster!!', and 'this is dragging'. No one asked for it to stay slow. Stream goal: follow chat when requests agree.",
  recentMaterial:
    'Slow ballad in E-flat major at about 60 bpm, half notes and quarter notes in the left hand, sparse melody, moderate dynamics, held for the last two minutes.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo tempo-change`.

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
  "verdict": "faster",
  "confidence": 0.9,
  "probabilities": {
    "slower": 0.01,
    "same": 0.05,
    "faster": 0.9,
    "unclear": 0.04
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`intent-change`](../intent-change/README.md): Use intent-change to detect that a listener has changed what they want, rather than to choose a tempo direction from the whole context.
- [`step-progress`](../step-progress/README.md): Use step-progress to judge movement toward a caller-defined objective rather than a tempo adjustment.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field            | Required | Shape                        |
| ---------------- | -------- | ---------------------------- |
| `context`        | Yes      | string                       |
| `recentMaterial` | Yes      | string                       |
| `minConfidence`  | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is one of `slower`, `same`, `faster`, `unclear`. `unclear` means the supplied facts do not establish a decision and always requires review.

A result is `ready` when `confidence` meets `minConfidence` and the verdict is not `unclear`. Inspect the verdict as well as the status: a ready result can name an outcome your application treats as negative. `probabilities` covers every verdict.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |     100% |           100% |         25% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         38% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **100% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `b873797fa0a5aaa8904092f825bb8a21d9f49176a14ea729f5236c3d4febb684`.

Scoring revision: 2.

16/16 cases correct; 12 ready, 4 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 73.38 ms, p95 145.96 ms. Usage: 9977 input tokens and 780 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 81% to 100%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 25%                | 100%                      |
| 0.6             | 25%                | 100%                      |
| 0.7             | 25%                | 100%                      |
| 0.8             | 25%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 38%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/tempo-change.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request.

## Limits

The result is a direction, not a number. Choosing how many beats per minute to shift, how quickly to ramp, and where the floor and ceiling sit belongs in application code. Requests are weighed as `context` states them; if some listeners should count more than others, or a moderator has overridden chat, say so in `context` rather than expecting the recipe to know. The recipe reads the description in `recentMaterial` and cannot check it against audio, so a stale or inaccurate description produces a poorly grounded direction.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo tempo-change` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe tempo-change` to inspect the input and result schemas.
