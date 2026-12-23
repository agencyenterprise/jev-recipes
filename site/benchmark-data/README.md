# Compare Jev versions

The [Jev benchmark page](https://jev-recipes.com/typesafeai-benchmark/) shows how recipe results change between two runs of Jev. This guide explains how to record those runs, how the comparison is made and what it can show.

## Terms used in this guide

| Term | Meaning |
| --- | --- |
| Pinned model | A run that requests an exact Jev version, such as `jev-1.14.0`, and checks that every response came from that version. |
| Approved model | A version listed in [evals/lib/models.mjs](../../evals/lib/models.mjs). Only approved versions can be benchmarked. |
| Snapshot | One saved record of one pinned model's results on one UTC date. Snapshots are stored in `records/`, one per model per date. |
| Case | One test input with its expected answer, taken from a recipe's single-recipe dataset in `evals/<recipe>/cases.jsonl`. A `route-many` batch of tickets counts as one case. |
| Development split | The cases used for ordinary measurement. The benchmark scores only these. Held-out cases, which are reserved for unbiased checks, are never used. |
| Gained | A case answered incorrectly in the first run and correctly in the second. |
| Lost | A case answered correctly in the first run and incorrectly in the second. |
| Historical comparison | The original comparison of two provider-default runs, made before pinned models were used. It is kept separate from pinned snapshots. |

A comparison can use two different versions, or the same version on two dates to see whether its answers changed. The site builds every compatible pair of snapshots, in both directions.

## Record a benchmark

Each benchmark command records one model and stands on its own. To compare versions, record at least two versions from the same checkout, so that both use the same recipes and cases.

1. From the repository root, run `make setup` once in a fresh checkout.
2. Build the library and check every single-recipe dataset without API calls:

   ```sh
   make build
   make validate-evals-offline
   ```

3. Optionally, run the standard live evaluation. It refreshes the regression baselines, published reports and recipe guides. A benchmark of the same model on the same UTC day can reuse these results instead of calling the model again.

   ```sh
   make evals
   ```

4. Record one snapshot per model. Name the exact approved version in the target:

   ```sh
   make evals-benchmark-jev-1.13.0
   make evals-benchmark-jev-1.14.0
   make evals-benchmark-jev-1.16.0
   ```

5. Refresh the page dates, then build the site and open a local preview:

   ```sh
   make docs
   make site
   ```

Live runs send requests to TypeSafe, use API quota and need `TYPESAFE_API_KEY`. A benchmark on its own leaves the recipe guides, published reports and regression baselines unchanged.

### Add a new Jev version

Add the version to `approvedModels` in [evals/lib/models.mjs](../../evals/lib/models.mjs), then run `make evals-benchmark-<version>`. The ID must have the form `jev-X.Y.Z`. No Makefile change or recipe list is needed. Adding a version does not change `evaluationModel`, the model that `make evals` uses. Keep older versions in the approved list. A pinned snapshot whose model is no longer approved fails validation, and the site build stops.

### Retry a failed run

If a request fails, run the same command again. It reuses every recipe already completed on that UTC day and retries the rest. A run cannot combine recordings from two UTC dates, so a run that continues past midnight UTC must start again. Once a snapshot exists for a model and date, the command stops before any paid request.

### Add recipes or cases

Keep the existing snapshots. Record each model again on the expanded dataset. A recipe is left out of a comparison when the two snapshots used different cases for it. When you share the updated site, include the new files in `records/` and the output of `make docs`. Keep `evals/runs/` local; it is not committed.

## How a benchmark is built

1. The [dataset loader](../../evals/lib/harness.mjs) finds every single-recipe dataset and validates all cases before the first request. Only development cases are scored. The workflow dataset in `evals/support-routing/` is not included.
2. The [benchmark runner](../../evals/benchmark.mjs) looks for an existing successful live run for each recipe. It checks the evidence saved by `make evals` first, then `evals/runs/benchmarks/<model>/<date>/<recipe>/`. A run is reused only if it has no failed cases and matches on UTC date, model, package version, recipe implementation, development cases, scoring revision and the default confidence policy. Any recipe without a match is run live.
3. The [importer](import.mjs) checks that every request named the model and every response came from it. It replays each recording offline, confirms the cases match the public dataset, writes the snapshot to `records/` and reads it back to verify it. A snapshot stores the model, date, package version, scoring revision, split, fingerprints, per-case outcomes and `route-many` ticket counts. Raw requests and responses are not copied to the site.
4. When the site is built, [index.mjs](index.mjs) pairs every compatible pair of snapshots in both directions. For example, after recording 1.13.0 and 1.14.0, either can be chosen as the starting version on `/typesafeai-benchmark/`. Only aggregate JSON files are written to `site/dist`. Opening the page makes no model calls.

Snapshot files are named `pinned-<model>-<date>.json`. The two historical records are `historical-jev-1.13.0.json` and `historical-jev-1.14.0.json`.

## What the comparison counts

Each recipe's outcomes are stored in ascending case ID order. For each case, a snapshot records only whether the answer was correct, whether it was ready, or that the call failed. It contains no case IDs, prompts, answer text, customer records or credentials.

Two snapshots can be compared only if both are pinned (or both historical) and they share the scoring revision and split. A recipe is included only if both snapshots used the same implementation, dataset, inputs, answer key, confidence policy and number of cases. The page lists the recipes it left out. A pair with no matching recipes is not shown. Each pair has its own set of matching recipes, so check the case count before comparing totals across pairs.

A failed case does not count towards gains, losses or changes in readiness. For `route-many`, the page also shows individual ticket counts at minimum confidence levels of 0.8, 0.9 and 0.95. These come from replaying the recorded scores at each threshold.

The development cases include synthetic labels. These results describe changes on these cases only; they cannot establish accuracy in production.

## Import selected recordings manually

This optional path is for an existing archive or a deliberately limited set of recipes. The `make evals-benchmark-*` commands already import their results.

1. Record the chosen recipes with one model. This live command records two recipes without saving a snapshot and, on success, prints a batch ID:

   ```sh
   npm run eval -- --benchmark-model jev-1.13.0 action-scope task-dependency
   ```

   A batch ID is the timestamp shared by the archive directories from one `--benchmark-model` run under `evals/runs/`. Only `--concurrency` can be combined with `--benchmark-model`.

2. Set `BATCH` to the printed ID, then save the snapshot and verify it:

   ```sh
   node site/benchmark-data/import.mjs --batch "$BATCH"
   node site/benchmark-data/import.mjs --batch "$BATCH" --check
   ```

This snapshot takes the same place as a full benchmark for that model and date, so a full benchmark cannot be saved for that day afterwards. For older recordings, use a timestamp prefix that selects exactly one archive per recipe. Use `--runs <directory>` if the archives are not in `evals/runs/`.

## Verify the historical comparison

The two provider-default runs, from 2026-10-04 and 2026-12-23, are kept separate from pinned snapshots. Those runs requested no explicit version; the service answered with `jev-1.13.0` and `jev-1.14.0` respectively. The package version also changed between them (0.9.12 and 0.9.17), so the comparison cannot isolate the effect of the model. The original aggregate file in `snapshots/` is kept as a reference for verification and is no longer read by the site.

Maintainers who have the original recordings in `evals/runs/` can check both historical records and their comparison without writing any files:

```sh
node site/benchmark-data/import.mjs --before 179114 --after 179804 --check
```
