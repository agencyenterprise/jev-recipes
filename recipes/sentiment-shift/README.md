# Compare sentiment across messages

<!-- BEGIN GENERATED: usage -->

How does the sentiment expressed in laterMessage compare with earlierMessage from the same person?

Use when: You need to know whether a customer's expressed sentiment moved during a conversation, for example after an agent reply or a handoff.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { sentimentShift } from 'jev-recipes/sentiment-shift';

const result = await sentimentShift({
  earlierMessage:
    'I have been waiting three days for a reply and my order still has not shipped. This is ridiculous.',
  laterMessage:
    'Thanks for sorting that out so quickly, the tracking number just arrived. Really appreciate it.',
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo sentiment-shift`.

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
  "verdict": "improved",
  "confidence": 0.94,
  "probabilities": {
    "improved": 0.94,
    "unchanged": 0.02,
    "worsened": 0.01,
    "unclear": 0.03
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`frustration-signal`](../frustration-signal/README.md): Use frustration-signal for a categorical read on frustration in a single message.
- [`resolution-check`](../resolution-check/README.md): Use resolution-check to decide whether the customer reported the issue resolved.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field            | Required | Shape                        |
| ---------------- | -------- | ---------------------------- |
| `earlierMessage` | Yes      | string                       |
| `laterMessage`   | Yes      | string                       |
| `minConfidence`  | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict     | Meaning                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `improved`  | The wording of laterMessage expresses a clearly more positive sentiment than earlierMessage.                              |
| `unchanged` | The wording of laterMessage expresses about the same sentiment as earlierMessage, whether positive, negative, or neutral. |
| `worsened`  | The wording of laterMessage expresses a clearly more negative sentiment than earlierMessage.                              |
| `unclear`   | The supplied messages do not establish a clear comparison of expressed sentiment.                                         |

The result includes `verdict`, `confidence`, and all choice `probabilities`. `unclear` always requires review, even at high confidence. Other verdicts can be ready, including `worsened`.

Results include model and token usage. Decisions below `minConfidence` require review. Inspect the outcome as well as the status.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      88% |           100% |         31% |
| `jev-1.14.0` | 2026-12-24 |    16 |      94% |           100% |         44% |
| `jev-1.16.0` | 2026-12-24 |    16 |      88% |           100% |         38% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **88% accurate** overall (adversarial cases 83%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `2fa98ea1821440f5bae60f4bd9170fb2b3871ec4a0c1ef8d9e6cd03070a934bc`.

Scoring revision: 2.

14/16 cases correct; 11 ready, 5 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 69.64 ms, p95 135.92 ms. Usage: 8285 input tokens and 821 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes. Labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 64% to 97%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 25%                | 92%                       |
| 0.6             | 25%                | 92%                       |
| 0.7             | 31%                | 100%                      |
| 0.8             | 31%                | 100%                      |
| 0.9             | 38%                | 100%                      |
| 0.95            | 50%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.65.

See the [full report, including misses](../../evals/results/sentiment-shift.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared choice helper for the Jev call and response parsing. This folder owns its question, verdict criteria, and review policy. A live invocation makes one logical Jev request; SDK retries can add transport attempts.

## Limits

Compares expressed wording in two messages, not the person's actual feelings or the state of their issue. A shift does not establish its cause; the recipe does not see the turns between the two messages, so pair the verdict with that history in application code. Use [`frustration-signal`](../frustration-signal/README.md) when you need a read on a single message.

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo sentiment-shift` shows the result offline. The fixture is an illustration, not an accuracy measurement. `npx jev-recipes describe sentiment-shift` shows the input and result schemas.
