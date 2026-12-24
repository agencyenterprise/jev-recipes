# Label the facets of a progress report

<!-- BEGIN GENERATED: usage -->

Which of these does report include: an outcome statement, supporting evidence, blockers, a next step, open questions?

Use when: You need to check an agent progress report for the parts a supervisor expects before accepting it, routing it, or asking the agent to fill in what is missing.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { reportFacets } from 'jev-recipes/report-facets';

const result = await reportFacets({
  report:
    'Migrated 4 of the 6 legacy endpoints to the new router; all 38 tests in tests/api pass (run log attached). The remaining two endpoints depend on the auth middleware rewrite, which is still blocked on the token format decision from the platform team. Next I will stub the middleware so the last two endpoints can be migrated behind a feature flag.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo report-facets`.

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
  "detected": ["statesOutcome", "providesEvidence", "statesBlockers", "statesNextStep"],
  "labels": {
    "statesOutcome": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.95,
      "confidence": 0.95
    },
    "providesEvidence": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.88,
      "confidence": 0.88
    },
    "statesBlockers": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.91,
      "confidence": 0.91
    },
    "statesNextStep": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.93,
      "confidence": 0.93
    },
    "raisesQuestions": {
      "status": "ready",
      "verdict": "absent",
      "probability": 0.12,
      "confidence": 0.88
    }
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`result-outcome`](../result-outcome/README.md): Use result-outcome to classify what a reported result actually was, once the report is known to state one.
- [`step-progress`](../step-progress/README.md): Use step-progress to grade how far the reported work moved the objective, rather than what the report contains.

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

`labels` holds one check per facet: `statesOutcome`, `providesEvidence`, `statesBlockers`, `statesNextStep`, and `raisesQuestions`. Each check has a `verdict` of `present` or `absent`, the yes `probability`, `confidence` for the chosen side, and its own `status`. `detected` lists the present facets in declaration order.

The overall `status` is `review` when any single label falls below `minConfidence`. Labels that are individually `ready` remain usable in that case.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |            90% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |      69% |            89% |         44% |
| `jev-1.16.0` | 2026-12-24 |    16 |      75% |            91% |         31% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `8c06054cc55cb23fdda472e285a6a4483a3ca7931a84a5d9364bf37edaaf7252`.

Scoring revision: 2.

14/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 90%.

Latency: p50 67.92 ms, p95 78.71 ms. Usage: 11731 input tokens and 1632 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

A case counts as correct only when every item in it is right. Across the 80 individual items, **98%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 88%                       |
| 0.6             | 19%                | 85%                       |
| 0.7             | 25%                | 92%                       |
| 0.8             | 38%                | 90%                       |
| 0.9             | 56%                | 100%                      |
| 0.95            | 81%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.9.

See the [full report, including misses](../../evals/results/report-facets.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared labels helper, which places one yes/no question per facet in a single Jev request. This folder owns the five questions and their outcome descriptions. A live invocation makes one logical Jev request.

## Limits

Each facet is judged independently, so combinations are expected and a report may have none. The labels detect that a facet is present, not that it is accurate: cited evidence can be wrong and a stated outcome can be optimistic. To classify what the reported result actually was use [`result-outcome`](../result-outcome/README.md); to grade how far the work moved the objective use [`step-progress`](../step-progress/README.md).

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo report-facets` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe report-facets` to inspect the input and result schemas.
