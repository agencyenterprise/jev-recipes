# Gateway validation: September 27, 2026

This page records a single live evaluation of five recipes, run on September 27, 2026, through Vercel AI Gateway. It explains what that run tested, what it found and how to inspect its saved responses. The results are historical. They do not describe the current recipe versions, and they do not measure accuracy on your data. To measure a recipe yourself, follow the [evaluation guide](evaluation.md).

**Vercel AI Gateway** is a Vercel service that forwards model requests to providers and handles billing. It offers an endpoint that accepts TypeSafe's System One request format, so a recipe can reach Jev through Gateway instead of calling TypeSafe directly. The [integration guide](integrations.md#vercel-ai-gateway) explains how to configure it.

## What the run established

| Question                                          | Finding                                                                                                                                                                                      |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Do recipes work through Gateway?                  | Yes. Live calls used the real TypeSafe SDK and Gateway's TypeSafe-compatible endpoint. Responses of all three answer types (Choice, Score and Noul) parsed successfully.                      |
| Which model answered?                             | Requests and responses both named `typesafe-ai/jev`. This is an alias. It does not show which backend version answered, or which BYOK (bring-your-own-key) credential Vercel used, if any. |
| Was direct TypeSafe access tested live?           | No. In this run the direct connection was checked only by offline tests.                                                                                                                     |
| Were the five recipes accurate on held-out cases? | Two recipes met their acceptance policy on synthetic cases. The other three remain experimental. See the tables below.                                                                     |

## Terms used on this page

| Term              | Meaning                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Development cases | Labeled cases used to tune prompts and choose the confidence threshold.                                                    |
| Held-out cases    | Labeled cases kept unseen until the threshold was fixed, then evaluated once with that frozen policy.                      |
| Ready / review    | A `ready` result met the confidence threshold. A `review` result did not, and an application would pass it to a person.   |
| Correct overall   | Cases whose decision matched the label, whether ready or review. Failed calls count as incorrect.                         |
| Ready accuracy    | The share of `ready` results that matched the label.                                                                       |
| Review rate       | The share of completed cases that returned `review`.                                                                       |
| Provider failure  | A call that returned an error instead of a response, such as a connection error.                                           |
| Synthetic cases   | Cases written for testing rather than collected from real use. Here they were AI-authored and not independently reviewed. |

## Held-out results

All five recipes used a confidence threshold of 0.8. The threshold was selected on development cases before the held-out cases were evaluated.

| Recipe             | Cases | Correct overall | Ready | Ready accuracy | Review rate | Status                            |
| ------------------ | ----: | --------------: | ----: | -------------: | ----------: | --------------------------------- |
| action-effects     |    40 |              40 |    20 |           100% |         50% | Met on these synthetic cases      |
| completion-gate    |    40 |              40 |    30 |           100% |         25% | Met on these synthetic cases      |
| context-prune      |    20 |              20 |    11 |           100% |         45% | Experimental: too few ready cases |
| text-block-role    |   189 |             155 |   136 |          90.4% |       28.0% | Experimental                      |
| paragraph-boundary |   167 |             155 |    82 |          98.8% |       50.9% | Experimental                      |

The runs in this table had no provider failures. The first held-out attempt for `context-prune` had seven connection errors. It was rerun with the identical dataset, prompt and policy, and the table reports the rerun. Both archives are retained.

### Synthetic-case recipes

`action-effects`, `completion-gate` and `context-prune` were evaluated on synthetic cases. Cases inspected during earlier work were moved to the development split, and new case families were written for the held-out split. These families follow correlated templates, so their cases are not fully independent. Their labels were AI-authored without independent review.

Each of these recipes has the same acceptance policy: at least 20 ready cases, at least 95% ready accuracy and no provider failures. `action-effects` and `completion-gate` met it. `context-prune` returned only 11 ready cases and remains experimental.

The held-out sets differ from those of the original evaluation. The percentages therefore do not show a controlled before-and-after improvement, and they do not establish production reliability.

### Document recipes

`text-block-role` labels a block of extracted text by its role, such as heading, body or code. `paragraph-boundary` decides whether two adjacent text fragments belong to the same paragraph (`continue`) or not (`separate`). Their labels derive from pinned public Markdown documentation and documented transformations, also without independent review.

The historical `paragraph-boundary` run used 167 held-out cases. Two boilerplate examples in it repeated development inputs from other source documents. The current dataset excludes these two from future held-out runs, which leaves 165. The counts in the table above are unchanged.

## Document recipe limits

Each document recipe has 21 held-out source documents.

**text-block-role.** The corpus contains only three of the eight substantive roles: heading, body and code. List item, table, caption, formula and other have no labeled cases. Macro-F1, the unweighted mean of the per-role F1 scores, is 0.300 across all eight roles, because each unsupported role counts as zero. The 95% document-bootstrap interval for ready precision runs from 87.2% to 93.9%. A **document bootstrap** resamples whole source documents rather than individual cases, because cases from the same document are related.

**paragraph-boundary.** The recipe accepted 81 joins (confident `continue` decisions) across 21 documents, and all 81 matched the labels. Of the labeled continuations, 96.4% were accepted as ready joins. The bootstrap interval for join precision is degenerate at 100% because every observed accepted join was correct. This describes the sample. It is not a guarantee for unseen documents. One confident `separate` decision was incorrect, which explains the ready accuracy of 98.8%.

**Comparison with rules.** Frozen syntax and punctuation rules reached 92.6% overall accuracy for block roles and 97.6% for boundaries. The model reached 82.0% and 92.8%. Neither recipe improved on these baselines. For this corpus, prefer reliable source markup and deterministic rules. These measurements do not show whether a model helps with degraded extraction, PDFs or OCR output.

