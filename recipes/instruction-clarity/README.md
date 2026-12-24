# Grade instruction clarity

<!-- BEGIN GENERATED: usage -->

How unambiguous is instruction for a delegate who has only context, on a five-level rubric?

Use when: You need to grade an instruction before sending it to a sub-agent or teammate, so an orchestrator can rewrite it or ask a question instead of letting the delegate guess.

Install `jev-recipes` and set `TYPESAFE_API_KEY` in your server environment. See the [quick start](../../README.md#use-a-recipe).

```ts
import { instructionClarity } from 'jev-recipes/instruction-clarity';

const result = await instructionClarity({
  instruction: 'Clean up the flaky tests in the payments module and make sure CI is green.',
  context:
    'The payments module has 214 tests across 18 files. Three tests were quarantined last week with a skip marker and a link to issue #882. CI currently fails on main because of an unrelated lint error in the docs build.',
  minConfidence: 0.8,
});
console.log(result);
```

Try the saved example without an API key: `npx jev-recipes demo instruction-clarity`.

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
  "score": 1.99,
  "level": 2,
  "confidence": 0.83,
  "probabilities": {
    "0": 0.01,
    "1": 0.08,
    "2": 0.83,
    "3": 0.07,
    "4": 0.01
  },
  "clarity": "gappy"
}
```

This saved response illustrates behavior; it is not a model accuracy measurement.

</details>

Related recipes:

- [`query-specificity`](../query-specificity/README.md): Use query-specificity to grade how narrowly a search query pins down what is wanted, rather than how clearly an instruction directs work.
- [`clarify`](../clarify/README.md): Use clarify to list the specific questions a delegate would need answered when the instruction grades below clear.

<!-- END GENERATED: usage -->

## Input

<!-- BEGIN GENERATED: input -->

| Field           | Required | Shape                        |
| --------------- | -------- | ---------------------------- |
| `instruction`   | Yes      | string                       |
| `context`       | No       | string                       |
| `minConfidence` | No       | number; minimum 0; maximum 1 |

This table is generated from the input schema. Additional text, uniqueness, and policy checks are described below and in the shared options.

<!-- END GENERATED: input -->

See [shared options and behavior](../README.md#shared-options-and-behavior) for client configuration, validation, and errors. Types are inferred from this folder's Zod 4 schemas. `context` is optional and is omitted from the request when absent.

## Result

`clarity` is one of `unusable`, `ambiguous`, `gappy`, `clear`, or `precise`, taken from the most likely rubric level. `level` is that level's index from 0 to 4. `score` is Jev's expected value across the rubric and can fall between levels; use it to decide whether to rewrite, ask, or send.

A result is `ready` when `confidence` meets `minConfidence`. Otherwise it is `review` and still carries the graded values. `probabilities` is keyed by level index.

## Measured accuracy

<!-- BEGIN GENERATED: accuracy -->

### Development benchmarks

Latest comparable run per model on the same labeled development cases. Ready accuracy counts only decisions that cleared the review policy. Verify these results on your own data.

| Model        | Date (UTC) | Cases | Accuracy | Ready accuracy | Review rate |
| ------------ | ---------- | ----: | -------: | -------------: | ----------: |
| `jev-1.13.0` | 2026-12-24 |    16 |      69% |           100% |         75% |
| `jev-1.14.0` | 2026-12-24 |    16 |      75% |           100% |         69% |
| `jev-1.16.0` | 2026-12-24 |    16 |      75% |           100% |         44% |

[Compare runs](https://jev-recipes.com/typesafeai-benchmark/) · [How the benchmark works](../../site/benchmark-data/README.md)

### Detailed report

**Current synthetic measurement; experimental.**

Measured on 16 golden cases against `jev-1.13.0`: **69% accurate** overall (contested cases 33%, adversarial cases 75%).

Recorded 2026-12-24 with package 0.9.17, on the **development** split. Recipe fingerprint: `5e332846a912395fd0e8857cc05b86386b6a554257c105f9b022c6627f69ce38`.

Scoring revision: 2.

11/16 cases correct; 4 ready, 12 review, 0 failed. Accuracy among ready cases: 100%.

Latency: p50 65.29 ms, p95 76.58 ms. Usage: 9043 input tokens and 272 output tokens across 16 logical requests.

Labels: author-synthetic (16 cases): AI-authored synthetic boundary cases for jev-recipes; labels have not had independent human review.

These authored cases are not independent human validation. Related variants are correlated; case-level confidence intervals can overstate independent evidence.

95% case-level accuracy interval: 44% to 86%.

| `minConfidence` | Deferred to review | Accuracy of ready results |
| --------------- | ------------------ | ------------------------- |
| 0.5             | 19%                | 85%                       |
| 0.6             | 50%                | 88%                       |
| 0.7             | 63%                | 100%                      |
| 0.8             | 75%                | 100%                      |
| 0.9             | 81%                | 100%                      |
| 0.95            | 88%                | 100%                      |

The lowest threshold reaching 95% accuracy on ready results is 0.65.

See the [full report, including misses](../../evals/results/instruction-clarity.json) and [how to refresh the measurement](../../docs/evaluation.md#refresh-development-results). Accuracy on your own data may differ.

<!-- END GENERATED: accuracy -->

## Reuse and calls

Uses the shared score helper. This folder owns the clarity question, the rubric wording, and the review policy. A live invocation makes one logical Jev request.

## Limits

The grade is taken from the delegate's point of view using only `instruction` and `context`. Knowledge the delegate has that is not written into `context` cannot raise the grade, and knowledge it lacks cannot lower it. The recipe reports how clear the instruction is, not whether the work it asks for is sensible or within the delegate's abilities. To enumerate the open questions behind a low grade, follow up with [`clarify`](../clarify/README.md).

## Example input

[demo.json](demo.json) contains editable input and a hand-authored response. After installing `jev-recipes`, `npx jev-recipes demo instruction-clarity` shows an offline illustration, not an accuracy measurement. Use `npx jev-recipes describe instruction-clarity` to inspect the input and result schemas.
