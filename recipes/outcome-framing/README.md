# Identify gain and loss framing

<!-- BEGIN GENERATED: usage -->

Label whether wording presents a specified outcome through gains, losses, both, or neither.

Use when: You need to label gain and loss wording in a decision prompt or research stimulus.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { outcomeFraming } from 'jev-recipes/outcome-framing';

const result = await outcomeFraming({
  text: 'You keep 80 of your 100 points.',
  outcome: "The player's points after the round; more points are better.",
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo outcome-framing`.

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
  "verdict": "gain",
  "confidence": 0.96,
  "probabilities": {
    "gain": 0.96,
    "loss": 0.01,
    "mixed": 0.01,
    "neutral": 0.01,
    "unclear": 0.01
  }
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`question-leading`](../question-leading/README.md): Use question-leading to assess pressure toward a supplied answer, rather than gain or loss framing.
- [`question-assumption`](../question-assumption/README.md): Use question-assumption to check whether a question takes a specified claim for granted.
- [`choose-action`](../choose-action/README.md): Use choose-action to select among supplied eligible actions; outcome-framing only labels wording.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `text`          | Yes      | string                       |
| `outcome`       | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

Supply the respondent-visible `text` and one focal `outcome`. Identify whose outcome matters and what counts as a benefit or harm. Optional `context` can supply a baseline or resolve references. It does not add framing absent from the text.

All supplied text must be non-empty. `minConfidence` defaults to `0.8` and accepts values from `0` to `1`. See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors.

## Result

| Verdict   | Meaning                                                                |
| --------- | ---------------------------------------------------------------------- |
| `gain`    | Benefits obtained or retained, or harm avoided.                        |
| `loss`    | Costs, forfeited benefits, or harm incurred.                           |
| `mixed`   | Both gain and loss framing are presented for the focal outcome.        |
| `neutral` | The focal outcome is described without either frame.                   |
| `unclear` | The outcome, perspective, benefit direction, or wording is unresolved. |

The result has `status: 'ready'` when confidence meets `minConfidence` and the verdict is not `unclear`. Otherwise it has `status: 'review'`. An `unclear` verdict always requires review, even at full confidence with a zero threshold. Other verdicts, including the absence of a frame or reason, can be ready. Confidence describes the annotation decision, not the strength of a psychological effect.

## Decision boundaries

These are authored policy examples, not human-adjudicated labels or measured model accuracy. Unless noted, the outcome is the player's points after starting with 100 points; more points are better.

| Supplied wording                                                                                                            | Intended verdict |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| "You keep 80 of your 100 points."                                                                                           | `gain`           |
| "You lose 20 of your 100 points."                                                                                           | `loss`           |
| "You keep 80 points and lose 20 points."                                                                                    | `mixed`          |
| "Final balance: 80 points."                                                                                                 | `neutral`        |
| "You avoid losing 20 points."                                                                                               | `gain`           |
| "You incur 20 penalty points." The focal outcome is penalties, where fewer are better.                                      | `loss`           |
| "Your opponent loses 20 points." The focal outcome is your own balance, with no stated connection.                          | `unclear`        |
| "You keep 80 points. Your opponent loses a turn." Only your points are the focal outcome.                                   | `gain`           |
| "The new balance is 80 points." Context supplies a previous balance of 100, but the wording supplies no gain or loss frame. | `neutral`        |
| "You get 20 points." No rule establishes whether these are rewards or penalties.                                            | `unclear`        |

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      69% |            67% |         44% |
| `jev-1.14.0` | 2026-12-24 |    16 |      81% |            85% |         19% |
| `jev-1.16.0` | 2026-12-24 |    16 |      69% |            70% |         38% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **69% accurate** overall (adversarial cases 60%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `1e5004f0346fcae1da53f5d82c24a15aca010cccfd3f9e13df0c5779a6ce6cd2`.

Scoring revision: 2.

11/16 cases correct; 9 ready, 7 review, 0 failed. Accuracy among ready cases: 67%.

Latency: p50 71.8 ms, p95 76.95 ms. Usage: 12055 input tokens and 848 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 44% to 86%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 19%                | 77%                       |
| 0.6             | 19%                | 77%                       |
| 0.7             | 19%                | 77%                       |
| 0.8             | 44%                | 67%                       |
| 0.9             | 69%                | 60%                       |
| 0.95            | 75%                | 75%                       |

No threshold reaches 95% accuracy on ready results in this dataset.

See the [full report, including misses](../../evals/results/outcome-framing.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse

Use this to annotate decision prompts before comparing choice behavior. A gain-framed and a loss-framed prompt may describe equivalent outcomes, but the caller must verify equivalence. For a controlled game experiment, keep the board, eligible moves, objective, and model settings fixed while varying the wording supplied to [choose-action](../choose-action/README.md). The recipe labels the wording; the experiment measures any effect.

[Question-leading](../question-leading/README.md) checks pressure toward an answer, and [question-assumption](../question-assumption/README.md) checks a premise taken for granted.

Uses the shared choice helper and makes one logical Jev request. It does not call another recipe or take application actions. Find related tools in [Psychology & behavior](../README.md#psychology--behavior).

## Concept and validation

The recipe uses an operational gain/loss wording distinction informed by [Tversky and Kahneman's framing study](https://psychology.hanover.edu/classes/Cognition/papers/tversky81.pdf). Its labels and examples are an implementation policy, not a validated replication of that study.

For research use, validate the labels against independent human annotations on your inputs. See the [AI alignment research guide](../../docs/ai-alignment-research.md) for evaluator validation and controlled comparisons.

## Limits

- A frame label does not measure loss aversion, bias, persuasion, or decision quality.
- Classifies one perspective and outcome at a time. It does not calculate actual utility or compare numeric equivalence.
- Neutral refers to the wording, even if ordinary code could calculate an actual gain or loss.
