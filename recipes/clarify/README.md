# Check required information

<!-- BEGIN GENERATED: usage -->

Identify missing or ambiguous information before proceeding.

Use when: You need to check for missing or ambiguous requirements before proceeding.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { clarify } from 'jev-recipes/clarify';

const result = await clarify({
  request: 'Please cancel it.',
  context: 'The customer has a monthly storage subscription and a pending hardware order.',
  requirements: [
    { id: 'target', description: 'Which product or order should be changed' },
    { id: 'action', description: 'What change the customer wants' },
  ],
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo clarify`.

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
  "canProceed": false,
  "missing": [],
  "ambiguous": ["target"],
  "checks": [
    {
      "id": "target",
      "status": "ready",
      "verdict": "ambiguous",
      "confidence": 0.96,
      "probabilities": {
        "present": 0.015,
        "missing": 0.015,
        "ambiguous": 0.97
      }
    },
    {
      "id": "action",
      "status": "ready",
      "verdict": "present",
      "confidence": 0.96,
      "probabilities": {
        "present": 0.97,
        "missing": 0.015,
        "ambiguous": 0.015
      }
    }
  ]
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`query-specificity`](../query-specificity/README.md): Use query-specificity to assess how focused the question is, without a requirements list.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                                                     |
| --------------- | -------- | --------------------------------------------------------- |
| `request`       | Yes      | string                                                    |
| `context`       | No       | string                                                    |
| `requirements`  | Yes      | { id, description }[]; at least 1 items; at most 50 items |
| `minConfidence` | No       | number; minimum 0; maximum 1                              |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas.

## Result

| Verdict     | Meaning                                                                     |
| ----------- | --------------------------------------------------------------------------- |
| `present`   | The required information is explicit or unambiguously implied.              |
| `missing`   | The required information is absent.                                         |
| `ambiguous` | Relevant information has multiple plausible meanings or conflicting values. |

`checks` preserves each requirement ID with its verdict, status, confidence, and probabilities. A check is ready when its confidence reaches `minConfidence`. Overall `status` is `review` if any check falls below the threshold.

`canProceed` is true only when every check is ready and present. `missing` and `ambiguous` contain confidently classified requirement IDs. A confident ambiguity assessment can be ready while `canProceed` remains false. Low-confidence checks also block proceeding, even if both ID lists are empty.

The result includes model and token usage. Inspect the outcome as well as its review status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    50 |      90% |           100% |         40% |
| `jev-1.14.0` | 2026-12-24 |    50 |      76% |           100% |         44% |
| `jev-1.16.0` | 2026-12-24 |    50 |      74% |            86% |         26% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current measurement; labels unspecified; experimental.**

Measured on 50 golden cases against `jev-1.13.0`: **90% accurate** overall (contested cases 88%, adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `1a9a8076d42d25b49992aecade0dc8239a4dc072cf1aa26badf0fdb4623918a7`.

Scoring revision: 2.

45/50 cases correct; 30 ready, 20 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 70.1 ms, p95 90.31 ms. Usage: 34840 input tokens and 4559 output tokens across 50 logical requests.

Labels: unspecified (50 cases): Not recorded by the dataset author.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 79% to 96%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 16%                | 93%                       |
| 0.6             | 24%                | 95%                       |
| 0.7             | 32%                | 97%                       |
| 0.8             | 40%                | 100%                      |
| 0.9             | 50%                | 100%                      |
| 0.95            | 50%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.55.

See the [full report, including misses](../../evals/results/clarify.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared item-check helper. This folder owns the requirement criteria, follow-up ID lists, and can-proceed decision. All requirement questions are sent in one request. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Your application supplies the requirements and maps their IDs to follow-up questions. The recipe does not discover requirements, generate questions, validate identity, or enforce exact field formats.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo clarify` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe clarify` to inspect the input and result schemas.

## Build a conversation

The [customer queue example](../../examples/customer-queue/README.md#ask-only-for-missing-information) pairs each requirement with a question and proposes the first one the customer still needs to answer. Keep the original request and the answer together on the next turn. If the answer leaves the same requirement unresolved, send it to review.
