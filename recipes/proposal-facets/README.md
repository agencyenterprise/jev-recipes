# Label the facets of a grant proposal

<!-- BEGIN GENERATED: usage -->

Which of these does proposal include: a statement of need, measurable objectives, planned activities, a budget, an evaluation plan?

Use when: You screen draft or submitted grant proposals for the sections a funder or an internal reviewer expects, or you want to tell a writer which parts are missing before a deadline.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { proposalFacets } from 'jev-recipes/proposal-facets';

const result = await proposalFacets({
  proposal:
    "Riverbend Youth Literacy Program. In Riverbend County, 38% of third graders read below grade level, and both public library branches ended their after-school programs in 2024, leaving no free reading support outside school hours. We request $48,000 to run a twice-weekly after-school reading program at three elementary schools during the 2026-27 school year. Objectives: enroll 90 students in grades 2 and 3, and raise participants' reading level by at least one grade band by May 2027. Activities: recruit and train 12 volunteer tutors in September; run 60-minute small-group sessions on Tuesdays and Thursdays from October through May; hold a family reading night at each school every quarter. Budget: program coordinator (0.5 FTE) $30,000; books and materials $9,000; tutor training and background checks $4,000; snacks and family nights $5,000.",
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo proposal-facets`.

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
  "detected": ["statesNeed", "statesObjectives", "statesActivities", "statesBudget"],
  "labels": {
    "statesNeed": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.95,
      "confidence": 0.95
    },
    "statesObjectives": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.91,
      "confidence": 0.91
    },
    "statesActivities": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.94,
      "confidence": 0.94
    },
    "statesBudget": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.93,
      "confidence": 0.93
    },
    "statesEvaluation": {
      "status": "ready",
      "verdict": "absent",
      "probability": 0.09,
      "confidence": 0.91
    }
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`plan-completeness`](../plan-completeness/README.md): Use plan-completeness to grade how completely a plan covers a specific task, rather than which standard sections a proposal contains.
- [`content-facets`](../content-facets/README.md): Use content-facets for the structural elements of an article, such as a thesis and evidence, rather than the parts of a funding request.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `proposal`      | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`labels` holds one check per label: `statesNeed`, `statesObjectives`, `statesActivities`, `statesBudget`, `statesEvaluation`. Each check has a `verdict` of `present` or `absent`, the yes `probability`, `confidence` for the chosen side, and its own `status`. `detected` lists the present labels in declaration order.

The overall `status` is `review` when any single label falls below `minConfidence`. Labels that are individually `ready` remain usable in that case.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      81% |            91% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      75% |            90% |         38% |
| `jev-1.16.0` | 2026-12-24 |    16 |      81% |            83% |         25% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **81% accurate** overall (adversarial cases 50%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `cb5b9a32c4e269c43c80661916c3782365b9d0af69822274c0f6b0e06d028726`.

Scoring revision: 2.

13/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 91%.

Latency: p50 70.15 ms, p95 97.63 ms. Usage: 14058 input tokens and 1632 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 57% to 93%.

A case counts as correct only when every item in it is right. Across the 80 individual items, **96%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 81%                       |
| 0.6             | 6%                 | 87%                       |
| 0.7             | 13%                | 93%                       |
| 0.8             | 31%                | 91%                       |
| 0.9             | 50%                | 100%                      |
| 0.95            | 94%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.85.

See the [full report, including misses](../../evals/results/proposal-facets.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared labels helper, which places one yes/no question per label in a single Jev request. This folder owns the questions and their outcome descriptions. A live invocation makes one logical Jev request.

## Limits

Each label reports that a facet is present, not that it is strong: a need can be stated without evidence, an objective can be measurable yet unrealistic, and a budget can be a single unsupported total. The labels are independent, so a proposal can state measurable objectives while giving no way to measure them, which is exactly what the demo shows. Checking a proposal against a specific funder's required sections, word limits, and attachments, and deciding whether a proposal with missing facets is returned to the writer, belong in application code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo proposal-facets` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe proposal-facets` to inspect the input and result schemas.
