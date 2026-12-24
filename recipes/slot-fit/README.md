# Check a proposed slot against constraints

<!-- BEGIN GENERATED: usage -->

Does the time or slot proposed in proposal satisfy the availability constraints written in constraints?

Use when: A scheduling assistant has a candidate time and the availability of a person described in plain language, and needs a yes/no check before offering the slot.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { slotFit } from 'jev-recipes/slot-fit';

const result = await slotFit({
  proposal: 'How about Friday at 3:00 PM for the kickoff call?',
  constraints:
    'I am available weekday afternoons from 1 PM to 5 PM, except Fridays, which I keep meeting-free.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo slot-fit`.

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
  "verdict": "violates"
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`constraint-strength`](../constraint-strength/README.md): Use constraint-strength to decide whether an availability statement is a hard requirement or a preference before treating it as a constraint.
- [`step-complete`](../step-complete/README.md): Use step-complete to check whether a scheduling step has finished rather than whether a slot is allowed.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `proposal`      | Yes      | string                       |
| `constraints`   | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`verdict` is `fits` when Jev's yes probability is at least 0.5 and `violates` otherwise. `probability` is that yes probability. `confidence` is the probability of the chosen side, so a 0.1 yes probability yields `violates` with 0.9 confidence.

A result is `ready` when `confidence` meets `minConfidence`. Otherwise it is `review`. Treat a review result as unknown and fall back to your safe default, such as asking the person to confirm the slot instead of booking it.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         19% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         19% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |          6% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (contested cases 100%, adversarial cases 75%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `255576fb62f630dc5168460a1ab90e2f268d7934a0536fc157265ba1cf3df8c7`.

Scoring revision: 2.

14/16 cases correct; 13 ready, 3 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 74.12 ms, p95 155.14 ms. Usage: 7437 input tokens and 320 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 88%                       |
| 0.6             | 6%                 | 93%                       |
| 0.7             | 19%                | 100%                      |
| 0.8             | 19%                | 100%                      |
| 0.9             | 31%                | 100%                      |
| 0.95            | 56%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.7.

See the [full report, including misses](../../evals/results/slot-fit.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared gate helper, a single yes/no question. This folder owns the question wording, the outcome descriptions, and the review policy. A live invocation makes one logical Jev request.

## Limits

The recipe judges wording against wording. It reads natural-language rules such as "afternoons except Fridays" but does not compute calendar arithmetic, so resolve concrete dates, durations, and time zones in code before or after the call; a proposal and constraints written in different time zones will not be reconciled. Constraints are taken as complete, so other commitments, holidays, or preferences not stated in `constraints` are unknown. To decide whether an availability statement is a hard rule or a preference, use [`constraint-strength`](../constraint-strength/README.md).

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo slot-fit` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe slot-fit` to inspect the input and result schemas.
