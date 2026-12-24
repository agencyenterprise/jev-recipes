# Label the facets of a postmortem

<!-- BEGIN GENERATED: usage -->

Which of these does postmortem include: a timeline, a root cause, customer impact, contributing factors, action items?

Use when: You need to check an incident postmortem for the sections a review process expects before accepting it, or to tell the author which parts are missing.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { postmortemFacets } from 'jev-recipes/postmortem-facets';

const result = await postmortemFacets({
  postmortem:
    'Incident 2026-09-18: checkout failures. 10:12 UTC: alert on checkout 5xx rate fired. 10:15: on-call acknowledged and confirmed failures in the order-confirmation step. 10:31: deploy of order-service 3.8.0 identified as the trigger and rolled back. 10:36: error rate returned to baseline. Impact: for 24 minutes, roughly 18% of checkout attempts failed at confirmation, affecting all regions. Root cause: 3.8.0 changed the idempotency key format, and the confirmation step rejected keys written by 3.7.x instances still running during the rolling deploy. Action items: (1) add a compatibility test for mixed-version idempotency keys; (2) add a canary stage to the order-service pipeline; (3) document the key format in the service contract.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo postmortem-facets`.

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
  "detected": ["statesTimeline", "statesRootCause", "statesImpact", "statesActionItems"],
  "labels": {
    "statesTimeline": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.95,
      "confidence": 0.95
    },
    "statesRootCause": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.92,
      "confidence": 0.92
    },
    "statesImpact": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.9,
      "confidence": 0.9
    },
    "statesContributingFactors": {
      "status": "ready",
      "verdict": "absent",
      "probability": 0.12,
      "confidence": 0.88
    },
    "statesActionItems": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.94,
      "confidence": 0.94
    }
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`report-facets`](../report-facets/README.md): Use report-facets for agent progress reports, where the expected parts are an outcome, evidence, blockers, and next steps.
- [`summary-coverage`](../summary-coverage/README.md): Use summary-coverage to check whether a summary covers a source document, rather than whether a document contains expected sections.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `postmortem`    | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`labels` holds one check per label: `statesTimeline`, `statesRootCause`, `statesImpact`, `statesContributingFactors`, `statesActionItems`. Each check has a `verdict` of `present` or `absent`, the yes `probability`, `confidence` for the chosen side, and its own `status`. `detected` lists the present labels in declaration order.

The overall `status` is `review` when any single label falls below `minConfidence`. Labels that are individually `ready` remain usable in that case.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      94% |           100% |         44% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         38% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |           100% |         31% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **94% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `453456bec6c486df7b2017b13f5ea196e5cb39021a3d0cd7496ee427a8bbebad`.

Scoring revision: 2.

15/16 cases correct; 9 ready, 7 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 75.78 ms, p95 86.1 ms. Usage: 13837 input tokens and 1696 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 72% to 99%.

A case counts as correct only when every item in it is right. Across the 80 individual items, **99%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 94%                       |
| 0.6             | 25%                | 92%                       |
| 0.7             | 38%                | 100%                      |
| 0.8             | 44%                | 100%                      |
| 0.9             | 63%                | 100%                      |
| 0.95            | 88%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.7.

See the [full report, including misses](../../evals/results/postmortem-facets.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared labels helper, which places one yes/no question per label in a single Jev request. This folder owns the questions and their outcome descriptions. A live invocation makes one logical Jev request.

## Limits

Each label reports that a facet is present, not that it is right. A postmortem can name a confident root cause that later proves wrong, and an action item counts even when it has no owner or due date. The labels are independent, so the result can show a timeline without impact or action items without a cause. Section headings, templates, and required owners are structure to enforce in application code.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo postmortem-facets` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe postmortem-facets` to inspect the input and result schemas.
