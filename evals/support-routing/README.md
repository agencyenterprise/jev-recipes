# Compare support routing strategies

This evaluator asks a narrow question: when a support message arrives, how well do three routing strategies choose the right queue? It measures the single-message routing step of the [support conversation starter](../../examples/support-routing/README.md), as implemented in [workflow.mjs](../../examples/support-routing/workflow.mjs). The starter's follow-up question loop is not measured here. The repository's single-recipe evaluations, described in the [evaluation guide](../../docs/evaluation.md), use a separate runner and case format.

All results are **experimental**. The cases and their expected answers were written by an AI model and have not been reviewed by an independent person.

## Terms used in this guide

| Term                          | Meaning                                                                                                                                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Strategy                      | One way of choosing a queue. The report names them `rules`, `primary` and `cascade`.                                                                                                                      |
| Keyword rules (`rules`)       | The baseline: a fixed list of keywords per queue. A message is routed only when the keywords of exactly one queue match. A baseline is a simple reference method that other strategies should outperform. |
| Jev alone (`primary`)         | The [`route`](../../recipes/route/README.md) recipe with a confidence threshold of 0.8.                                                                                                                   |
| Jev with fallback (`cascade`) | The same Jev response, plus one call to a second model when Jev is uncertain.                                                                                                                             |
| Fallback                      | The call to the second model. It is **eligible** only when Jev returns `review` but still suggests a queue. It is not used when Jev is confident (`ready`) or when Jev suggests no queue.                 |
| Case                          | One support message, the queues offered for it, and the expected answer: a queue, or `null` when a person should review it.                                                                               |
| Family                        | A group of closely related cases. All cases in a family belong to the same split, so similar wording cannot appear on both sides.                                                                         |
| Development split             | The cases used while building and checking the evaluator and its policy.                                                                                                                                  |
| Held-out split                | Cases kept aside until the policy is fixed. They test whether results carry over to unseen messages.                                                                                                      |
| Archive                       | The directory a run writes, containing every request, response and result needed to check or replay it.                                                                                                   |
| Replay                        | Recomputing a report from an archive without any new model calls.                                                                                                                                         |

## Recorded result

The [2026-09-27 comparison](evidence/2026-09-27/README.md) made **zero fallback calls** in either split. Jev never returned an uncertain answer with a suggested queue, so the two Jev strategies produced identical results. This comparison therefore provides no evidence about whether the fallback improves accuracy. Two separate smoke checks, recorded in the same folder, confirmed only that the fallback request and response format work.

Those archives predate the current archive format and cannot be replayed. Read their JSON files directly. The evidence page lists the numbers, latencies and token counts.

## Cases and labels

[workflow-cases.jsonl](workflow-cases.jsonl) contains 48 cases. Each record holds the message, the queues offered, the expected queue (or `null` for review), the reason for that label, its provenance and its split. Each split has 24 cases. By expected answer, each split has six billing, six account, six technical and six review cases. No family appears in both splits. The held-out cases were written before any live evaluation, but they come from the same author as the development cases and are few in number. They cannot show how the strategies would perform on real customer traffic.

The labels follow one policy:

- A message requires review when it fits no queue, lacks the information needed to choose, or contains independent requests for different queues.
- A single request that includes background context or quoted instructions is routed by the actual request.

These labels record the author's judgment, not actual customer outcomes.

