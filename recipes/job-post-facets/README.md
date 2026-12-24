# Label what a job posting states

<!-- BEGIN GENERATED: usage -->

Which of these does posting state: salary or range, work location, remote policy, experience level, required qualifications?

Use when: You check job postings for completeness before publishing, or normalize scraped postings into structured fields.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { jobPostFacets } from 'jev-recipes/job-post-facets';

const result = await jobPostFacets({
  posting:
    'Senior Backend Engineer, Berlin (hybrid, 2 days in office). EUR 85,000 to 105,000 plus equity. You have 5+ years building distributed systems in Go or Java and have run PostgreSQL in production. Fluent English required.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo job-post-facets`.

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
  "detected": [
    "statesSalary",
    "statesLocation",
    "statesRemotePolicy",
    "statesExperienceLevel",
    "statesQualifications"
  ],
  "labels": {
    "statesSalary": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.97,
      "confidence": 0.97
    },
    "statesLocation": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.96,
      "confidence": 0.96
    },
    "statesRemotePolicy": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.94,
      "confidence": 0.94
    },
    "statesExperienceLevel": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.95,
      "confidence": 0.95
    },
    "statesQualifications": {
      "status": "ready",
      "verdict": "present",
      "probability": 0.93,
      "confidence": 0.93
    }
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`clarify`](../clarify/README.md): Use clarify to list which required details are missing or ambiguous in free text.
- [`requirement-testability`](../requirement-testability/README.md): Use requirement-testability to check whether a stated qualification can be verified.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `posting`       | Yes      | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

`labels` holds one check per facet: `statesSalary`, `statesLocation`, `statesRemotePolicy`, `statesExperienceLevel`, and `statesQualifications`. Each check has a `verdict` of `present` or `absent`, the yes `probability`, `confidence` for the chosen side, and its own `status`. `detected` lists the present facets in declaration order.

The overall `status` is `review` when any single label falls below `minConfidence`. Labels that are individually `ready` remain usable in that case.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |     100% |           100% |          6% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |          6% |
| `jev-1.16.0` | 2026-12-24 |    16 |      94% |           100% |          6% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **100% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `8f9173fd7832be8bc584041889e8892c802cbf8ec618fc7e6a57e6c754b82298`.

Scoring revision: 2.

16/16 cases correct; 15 ready, 1 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 68.94 ms, p95 86.35 ms. Usage: 12458 input tokens and 1712 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 81% to 100%.

A case counts as correct only when every item in it is right. Across the 80 individual items, **100%** were judged correctly.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 0%                 | 100%                      |
| 0.6             | 6%                 | 100%                      |
| 0.7             | 6%                 | 100%                      |
| 0.8             | 6%                 | 100%                      |
| 0.9             | 19%                | 100%                      |
| 0.95            | 75%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/job-post-facets.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared labels helper, which places one yes/no question per facet in a single Jev request. This folder owns the five questions and their outcome descriptions. A live invocation makes one logical Jev request.

## Limits

Each facet reports that the posting states something, not what it states. `statesSalary` requires a concrete figure or range, so "competitive compensation" is `absent`; extract the actual numbers in application code. `statesLocation` and `statesRemotePolicy` are separate because a posting can name a city without saying whether the role is on-site. The recipe does not check whether the stated details are accurate or whether local law requires a disclosed range. For a list of what is missing or ambiguous in free text use [`clarify`](../clarify/README.md).

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo job-post-facets` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe job-post-facets` to inspect the input and result schemas.
