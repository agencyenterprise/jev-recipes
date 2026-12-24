# Compare Jev versions

The [Jev benchmark page](https://jev-recipes.com/typesafeai-benchmark/) shows how recipe results change between two runs of Jev. This guide explains how to record those runs, how the comparison is made and what it can show.

## Download model results

Read [index.json](https://jev-recipes.com/typesafeai-benchmark/index.json)
to discover the available versions, snapshots and comparison URLs. The
per-model URL such as [jev-1.16.0.json](https://jev-recipes.com/typesafeai-benchmark/jev-1.16.0.json)
points to the newest full catalog run for that version. If a version has
only partial data, pinned runs take priority over historical defaults.
Use the snapshot URL to refer to one specific measurement. Always check
`source`, `scope`, `split`, `packageVersion`, `date` and `scoringRevision`.

Each file includes totals across all cases and a row per recipe with the
experiment fingerprints. Rates are fractions from 0 to 1. Accuracy includes
all cases. Review excludes failed calls. Ready accuracy is `null` when no
case was ready. The `wrongReady` count shows how many incorrect decisions
passed the confidence check. To compare versions fairly, use the pair URLs
from the index, which include only matching experiments.

## Terms used in this guide

| Term                  | Meaning                                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pinned model          | A run that requests an exact Jev version, such as `jev-1.14.0`, and checks that every response came from that version.                                                    |
| Approved model        | A version listed in [evals/lib/models.mjs](../../evals/lib/models.mjs). Only approved versions can be benchmarked.                                                        |
| Snapshot              | One saved record of one pinned model's results on one UTC date. Snapshots are stored in `records/`, one per model per date.                                               |
| Case                  | One test input with its expected answer, taken from a recipe's single-recipe dataset in `evals/<recipe>/cases.jsonl`. A `route-many` batch of tickets counts as one case. |
| Development split     | The cases used for ordinary measurement. The benchmark scores only these. Held-out cases, which are reserved for unbiased checks, are never used.                         |
| Gained                | A case answered incorrectly in the first run and correctly in the second.                                                                                                 |
| Lost                  | A case answered correctly in the first run and incorrectly in the second.                                                                                                 |
| Historical comparison | The original comparison of two provider-default runs, made before pinned models were used. It is kept separate from pinned snapshots.                                     |

A comparison can use two different versions, or the same version on two dates to see whether its answers changed. The site builds every compatible pair of snapshots, in both directions.

## Record a benchmark

Run these commands from the repository root. Each model command stands on its own. To compare versions, record at least two from the same checkout so they use the same recipes and cases.

**Live runs spend API quota.** Set `TYPESAFE_API_KEY` in your environment or the repository's `.env` file. To detect a regression, [check the existing baselines](../../docs/evaluation.md#repository-evaluation) before refreshing them.

```sh
# Install dependencies once in a fresh checkout.
make setup

# Build and validate the single-recipe datasets without model calls.
make build
make validate-evals-offline

# Record one benchmark per model. Run each command independently.
make evals-benchmark-jev-1.13.0
make evals-benchmark-jev-1.14.0
make evals-benchmark-jev-1.16.0

# Refresh the catalog and page dates, format the files and preview the site.
make docs
make format
make site
```

Open the [local benchmark](http://127.0.0.1:4173/typesafeai-benchmark/). **Change models** lists versions in descending order, with pinned runs and historical defaults grouped separately. Choose a baseline and the second list shows compatible runs. Select the other version as the baseline to reverse the comparison. Dates distinguish repeat measurements of the same model.

To go straight to a recipe, open a link such as [the action-scope comparison](http://127.0.0.1:4173/typesafeai-benchmark/?recipe=action-scope). Select a linked count in the **Cases** row to see individual losses, gains and changes in readiness. A case marked _Wrong · Ready_ missed the expected answer and still passed the confidence check.

### What a benchmark updates

A successful run saves the dated snapshot, compressed evidence for each recipe and a regression baseline for that model. Each recipe's README shows development accuracy by model. For example, benchmarking `jev-1.14.0` after `jev-1.13.0` gives you two rows in the guide and a separate baseline for each version.

Benchmarks and `make docs` use the same [guide writer](../../scripts/lib/docs.mjs). A benchmark updates only the measured accuracy section of a recipe guide. Running `make docs` afterwards also refreshes usage examples, input tables, the catalog and website dates. Both commands preserve hand-written sections.

The reference model, currently `jev-1.13.0`, refreshes the default baseline in `evals/baselines/<recipe>.json` and the detailed report in `evals/results/<recipe>.json`. Other models keep separate baselines in `evals/baselines/<model>/<recipe>.json`. A benchmark preserves existing held-out reports and shows their results separately from development scores.

If accuracy drops by more than five percentage points on comparable cases, the benchmark prints a regression warning and saves the new measurement. Use `npm run eval -- route --check --model jev-1.14.0` for a live check that leaves the existing baseline in place.

### Add a new Jev version

Add the version to `approvedModels` in [evals/lib/models.mjs](../../evals/lib/models.mjs), then run `make evals-benchmark-<version>`. The ID must have the form `jev-X.Y.Z`. No Makefile change or recipe list is needed. Adding a version leaves the reference model (`evaluationModel`) in place. Keep older versions in the approved list so that saved snapshots and regression checks remain valid.

### Retry a failed run

If a request fails, run the same command again. It reuses every recipe already completed on that UTC day and retries the rest. A run cannot combine recordings from two UTC dates, so a run that continues past midnight UTC must start again. Once a snapshot exists for a model and date, the command stops before any paid request.

### Add recipes or cases

Keep the existing snapshots. Record each model again on the expanded dataset. A recipe is left out of a comparison when the two snapshots used different cases for it. Share the new files in `records/` together with the updated guides, baselines, reports, supporting evidence and output of `make docs`. Keep `evals/runs/` local.

## How a benchmark is built

1. The [dataset loader](../../evals/lib/harness.mjs) finds every single-recipe dataset and validates all cases before the first request. Only development cases are scored.
2. The [benchmark runner](../../evals/benchmark.mjs) looks for saved evidence from a focused evaluation or a previous attempt under `evals/runs/benchmarks/<model>/<date>/<recipe>/`. A run is reused only if it has no failed cases and matches on UTC date, model, package version, recipe implementation, development cases, scoring revision and the default confidence policy. Any recipe without a match is run live.
3. The [importer](import.mjs) checks that every request named the model and every response came from it. It replays each recording offline and confirms the cases match the public dataset before any guide or baseline changes.
4. The [results writer](../../evals/lib/results.mjs) uses those recordings to update evidence, guides and regression baselines. It saves the snapshot in `records/` and reads it back to verify it. The snapshot stores the model, date, package version, scoring revision, split, fingerprints, per-case outcomes and `route-many` ticket counts. Raw requests and responses stay out of the site.
5. When the site is built, [index.mjs](index.mjs) compares compatible snapshots in both directions. The [benchmark index](https://jev-recipes.com/typesafeai-benchmark/index.json) links to per-model summaries, aggregate comparisons and separate files of changed cases. Opening the page makes no model calls.

Snapshot files are named `pinned-<model>-<date>.json`. The two historical records are `historical-jev-1.13.0.json` and `historical-jev-1.14.0.json`.

## What the comparison counts

Each recipe's outcomes are stored in ascending case ID order. For each case, a snapshot records only whether the answer was correct, whether it was ready, or that the call failed. It contains no case IDs, prompts, answer text, customer records or credentials.

[Case changes](cases.mjs) are calculated from those same outcomes. Each `<comparison>.changes.json` lists only cases that changed correctness or readiness. Each entry includes a one-based position in the original sorted case IDs and both outcomes. The build adds public case IDs only if the current development dataset matches the snapshot fingerprint and case count. Otherwise, the page shows the position alone. The position refers to the sorted snapshot, so it may differ from the line number in `cases.jsonl`.

Two snapshots can be compared only if both are pinned (or both historical) and they share the scoring revision and split. A recipe is included only if both snapshots used the same implementation, dataset, inputs, answer key, confidence policy and number of cases. The page lists the recipes it left out. A pair with no matching recipes is not shown. Each pair has its own set of matching recipes, so check the case count before comparing totals across pairs.

A failed case does not count towards gains, losses or changes in readiness. For `route-many`, the page also shows individual ticket counts at minimum confidence levels of 0.8, 0.9 and 0.95. These come from replaying the recorded scores at each threshold.

The development cases include synthetic labels. These results describe changes on these cases only; they cannot establish accuracy in production.

## Import selected recordings manually

This optional path is for an existing archive or a deliberately limited set of recipes. It creates a chart snapshot only. Use the full `make evals-benchmark-*` commands to update the recipe guides and regression baselines.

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