The [CLINC150 dataset description](https://github.com/clinc/oos-eval) and its [CC BY 3.0 license](https://github.com/clinc/oos-eval/blob/master/LICENSE) were examined on 2026-09-27. CLINC150 labels each crowd-sourced message with a single intent. Those labels do not match this queue set or this review policy for mixed requests. No CLINC150 data is used, and these authored cases are not presented as a public benchmark.

## Fixed policy

[policy.json](policy.json) sets every choice that could affect the result. It is fixed before any live call. A held-out run refuses to proceed if the policy differs from the one in the development archive.

| Setting               | Value                                                            |
| --------------------- | ---------------------------------------------------------------- |
| `minConfidence`       | `0.8`, the Jev confidence required for a `ready` result          |
| `primaryModel`        | `typesafe-ai/jev`, called through Vercel AI Gateway              |
| `fallbackModel`       | `google/gemini-2.5-flash-lite`, called through Vercel AI Gateway |
| `fallbackEligibility` | `low-confidence-suggestion-only`                                 |
| `rules`               | The keyword lists for `billing`, `account` and `technical`       |

Jev is called once per case, and both Jev strategies use that same response. The fallback model receives the same message and queues. It does not see the expected label or Jev's answer. Because the fallback runs only after an uncertain answer, it cannot correct a Jev answer that is confident but wrong.

## Run the comparison

Work from the repository root. Run `make setup` once to install dependencies, then `make build`, because the runner imports the built package. This workflow has its own runner, `evals/support-routing/run.mjs`. The [model benchmarks](../../site/benchmark-data/README.md) cover only single-recipe datasets and skip this workflow.

Each run writes a new archive to the directory given by `--out`. That directory must not already exist.

### Check the pipeline offline

Without `--live`, the runner replaces both models with fixtures, which are local stand-ins that need no API key. The Jev fixture applies the keyword rules and reports a fixed confidence of 0.6, below the 0.8 threshold. The fallback fixture also applies the keyword rules. Neither fixture reads the expected labels. These runs test the evaluator itself and say nothing about model quality.

1. Run the development split:

   ```sh
   node evals/support-routing/run.mjs --out evals/runs/support-fixture-development
   ```

2. Run the held-out split. It requires the development archive from step 1 and checks that nothing has changed since:

   ```sh
   node evals/support-routing/run.mjs --split held-out --development evals/runs/support-fixture-development --out evals/runs/support-fixture-held-out
   ```

3. Replay the held-out archive without model calls:

   ```sh
   node evals/support-routing/run.mjs --replay evals/runs/support-fixture-held-out
   ```

### Run a live comparison

Live runs call both models through Vercel AI Gateway, so they need `VERCEL_GATEWAY_API_KEY` or `AI_GATEWAY_API_KEY` in the root `.env` file. They do not use `TYPESAFE_API_KEY`. The two `--live` commands use provider quota. The replay command uses only the saved responses.

```sh
node --env-file=.env evals/support-routing/run.mjs --live --out evals/runs/support-live-development
node --env-file=.env evals/support-routing/run.mjs --live --split held-out --development evals/runs/support-live-development --out evals/runs/support-live-held-out
node evals/support-routing/run.mjs --replay evals/runs/support-live-held-out
```

The first recorded comparison used no live tuning: the policy was not adjusted after seeing live results. Once the held-out results have been inspected, those cases can no longer support a new held-out claim for a changed policy. Use new case families for later decisions.

### Check the fallback connection

The fallback rarely runs on its own, so a separate smoke check forces it. It uses a low-confidence Jev fixture and a live fallback call for two fixed messages. Its results are not part of the comparison.

```sh
node --env-file=.env evals/support-routing/smoke-fallback.mjs --live --out evals/runs/support-fallback-smoke
```

### Command options

| Option                      | Effect                                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `--out <directory>`         | Write a new archive. Required unless `--replay` is given.                                                             |
| `--live`                    | Call the real models. Without it, the run uses fixtures.                                                              |
| `--split held-out`          | Evaluate the held-out cases. The default is `development`.                                                            |
| `--development <directory>` | The completed development archive. Required for a held-out run.                                                       |
| `--replay <directory>`      | Rebuild the report from an archive with no model calls. Cannot be combined with `--live`.                             |
| `--policy <file>`           | Use another policy file instead of `policy.json`. During replay, this tests a changed policy against saved responses. |

## Safeguards against invalid comparisons

A held-out run stops before making any calls if the policy, the cases, the mode (fixture or live) or the workflow code differs from the development archive.

A replay stops if any of the following has happened:

- the workflow code changed since the recording;
- the archive was modified, according to its checksum;
- the primary model in the policy changed;
- the policy changed for a held-out archive, which would amount to tuning on held-out data;
- the new policy makes a case eligible for a fallback response that was never recorded.

The `compareWorkflowRuns` function in [benchmark.mjs](benchmark.mjs) compares two runs only if they share the same cases, split, workflow code and policy.

The reports show the model names that were requested and returned, and the run dates. A model alias such as `typesafe-ai/jev` does not prove that the same underlying model answered every request.

## Read the report

The runner prints a JSON report. It contains one summary per strategy under `strategies`, the same summaries per expected queue under `groups`, and the cases where the fallback changed the outcome under `changed`.

| Field                               | Meaning                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `correctReady`                      | Ready answers that chose the expected queue                                                                  |
| `wrongReady` (also `wrong`)         | Ready answers that chose the wrong queue                                                                     |
| `correctReview`                     | Review answers for cases that require review, excluding failures                                             |
| `correct`                           | `correctReady` plus `correctReview`                                                                          |
| `unresolved`                        | Review answers that did not count as correct review                                                          |
| `failed`                            | Cases where a model call failed. These are also counted as review, never as correct review.                  |
| `coverage`                          | The share of cases answered `ready`                                                                          |
| `readyAccuracy`                     | The share of ready answers that were correct                                                                 |
| `inappropriateRouting`              | Ready answers for cases that require review, out of `requiredReviewCases`                                    |
| `fallbackCalls`, `fallbackFailures` | How often the fallback ran and failed                                                                        |
| `usage`                             | Total input and output tokens, or `null` if any count is missing                                             |
| `latencyMs`                         | Median (p50) and 95th-percentile (p95) duration per case                                                     |
| `cost`                              | `0` for rules. `null` for the model strategies, because the responses do not show the price actually billed. |
| `models`                            | Model names returned by the providers                                                                        |

For every strategy, `correct + wrong + unresolved` equals the number of cases.

Each case's duration is the recorded Jev evaluation time plus any fallback time. It excludes browser time, queueing and unrelated requests. The rules strategy has no measured duration (`latencyMs` is `null`) and uses no provider tokens. The report makes no claim about cost savings.

## What an archive contains

A completed archive holds:

- the fixed policy and all 48 cases from both splits;
- hashes of the workflow code and the dataset;
- the primary evaluation archive with every Jev request and response;
- the raw text of each fallback request and response;
- one checkpoint file per case;
- the report and an integrity checksum.

Only completed archives can be replayed. An interrupted run keeps the checkpoints it wrote, but it cannot be replayed or compared. The checksum detects accidental changes, not deliberate tampering. API keys are not stored in the recorded requests. Even so, use only non-sensitive messages and read the provider responses before you share an archive.

## Acceptance criteria and limits

The evaluator's behavior is accepted when tests cover these paths: ready, review, fallback, malformed response, error, cancellation, archive integrity and replay. A live run is accepted when it retains every response and reports failures explicitly. No accuracy threshold is set after the results are seen.

This comparison gives no recipe a new quality rating. A claim that the fallback improves quality or cost would need new representative cases, labels checked by an independent person, and an agreed rule, set in advance, for trading quality against coverage and latency.

## Ownership

Repository maintainers own this evaluator. The [support conversation starter](../../examples/support-routing/README.md) and its [web app](../../examples/support-routing/web/README.md) use the same routing code that this evaluator measures.