## Promotion criteria

A document recipe can lose its experimental status only if it meets every criterion below. The criteria were declared before the held-out results were seen and were not relaxed afterwards.

**text-block-role**

| Criterion                                           | Required   | Observed                       | Met |
| --------------------------------------------------- | ---------- | ------------------------------ | --- |
| Ready accuracy                                      | ≥ 95%      | 90.4%                          | No  |
| Lower bound of the 95% bootstrap precision interval | ≥ 90%      | 87.2%                          | No  |
| Macro-F1 across all eight roles                     | ≥ 0.90     | 0.300                          | No  |
| Ready coverage (share of cases returned as ready)   | ≥ 70%      | 72.0%                          | Yes |
| Held-out cases for each substantive role            | ≥ 30       | 63 for three roles, 0 for five | No  |
| Provider failures                                   | 0          | 0                              | Yes |
| Improvement over the rule baseline                  | Above zero | −16.4 to −4.2 points           | No  |

**paragraph-boundary**

| Criterion                                           | Required   | Observed             | Met |
| --------------------------------------------------- | ---------- | -------------------- | --- |
| Accepted-join precision                             | ≥ 98%      | 100%                 | Yes |
| Lower bound of the 95% bootstrap precision interval | ≥ 95%      | 100% (degenerate)    | Yes |
| Accepted-continuation recall                        | ≥ 80%      | 96.4%                | Yes |
| Review rate                                         | ≤ 30%      | 50.9%                | No  |
| Accepted joins                                      | ≥ 200      | 81                   | No  |
| Documents with accepted joins                       | ≥ 100      | 21                   | No  |
| Provider failures                                   | 0          | 0                    | Yes |
| Improvement over the rule baseline                  | Above zero | −10.1 to 0 points    | No  |

The improvement row gives the 95% document-bootstrap interval for the model's accuracy minus the baseline's accuracy. The criterion requires the lower end of that interval to be above zero.

The checks are implemented in [acceptance.mjs](../evals/lib/acceptance.mjs). The metrics, baselines and intervals are computed in [ingestion-metrics.mjs](../evals/lib/ingestion-metrics.mjs), and [save-gateway-evidence.mjs](../evals/save-gateway-evidence.mjs) applied both to this run. Any new promotion claim requires fresh held-out documents that were not used during prompt development.

## Inspect the saved responses

Every response from this study is kept in the repository as a compressed archive at `evals/evidence/<recipe>/<split>-<runId>/run.json.gz`. Each held-out archive names the development run that set its threshold in `policy.selectedOn.runId`.

| Recipe             | Held-out archive                                                                                                              | Development archive that set the threshold         |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| action-effects     | `held-out-8e9eb8e2-16b8-422b-8e59-5ed4b2c05d94`                                                                               | `development-5e6a8dda-1b5b-4303-b7aa-67094d4dafe2` |
| completion-gate    | `held-out-286d6ef3-171f-42b8-80ed-7144fa86a06b`                                                                               | `development-7d00449d-b343-4833-9d77-2d8da3c3ce4e` |
| context-prune      | `held-out-284b93ff-859d-4bcc-bd08-b924304510be` (rerun) and `held-out-0b28abd4-267c-4f5e-9ec5-4b3ffd68f5f3` (first attempt) | `development-2d3b8807-c465-4166-877e-4e1bfdcb4979` |
| text-block-role    | `held-out-cc47e826-1eb4-4db7-8931-b4387bb7f866`                                                                               | `development-3ee4a404-13b0-4a60-9d52-35281782dae8` |
| paragraph-boundary | `held-out-e243b03f-ce07-4829-a164-68d859dbe85c`                                                                               | `development-0f417565-224c-4e07-86d5-f80e27bffc8e` |

The single-case live checks of `route` (Choice answers) and `model-route` (Choice and Score answers) are in `evals/evidence/route/development-bb2a43c9-1aba-4ec2-9be8-05a61286b435/` and `evals/evidence/model-route/development-a02d54ee-144c-46e9-9ada-e219570b62af/`. For `context-prune`, read `run.report.failed` in each archive to tell the first attempt (7 failures) from the rerun (0 failures). Directories named only `held-out`, without a run ID, hold a separate run with the model `jev-1.13.0` and are not part of this study.

The summaries in `evals/results/` are replaced when new runs are published. They can describe a different model or split, so use the archives above for this study.

These archives use archive format 1 and an earlier scoring revision. The current evaluator does not replay or migrate them, but you can read them directly. The following example prints the report and per-case rows of the `action-effects` held-out run without making a provider request. Save it as an `.mjs` file and run it from the repository root.

```js
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const bytes = await readFile(
  './evals/evidence/action-effects/held-out-8e9eb8e2-16b8-422b-8e59-5ed4b2c05d94/run.json.gz',
);
const run = JSON.parse(gunzipSync(bytes).toString('utf8'));
console.log(run.report, run.rows);
```

The source corpus for the document recipes is in `evals/sources/node-v22.20.0/`. It holds the pinned Node.js v22.20.0 Markdown files, their license and a manifest with the source URL and SHA-256 hash of each file. Label provenance and the document split are recorded in the `dataset.json` and `cases.jsonl` files under `evals/text-block-role/` and `evals/paragraph-boundary/`.

## Run a new Gateway evaluation

The [Gateway evaluation section](evaluation.md#gateway-evaluation) of the evaluation guide gives the live commands. They make paid calls and need a Vercel AI Gateway key.

Offline recipe fixtures, transport tests and installed-package tests check that the software behaves as specified. They do not measure model accuracy.
