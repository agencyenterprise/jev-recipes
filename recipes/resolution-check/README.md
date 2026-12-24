# Check reported resolution

<!-- BEGIN GENERATED: usage -->

Does message establish that the customer reports issue as resolved?

Use when: You need to know whether the customer reports that an issue is resolved.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { resolutionCheck } from 'jev-recipes/resolution-check';

const result = await resolutionCheck({
  issue: 'The customer cannot sign in.',
  message: 'The reset worked. I can sign in now.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo resolution-check`.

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
  "verdict": "resolved",
  "confidence": 0.96,
  "probabilities": {
    "resolved": 1,
    "unresolved": 0,
    "unclear": 0
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`issue-recurrence`](../issue-recurrence/README.md): Use issue-recurrence to distinguish a first occurrence, an ongoing issue, and a return after reported recovery.
- [`step-complete`](../step-complete/README.md): Use step-complete to assess evidence against a supplied completion condition.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `issue`         | Yes      | string                       |
| `message`       | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict      | Meaning                                                                             |
| ------------ | ----------------------------------------------------------------------------------- |
| `resolved`   | The customer clearly reports this issue is solved or the desired outcome now works. |
| `unresolved` | The customer clearly reports this issue persists or the attempted fix failed.       |
| `unclear`    | The message does not establish whether this issue is resolved.                      |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including negative assessments.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |     100% |           100% |         38% |
| `jev-1.14.0` | 2026-12-24 |    16 |     100% |           100% |         38% |
| `jev-1.16.0` | 2026-12-24 |    16 |     100% |           100% |         38% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **100% accurate** overall (adversarial cases 100%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `dab72a03f41017a91d51c85d9de03a3535acdd2dd378e5ea63efd565ee95125b`.

Scoring revision: 2.

16/16 cases correct; 10 ready, 6 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 68.44 ms, p95 95.83 ms. Usage: 7192 input tokens and 693 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 81% to 100%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 38%                | 100%                      |
| 0.6             | 38%                | 100%                      |
| 0.7             | 38%                | 100%                      |
| 0.8             | 38%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 44%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.5.

See the [full report, including misses](../../evals/results/resolution-check.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Interprets the customer report. It does not verify the system state, close a ticket, or treat courtesy alone as resolution.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo resolution-check` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe resolution-check` shows the input and result schemas.
