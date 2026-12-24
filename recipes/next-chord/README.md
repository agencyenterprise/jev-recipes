# Pick the next chord

<!-- BEGIN GENERATED: usage -->

Which candidate chord best continues progression, given any key and style supplied?

Use when: A generation loop has a chord progression so far, application code has enumerated a few chords it could play next, and you want a musical judgment of which continuation a listener in the stated style would expect or enjoy.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { nextChord } from 'jev-recipes/next-chord';

const result = await nextChord({
  progression: 'C - Am - F - G',
  key: 'C major',
  style: 'pop ballad, end of the first verse',
  candidates: [
    { id: 'c', text: 'C (return to the tonic)' },
    { id: 'am', text: 'Am (deceptive move to the submediant)' },
  ],
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo next-chord`.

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
  "selection": "c",
  "suggestedSelection": "c",
  "confidence": 0.88,
  "probabilities": {
    "candidates": {
      "c": 0.88,
      "am": 0.08
    },
    "none": 0.02,
    "ambiguous": 0.02
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`game-action`](../game-action/README.md): Use game-action when the choice is among generic JSON game actions rather than chords judged for harmonic sense.
- [`choose-action`](../choose-action/README.md): Use choose-action when an explicit goal and rulebook govern the pick instead of harmonic continuity in a key and style.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                                              |
| --------------- | -------- | -------------------------------------------------- |
| `progression`   | Yes      | string                                             |
| `candidates`    | Yes      | { id, text }[]; at least 1 items; at most 50 items |
| `key`           | No       | string                                             |
| `style`         | No       | string                                             |
| `minConfidence` | No       | number; minimum 0; maximum 1                       |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas. `key` and `style` are optional and are omitted from the request when absent.

## Result

`selection` is the id of the chosen `candidates` entry when the result is `ready` and a candidate matched. `verdict` is `matched`, `none` when no candidate fits, or `ambiguous` when several fit equally or the facts cannot separate them. `suggestedSelection` keeps a low-confidence pick for inspection while `selection` stays null.

A result is `ready` when `confidence` meets `minConfidence` and the verdict is not `ambiguous`. `probabilities.candidates` is keyed by your candidate ids, with `none` and `ambiguous` reported alongside.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      75% |           100% |         69% |
| `jev-1.14.0` | 2026-12-24 |    16 |      69% |           100% |         69% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |           100% |         44% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **75% accurate** overall (adversarial cases 60%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `907d0dcbac29c8a1b9eb2a160bcaab23dc48362a09ea43466592a8b4d76b8736`.

Scoring revision: 2.

12/16 cases correct; 5 ready, 11 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 72.44 ms, p95 110.74 ms. Usage: 9592 input tokens and 844 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 51% to 90%.

A case counts as correct only when every item in it is right. Across the 32 individual items, **78%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 56%                | 86%                       |
| 0.6             | 63%                | 100%                      |
| 0.7             | 63%                | 100%                      |
| 0.8             | 69%                | 100%                      |
| 0.9             | 81%                | 100%                      |
| 0.95            | 81%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.6.

See the [full report, including misses](../../evals/results/next-chord.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared candidate-selection helper, which presents your candidates as choices alongside none and ambiguous and maps the answer back to your ids. This folder owns the question wording and the review policy. A live invocation makes one logical Jev request.

## Limits

The pick is a judgment of harmonic sense from chord symbols and descriptions, not a theory check: whether a candidate belongs to `key`, how its voices move from the previous chord, and whether it creates parallel fifths are exact questions for application code, which should filter the candidates before calling. Style shapes what counts as a good continuation, so the same progression can call for different chords in a jazz standard and a pop ballad; supply `style` when it matters and expect `ambiguous` when candidates fit similarly well. The result names a chord only; its voicing, rhythm, and duration are decided elsewhere.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo next-chord` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe next-chord` to inspect the input and result schemas.
