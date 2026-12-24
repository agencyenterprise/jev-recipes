# Select the practice exercise that addresses feedback

<!-- BEGIN GENERATED: usage -->

Which candidate practice exercise in candidates best addresses the problems raised in feedback, given the player's goal?

Use when: You are building a practice app that turns a teacher's or an automated assessor's feedback into a concrete assignment chosen from your own exercise library.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { exerciseSelect } from 'jev-recipes/exercise-select';

const result = await exerciseSelect({
  feedback:
    'You are rushing the sixteenth-note runs in the development section, and the left hand loses its evenness whenever the right hand takes the melody in bars 41 to 56.',
  goal: 'Perform the first movement at the studio recital in six weeks.',
  candidates: [
    {
      id: 'dev-section-metronome',
      text: 'Development section (bars 41 to 56) hands separately with the metronome clicking sixteenths at half tempo, then hands together, raising the tempo 4 bpm after each clean pass.',
    },
    {
      id: 'scales-in-thirds',
      text: 'Major scales in thirds, both hands, four octaves, all keys, at a steady moderate tempo.',
    },
  ],
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo exercise-select`.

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
  "selection": "dev-section-metronome",
  "suggestedSelection": "dev-section-metronome",
  "confidence": 0.9,
  "probabilities": {
    "candidates": {
      "dev-section-metronome": 0.9,
      "scales-in-thirds": 0.06
    },
    "none": 0.03,
    "ambiguous": 0.01
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`choose-action`](../choose-action/README.md): Use choose-action to pick the next step from a list of general actions, rather than a practice exercise from an exercise library.
- [`troubleshooting-fit`](../troubleshooting-fit/README.md): Use troubleshooting-fit to check whether one supplied procedure addresses a reported problem, rather than to pick the best of several.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                                              |
| --------------- | -------- | -------------------------------------------------- |
| `feedback`      | Yes      | string                                             |
| `candidates`    | Yes      | { id, text }[]; at least 1 items; at most 50 items |
| `goal`          | No       | string                                             |
| `minConfidence` | No       | number; minimum 0; maximum 1                       |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas. `goal` is optional and is omitted from the request when absent.

## Result

`selection` is the id of the chosen `candidates` entry when the result is `ready` and a candidate matched. `verdict` is `matched`, `none` when no candidate fits, or `ambiguous` when several fit equally or the facts cannot separate them. `suggestedSelection` keeps a low-confidence pick for inspection while `selection` stays null.

A result is `ready` when `confidence` meets `minConfidence` and the verdict is not `ambiguous`. `probabilities.candidates` is keyed by your candidate ids, with `none` and `ambiguous` reported alongside.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      81% |           100% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |           100% |         31% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **81% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `85d197ddce76e89ea693702519e1c1d1e11789ff8f31db9c39011222b5ff890d`.

Scoring revision: 2.

13/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 64.63 ms, p95 76.62 ms. Usage: 9294 input tokens and 842 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 57% to 93%.

A case counts as correct only when every item in it is right. Across the 32 individual items, **81%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 31%                | 100%                      |
| 0.6             | 31%                | 100%                      |
| 0.7             | 31%                | 100%                      |
| 0.8             | 31%                | 100%                      |
| 0.9             | 31%                | 100%                      |
| 0.95            | 38%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/exercise-select.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared candidate-selection helper, which presents your candidates as choices alongside none and ambiguous and maps the answer back to your ids. This folder owns the question wording and the review policy. A live invocation makes one logical Jev request.

## Limits

The selection is made among the candidates you supply and only against the problems as worded in the feedback, so a library that lacks a fitting exercise returns `none` rather than a suggestion, and generically useful exercises lose to one that names the passage and the problem. The recipe does not know the player's history, available practice time, or physical limits, and it does not check that the feedback itself is accurate. How long to assign the exercise, when to revisit the passage, and whether to override the choice with a teacher's plan belong in application code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo exercise-select` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe exercise-select` to inspect the input and result schemas.
