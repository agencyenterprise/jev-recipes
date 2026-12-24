# Label the symptom facets a patient message states

<!-- BEGIN GENERATED: usage -->

Which of these does message state about a symptom: when it began, how bad it is, how long it has lasted, what makes it better or worse, what the patient has already tried?

Use when: You need to know which standard intake details a patient message already supplies so you can pre-fill a form or ask only for what is missing.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { symptomFacets } from 'jev-recipes/symptom-facets';

const result = await symptomFacets({
  message:
    'My lower back started hurting on Saturday after I moved some boxes, so it has been about five days now. Sitting sets it off and walking around settles it down. I have been taking ibuprofen twice a day and using a heating pad at night. Should I come in?',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo symptom-facets`.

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
  "detected": ["statesOnset", "statesDuration", "statesModifiers", "statesPriorTreatment"],
  "labels": {
    "statesOnset": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.95,
      "confidence": 0.95
    },
    "statesSeverity": {
      "status": "ready",
      "verdict": "absent",
      "probability": 0.12,
      "confidence": 0.88
    },
    "statesDuration": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.93,
      "confidence": 0.93
    },
    "statesModifiers": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.94,
      "confidence": 0.94
    },
    "statesPriorTreatment": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.96,
      "confidence": 0.96
    }
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`message-facets`](../message-facets/README.md): Use message-facets for the general communicative facets of a message, such as questions, deadlines, and requests.
- [`clarify`](../clarify/README.md): Use clarify to decide whether to ask the patient a follow-up question about the facets this recipe finds missing.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `message`       | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`labels` holds one check per label: `statesOnset`, `statesSeverity`, `statesDuration`, `statesModifiers`, `statesPriorTreatment`. Each check has a `verdict` of `present` or `absent`, the yes `probability`, `confidence` for the chosen side, and its own `status`. `detected` lists the present labels in declaration order.

The overall `status` is `review` when any single label falls below `minConfidence`. Labels that are individually `ready` remain usable in that case.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         25% |
| `jev-1.14.0` | 2026-12-24 |    16 |      88% |           100% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |         19% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `6f256c0d96a686c0f8a66909d4df6771c3a7417bd0f59893df8c548ff1cc9193`.

Scoring revision: 2.

15/16 cases correct; 12 ready, 4 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 67.87 ms, p95 84.65 ms. Usage: 12343 input tokens and 1648 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

A case counts as correct only when every item in it is right. Across the 80 individual items, **99%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 94%                       |
| 0.6             | 13%                | 100%                      |
| 0.7             | 19%                | 100%                      |
| 0.8             | 25%                | 100%                      |
| 0.9             | 56%                | 100%                      |
| 0.95            | 69%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.55.

See the [full report, including misses](../../evals/results/symptom-facets.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared labels helper, which places one yes/no question per label in a single Jev request. This folder owns the questions and their outcome descriptions. A live invocation makes one logical Jev request.

## Limits

Each facet reports only that the patient's wording states it; a message that says "since Tuesday" counts as stating onset whether or not that date is plausible. The recipe makes no clinical judgment: it does not assess what the symptoms suggest, whether the stated severity is concerning, or whether the prior treatment was appropriate. Parse the actual dates, durations, and doses in application code, and route any clinical decision through your clinical protocol. To decide whether to ask the patient about a missing facet, use [`clarify`](../clarify/README.md).

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo symptom-facets` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe symptom-facets` to inspect the input and result schemas.
