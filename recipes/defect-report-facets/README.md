# Label the facets of a defect report

<!-- BEGIN GENERATED: usage -->

Which of these does report state: the part or lot identifier, a description of the defect, where it was detected, the quantity affected, a containment action?

Use when: You need to check an incoming nonconformance or defect report for the facts a quality process expects before it is accepted, or to tell the reporter which facts are missing.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { defectReportFacets } from 'jev-recipes/defect-report-facets';

const result = await defectReportFacets({
  report:
    'NCR-2041. Part 88-3312-B mounting bracket, supplier lot L26091 from Kestrel Metalworks. Flange thickness measured 2.68 to 2.74 mm on all 6 sampled pieces against the drawing callout of 3.0 mm +/- 0.1 mm. Found at incoming inspection, receiving dock 2, during the standard AQL sample on 2026-09-22. Lot quantity received: 1,200 pieces; the whole lot is suspect since every sample failed. Requesting disposition from engineering.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo defect-report-facets`.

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
  "detected": ["statesPartId", "statesDefect", "statesDetectionPoint", "statesQuantity"],
  "labels": {
    "statesPartId": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.96,
      "confidence": 0.96
    },
    "statesDefect": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.95,
      "confidence": 0.95
    },
    "statesDetectionPoint": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.92,
      "confidence": 0.92
    },
    "statesQuantity": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.93,
      "confidence": 0.93
    },
    "statesContainment": {
      "status": "ready",
      "verdict": "absent",
      "probability": 0.07,
      "confidence": 0.9299999999999999
    }
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`bug-report-completeness`](../bug-report-completeness/README.md): Use bug-report-completeness for software bug reports, where the expected parts are reproduction steps, expected and actual behavior, and environment.
- [`clarify`](../clarify/README.md): Use clarify to phrase the follow-up question once a report is known to be missing a facet.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `report`        | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`labels` holds one check per label: `statesPartId`, `statesDefect`, `statesDetectionPoint`, `statesQuantity`, `statesContainment`. Each check has a `verdict` of `present` or `absent`, the yes `probability`, `confidence` for the chosen side, and its own `status`. `detected` lists the present labels in declaration order.

The overall `status` is `review` when any single label falls below `minConfidence`. Labels that are individually `ready` remain usable in that case.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         31% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |          6% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `711998c81c53242c199eb194941fce5b7b45577836dc434d1a67fd998f189527`.

Scoring revision: 2.

15/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 67.4 ms, p95 86.5 ms. Usage: 14660 input tokens and 1664 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

A case counts as correct only when every item in it is right. Across the 80 individual items, **99%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 94%                       |
| 0.6             | 13%                | 100%                      |
| 0.7             | 25%                | 100%                      |
| 0.8             | 38%                | 100%                      |
| 0.9             | 44%                | 100%                      |
| 0.95            | 75%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.55.

See the [full report, including misses](../../evals/results/defect-report-facets.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared labels helper, which places one yes/no question per label in a single Jev request. This folder owns the questions and their outcome descriptions. A live invocation makes one logical Jev request.

## Limits

Each label reports that a fact is stated, not that it is right: a part number can be mistyped, a measurement can be misread, and a stated lot size can differ from what was received. The labels are independent, so a report can name a part and a defect while giving no quantity or containment, and a single word like quarantined is enough to set the containment label. Checking identifiers against part masters and lot records, comparing quantities to receipts, and deciding whether a report with missing facets is rejected or returned to the reporter belong in application code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo defect-report-facets` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe defect-report-facets` to inspect the input and result schemas.
