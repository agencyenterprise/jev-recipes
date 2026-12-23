# Contributing

jev-recipes is a library of small, typed decisions for JavaScript and TypeScript. Each recipe asks Jev, a decision model served through [TypeSafe's System One API](https://docs.typesafe.ai/introduction), one bounded question and returns a structured result with explicit uncertainty. Applications compose recipes in their own code.

You do not need an API key to contribute. Tests, demos and dataset validation run offline.

## Your first contribution

You can help without adding a recipe. [Ask a usage question](https://github.com/agencyenterprise/jev-recipes/issues/new?template=usage-question.yml) if you are unsure where to start. An issue is useful context, but small corrections do not need one first.

| Change                 | Where to start                                                    | Focused check                                                       |
| ---------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| Explanation or command | Edit the guide that owns it                                       | `npm run format:check` and the affected offline example             |
| Recipe behavior        | Add a regression case under `tests/recipe/`                       | `make test RECIPE=route`, using your recipe ID                      |
| CLI or tooling         | Add a case under `tests/tooling/`                                 | `make build`, then `node --test tests/tooling/<your-file>.test.mjs` |
| Evaluation cases       | [Label a dataset](#add-a-single-recipe-dataset)                   | `make build`, then `make validate-evals-offline`                    |
| Example                | [Example contribution guide](examples/README.md#add-your-project) | The example's documented offline command and focused tests          |
| Website                | [Site guide](site/README.md)                                      | `make docs` after content edits, then `make site`                   |
| New decision           | [Add a recipe](#add-a-recipe)                                     | Generate docs, run the recipe's tests and finish with `make ci`     |

A valid but unexpected model decision is not a software bug. Report it with the [model-decision form](https://github.com/agencyenterprise/jev-recipes/issues/new?template=model-decision.yml), including a sanitized case and the reasoning for the expected answer. You do not need a paid live call to contribute a report or regression case.

### Submit a pull request

1. Fork the repository and create a branch from `main`.
2. [Set up the checkout](#set-up) and keep the change focused. For a regression, make the test demonstrate the problem before changing code. A sanitized [standalone reproduction](examples/reproduction/README.md) is a useful starting point.
3. Run the focused check from the table above. To format only a file you wrote, use `npm exec -- prettier --write path/to/changed-file`. Follow the [documentation instructions](#documentation) for generated output.
4. Run `make ci` before submitting code changes. For a prose-only correction, report the formatting check and any example command you verified.
5. Open a pull request against `main` and fill in the template. Explain the problem, the resulting behavior and any compatibility implications. List only the checks you ran. Keep credentials and private inputs out of the report.

Contributions are accepted under the project's [MIT license](LICENSE).

## Set up

Use Node.js 22.23.4 or newer. From the repository root, run `make setup` once, or run the two `npm ci` commands it wraps if you do not have Make.

Make is optional. Each target is a shortcut for an npm script or Node command; `make help` lists the targets and the [Makefile](Makefile) shows what each one runs. GNU Make 3.81 or newer works. On Windows without Make, run the matching [package script](package.json) directly, for example `npm run ci` for `make ci`.

| Task                                  | Command                       |
| ------------------------------------- | ----------------------------- |
| Install locked development packages   | `make setup`                  |
| Compile the library                   | `make build`                  |
| Clean compiled library output         | `make clean`                  |
| Refresh exports and catalog data      | `make generate`               |
| Refresh code, docs and page dates     | `make docs`                   |
| Format the whole checkout             | `make format`                 |
| Run one recipe's tests                | `make test RECIPE=route`      |
| Run recipe, adapter and tooling tests | `make test`                   |
| Validate datasets without API calls   | `make validate-evals-offline` |
| Build and preview the Astro site      | `make site`                   |
| Check the installable npm archive     | `make pack-check`             |
| Run the full verification pipeline    | `make ci`                     |

`make setup` installs the root dependencies and the standalone support starter's locked dependencies. Run `make build` before commands that consume `dist/`, including dataset validation, [live evaluations](#model-evaluation) and individual tooling tests. `make site` and `make ci` handle their own builds.

`make ci` checks generated files, formatting, types and coverage. It builds the package, runs tooling tests, validates datasets, audits saved evidence and checks the npm archive. It makes no live Jev calls. The tooling tests build the site, which installs Astro under `site/` on first run, so a clean checkout needs registry access.

## Repository structure

```text
recipes/<name>/     Recipe implementation, schemas, metadata, demo and guide
src/                Shared client, decision helpers and generated root exports
catalog/            Metadata search, synchronous descriptions and lazy execution
catalog/generated/  Generated names, metadata, loaders and schema descriptions
cli/                Command-line interface
adapters/           Vercel AI SDK and LangChain.js integrations
evaluation/         Packaged evaluation, replay, comparison and shadow mode
evals/              Repository datasets, runners, baselines, reports and evidence
examples/           Runnable examples, walkthroughs and simulation scenes
site/               Astro site, preview server and benchmark snapshots
docs/               Guides for users and maintainers
scripts/            Generation, scaffolding, verification and packaging
tests/recipe/       Recipe tests and shared helpers
tests/adapters/     Adapter tests with mocked Jev responses
tests/tooling/      Catalog, CLI, generation, evaluation, site and packaging tests
```

Tests remain outside recipe folders. Production builds exclude tests, and package checks reject them in the archive.

## Add a recipe

Keep each recipe focused on one bounded decision. Prefer a direct function and the existing shared helpers.

The project aims to grow toward 1,000 recipes, but only distinct, useful ones count. Before adding one, name its target user, bounded question, minimal input, output, and nearest existing alternative. Explain what new decision it provides. Avoid aliases, domain substitutions, deterministic checks better handled in code, and decisions already covered by composition. Add small reviewed batches based on actual use and missing decisions, not to fill categories.

1. Run `make new RECIPE=my-recipe`. Add `KIND=score` for an ordered rubric, `KIND=gate` for a yes/no question, `KIND=comparison` for two candidates, `KIND=labels` for independent yes/no questions or `KIND=selection` to pick from caller-supplied candidates. The default is `choice`. Replace the starter decision in the five recipe files and `tests/recipe/my-recipe.test.ts`.
2. Define inputs and results in `schema.ts` using Zod. Infer types from those schemas. Keep defaults, instructions, and decision rules in `index.ts`.
3. Export one recipe function, one schema whose name ends in `InputSchema`, and one ending in `ResultSchema` from `index.ts`. Export its public types there too. Keep kebab-case recipe IDs and camelCase functions.
4. Complete `metadata.ts`, `demo.json`, and the author-maintained parts of `README.md`.
5. Add tests for the actual decision rules, confidence boundaries, invalid inputs, and malformed responses. Use the existing helpers where appropriate. Starter tests are not a complete contribution test suite.
6. Run `make docs` to refresh exports, catalog registration, schemas, reference tables and counts. Run `make format` for formatting, then test the recipe with `make test RECIPE=my-recipe`.
7. Add [labeled cases](#add-a-single-recipe-dataset) for the decision before relying on it in production. Run `make ci` and inspect the changes.

### Spec-driven scaffolding

For a JSON spec, use `npm run new -- --spec my-recipe.json`. You can pass more spec files in the same command. The Make target accepts a recipe ID and kind only. Keep spec files local.

See [recipeSpecSchema](scripts/new-recipe.mjs) for the supported fields and [the spec tests](tests/tooling/spec.test.mjs) for working examples. Provide the metadata, required and optional inputs, instruction, demo input and demo probabilities. The decision kind determines the remaining fields.

| Kind         | Decision definition                                                |
| ------------ | ------------------------------------------------------------------ |
| `choice`     | Named `criteria` and an optional `reviewVerdict`                   |
| `gate`       | Yes/no `criteria` and `verdicts`                                   |
| `score`      | Ordered `rubric` and `labelField`                                  |
| `comparison` | Criteria for `first`, `second`, `tie` and `neither`                |
| `labels`     | An instruction and yes/no criteria for each entry in `labels`      |
| `selection`  | A required `candidatesField` containing items with `id` and `text` |

The scaffolder validates the spec and writes the five recipe files and test. Pick a confident demo outcome of at least 0.8. Omitted choice or comparison probabilities default to zero. `readme.limits` accepts a string or an array of sentences. Review the resulting guide and add decision-specific tests.

Do not hand-edit `src/index.ts`, `catalog/generated/`, the exports map in `package.json`, or documentation between generated markers. Generation is deterministic. Running it again without source changes produces no diff.

## Metadata

Keep descriptions concrete enough that a developer can choose between similar recipes.

| Field         | Authoring requirement                                     |
| ------------- | --------------------------------------------------------- |
| `id`          | Unique kebab-case ID matching the folder name             |
| `title`       | Short human-readable title                                |
| `description` | The specific decision and its output                      |
| `category`    | One of the existing catalog categories                    |
| `tags`        | Useful search vocabulary, including common user wording   |
| `useWhen`     | A short situation in which this recipe is useful          |
| `related`     | List of `{ id, reason }` alternatives, which can be empty |
| `limitations` | What the decision does not establish                      |
| `uses`        | IDs of recipes imported at runtime. Omit when none        |

Generation also rejects near-duplicate recipes: two recipes whose title, description, and `useWhen` wording overlap heavily, or that share identical input fields and outcome labels with noticeably similar wording. Sharpen the description toward the specific decision, or merge the recipes. The thresholds live in [scripts/lib/distinct.mjs](scripts/lib/distinct.mjs).

`useWhen` and `related` are required by the authoring checks. They are optional in the public metadata schema to keep older metadata objects valid. References must resolve, dependencies must match imports, and dependency cycles are rejected. Related recipes are navigation links, not execution dependencies.

Import paths, function names, schemas, example input, and counts are derived from source. Do not duplicate them in metadata. The current categories are `retrieval`, `conversation`, `workflow`, `answer-quality`, `support`, `memory`, and `knowledge`; use tags for narrower topics.

The generated catalog also includes tag-driven collections: Agent harness (`harness` tag), Psychology & behavior (`psychology` tag), and Music & sound (`music` tag). Add the tag to a relevant recipe's metadata to include it; keep its existing category. Collection membership does not create another recipe or change import paths. Collections are defined in [scripts/lib/docs.mjs](scripts/lib/docs.mjs).

## Dependencies and behavior

Recipes use shared helpers under `src/` and may call another recipe through its public `index.js` export. Two helpers combine questions into fewer requests:

- `src/fanout.ts` sends a choice question and independent yes/no labels about the same input in one request.
- `src/batch.ts` splits a list of inputs into chunks, runs one request per chunk concurrently, and merges the results.

Prefer these over separate calls when the extra questions share one state, since Jev answers every question in a request in parallel. Declare that reuse in `uses` and explain it in the guide. Recipes and shared helpers must not import the catalog, CLI, or root barrel. Keep side effects in the caller.

Adapters under `adapters/` may import the catalog and recipes, but recipes must not import adapters. `ai` and `@langchain/core` are optional peer dependencies: keep them out of `dependencies`, import them only inside their adapter module, and add a matching development dependency for tests. The package check links the development copies of peer packages into its consumer project, since a consumer supplies them.

Accept `RecipeOptions` for an injected client, model, or abort signal. Validate inputs before inference. When the model is not confident enough, return a review outcome that hands the decision to a person; throw for invalid data or provider failures. Preserve model and usage information.

Catalog searches load metadata. `describeRecipe` reads one generated schema description synchronously. Execution commands such as `run`, `demo`, `evaluate` and `replay` load the selected recipe implementation. Root imports export every recipe. Direct imports load the chosen recipe and its dependencies.

## Readable changes

Write the main function in execution order: validate inputs, prepare the question, request the judgment, apply the review policy, and return the result. Use names that state the operation or fact. Prefer explicit branches and guard clauses over deeply nested expressions. Extract helpers for meaningful reusable operations rather than one-line indirections. If a comment is needed to explain what code does, improve its names and structure first; keep contract rationale in the guide.

Complete each small change with its schemas, runnable example, documentation, and meaningful behavior tests. Keep fixture correctness, recorded replay, and live accuracy separate. When held-out errors influence an edit, move those cases into regression/development evidence and reserve new families before making the next accuracy claim. Preserve weak results and experimental labels.

## Tests and demos

Recipe tests use mocked Jev responses. Generation validates and runs hand-authored demo responses with an injected fixture client. Neither measures live model accuracy. Tests must not load `.env` or use API quota. Live API calls require a separate explicit request.

Each recipe's test file owns its inputs and expected results, independently of packaged demo fixtures. Reuse [shared test helpers](tests/recipe/helpers/) for contracts; add focused cases for behavior specific to a recipe. Cover invalid inputs, malformed responses, provider errors, confidence boundaries, and caller ID mapping where relevant. Avoid reproducing the implementation inside a test helper.

Use `npm run test:watch` while editing or `npm run test:coverage` for coverage reports. [vitest.config.ts](vitest.config.ts) owns the coverage scope and per-file thresholds; the HTML report is written to `coverage/index.html`. Separate tooling tests cover generation, discovery, import boundaries, CLI commands, packaging, and a synthetic 1,000-entry catalog. For research evaluation on real inputs, follow the [evaluator validation guide](docs/ai-alignment-research.md).

Keep API keys, private inputs, `evals/runs/`, package tarballs, `dist/`, `site/dist/`, coverage and `node_modules/` out of contributions. Include the generated source and documentation. A published measurement also needs its sanitized evidence archive.

## Documentation

Put installation instructions in the root README, contributor workflows here, maintainer workflows in the [maintainer guide](docs/maintaining.md), decision behavior beside each recipe and setup beside each example. The [site guide](site/README.md) covers Astro and deployment.

| When you change             | What to maintain                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recipe behavior or metadata | Edit the recipe, its tests, fixture and hand-written guide sections. Review affected evaluation labels.                                                                   |
| A single-recipe dataset     | Edit `evals/<recipe>/cases.jsonl` and validate it after building. See [Model evaluation](#model-evaluation).                                                              |
| An example                  | Update [the example directory](examples/README.md) and [gallery](site/examples-data.mjs) together. Keep simulation code and presentation in the example folder.           |
| A published guide           | Edit its source in `docs/`. [`siteDocs`](scripts/lib/docs.mjs) selects the guides that Astro publishes.                                                                   |
| A benchmark version         | Update the [approved models](evals/lib/models.mjs). Keep prior versions available to read historical snapshots. See the [benchmark guide](site/benchmark-data/README.md). |

Run `make docs` after changing a recipe, published page content, saved report or benchmark snapshot. It reports how many files it updated and breaks down the changes by section, catalog entry, schema and page date. One file can contain several changes. An accuracy section already written by a benchmark only appears in this summary if generation changes it again.

Run `make format` separately before `make ci`. Include the generated files that changed, especially `site/updated.json` when page content changes.

`npm run generate:check` reports stale content without rewriting files. `npm run format:check` checks formatting separately. `make site` checks freshness before building, then serves a local preview. Restart it to see edits.

The first saved evaluation adds the accuracy section to a new recipe guide. No placeholder or accuracy markers are needed when you add cases.

## Model evaluation

A dataset defines the decisions you expect. Offline validation checks the file structure, recipe inputs, expected fields and separation of development and held-out cases. Development cases are used while tuning a recipe; held-out cases are kept aside to measure it honestly afterwards. Measuring accuracy takes a live run against a model.

### Add a single-recipe dataset

The scaffolder leaves labeling to the contributor. Create `evals/<recipe>/cases.jsonl` with one JSON object per line. For example, a `route` case can look like this.

```text
{"id":"duplicate-payment","family":"payment-dispute","split":"development","input":{"request":"I paid twice for one order.","routes":{"billing":"Charges and refunds","technical":"App errors"}},"expected":{"suggestedRoute":"billing"},"rationale":"The customer reports a duplicate charge.","provenance":{"method":"author-synthetic","source":"Fictional example written for this guide."}}
```

- Give each case a unique ID. Keep related variants in one `family` and assign the whole family to either `development` or `held-out`, so near-copies of a test case never leak into tuning. A missing split defaults to `development`.
- Label the underlying decision. Use `suggestedRoute` for routing and dotted paths such as `checks.0.verdict` for individual checks. Leave confidence, review status and actions gated by the confidence threshold out of `expected`.
- Record where the label came from and why it fits. Mark reasonable disagreements with `contested: true` and deliberately misleading cases with `adversarial: true`. Disclose AI-authored labels and their review status.
- Run `make build` and `make validate-evals-offline`. No API key is needed. A valid dataset can still contain a mistaken label.

### Choose a run

Run `make build` first. Live requests require `TYPESAFE_API_KEY` in the environment or `.env` and spend quota.

| Task                                                 | Command                                            |
| ---------------------------------------------------- | -------------------------------------------------- |
| Benchmark every single-recipe dataset with one model | `make evals-benchmark-jev-1.13.0`                  |
| Save one recipe's development results                | `npm run eval -- route`                            |
| Run a recipe without saving                          | `npm run eval -- route --no-write`                 |
| Check a recipe against its default baseline          | `npm run eval -- route --check`                    |
| Check a specific model's baseline                    | `npm run eval -- route --check --model jev-1.14.0` |
| Check featured development baselines                 | `npm run eval -- --featured --check`               |
| Smoke-test the demos with a live model               | `npm run eval:smoke`                               |

For a full run, follow the [benchmark workflow](site/benchmark-data/README.md). Each command saves a dated snapshot, records replayable evidence and updates the model's regression baselines and accuracy in the recipe READMEs. The [reference model](evals/lib/models.mjs) also updates the default baselines and recipe reports. Benchmarks preserve existing held-out reports.

To detect a regression, use `--check` before refreshing the baseline. For a focused run, pass one or more recipe names or `--featured` to `npm run eval`.

After saving results, run `make docs` to refresh the catalog and page dates. Include the supporting `evals/evidence/<recipe>/development-<run-id>/run.json.gz` with each new development report. Use `npm run eval:audit` after building for an offline evidence audit.

See the [evaluation guide](docs/evaluation.md#repository-evaluation) for regression checks, failure handling and held-out policies. The separate [support-routing workflow](evals/support-routing/README.md) compares application strategies using its own case format.

## Share an application

Built a project with Jev? Contribute a runnable example or a walkthrough of your deployed app under `examples/<project-name>/`. The [example contribution guide](examples/README.md#add-your-project) explains what to include. Hosting and ongoing app maintenance stay with the project author.

Use the [integration issue form](https://github.com/agencyenterprise/jev-recipes/issues/new?template=share-integration.yml) to share a public app or source example. Include the imported recipes, observed package version, and relationship to this project. Describe review and failure behavior; do not post credentials or private inputs. Keep claims tied to observed behavior or supplied source, and distinguish offline tests from live model quality.

The [coding-assistant guide](docs/coding-assistants.md) describes the repository skill for AI coding assistants; it is separate from the npm package.

## Maintainers

Releasing and consumer compatibility checks are covered in the [maintainer guide](docs/maintaining.md).
