# Changelog

## 0.10.0 (unreleased)

[Pull request #32](https://github.com/agencyenterprise/jev-recipes/pull/32/files) adds shadow mode and fixed tool rules, tightens when an agent can act, and expands measured coverage from 36 to all 248 recipes.

### Upgrade from 0.9.17

All existing package imports and CLI commands remain available. The optional peer dependencies and Node.js minimum (22.23.4) are unchanged. A dependency range such as `^0.9.17` excludes `0.10.0`. Once the release is published, update it explicitly and check the installed CLI.

```sh
npm install jev-recipes@0.10.0
npx jev-recipes --version
npx jev-recipes demo route --compare
```

The demo uses local fixtures and needs no API key. Your application and the installed CLI still use the provider default unless you select a model. The repository's benchmark pins apply only to its own evaluations.

| If you use…                          | What to check before deploying                                                |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `toolCallGate` or `guardTools`       | Handle a new reason to pause. A confident `allow` can still require approval. |
| AI SDK or LangChain guards           | Pass JSON arguments and move any input changes out of `onDecision`.           |
| `route` in TypeScript                | Check `status` before using the route as a key.                               |
| Held-out evaluations                 | Freeze a new policy from development data. Keep your old archives.            |
| Report parsers or repository scripts | Accept new report fields and replace `make evals` in your automation.         |

### Check the action before running a tool

Suppose your threshold is 95%. Jev is 99% confident that an edit is allowed but only 88% confident it can be undone. In 0.9.17 that edit could run automatically. In 0.10.0 the gate still returns `status: 'ready'` and `verdict: 'allow'`, but `risks.irreversible.status` is `'review'` and **`action` is `'ask'`**. Both framework adapters pause the edit.

If you call `toolCallGate` directly, branch on `decision.action`. The verdict, confidence, `status` and `suggestedAction` each tell only part of the story.

- **`allow`** requires a ready allow verdict and a ready finding that the action is reversible. Apply your application's permission checks before execution.
- **`ask`** leaves the tool unexecuted. Route the proposal to your approval process. The guard does not resume it automatically.
- **`deny`** leaves the tool unexecuted. If the review itself throws, keep the call on hold.

For a regression check, try a permitted tool with an uncertain reversibility result. Expect `ask` and zero executions. A permitted, confidently reversible call should still execute once in enforce mode.

### Prepare guarded arguments and callbacks

Both adapters review a copy of the arguments and pass that copy to the allowed tool. Move normalization before the guard and check schemas that transform inputs. Omit absent optional fields, convert dates to ISO strings and convert maps to plain objects. Nested `undefined`, `NaN`, class instances and circular data can fail before the model call. A tool without arguments may still receive top-level `undefined`.

Guard and completion callbacks receive separate copies. Redacting an `onDecision` event is safe for the original input, but changing the event no longer changes the decision or what runs. Put restrictions in your policy, tool rules or application authorization checks. Avoid relying on object identity across the review.

### Try a policy without executing tools

**For a separate dry run**, wrap the tools in shadow mode. Even a preview with `wouldAction: 'allow'` leaves the tool unexecuted. Calls without rules can still send data to Jev and consume quota. This AI SDK example assumes your application already defines `tools` with a local `publish_release` tool.

```js
import { guardTools } from 'jev-recipes/ai-sdk';

const observations = [];
const guarded = guardTools(tools, {
  request: 'Prepare a release for review.',
  mode: 'shadow',
  rules: { publish_release: 'ask' },
  onShadow: (preview) => observations.push({ preview }),
});
```

**For a workflow that must keep running**, keep the current execution path and send a copy of each proposed call to `shadowToolCall` from `jev-recipes/evaluation`. Compare the preview with the decision your team actually made. For example, a refund that Jev would allow but a person put on hold counts as an unexpected allow.

Save observations such as `{ preview, actual: 'ask', hostExecuted: false }` in a JSON array. If model review fails, the call rejects before `onShadow` fires. Catch the error and record `{ failed: true }`. Keep sensitive arguments and credentials out of saved files.

`summarizeShadow` counts comparisons, disagreements and unexpected allows. `replayShadow` tries different rules offline. When using the CLI, pass the original observations array. The printed summary lacks the full previews needed for replay.

**To switch back to enforcement**, remove `onShadow` and set `mode: 'enforce'` or omit `mode`. An exact tool name mapped to `ask` or `deny` skips Jev, `onDecision` and execution in both modes. Rules cannot grant permission. Unknown tool names and invalid rules fail when you wrap the tools. Rebuild the wrapper when rules change.

If you enable these options, distinguish guard results by `kind` before reading model-specific fields. In TypeScript, let `guardTools` infer the return type from your options.

| `kind`                                 | What the caller receives                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------ |
| `jev-recipes/blocked-tool-output`      | A model block with `action` and review details.                                |
| `jev-recipes/rule-blocked-tool-output` | A local block with `action` and no model confidence.                           |
| `jev-recipes/shadow-tool-output`       | A preview with `source`, `wouldAction`, `blocked: true` and `executed: false`. |

- **Vercel AI SDK** requires local `execute` functions for shadow mode and for tools with rules. The adapter rejects provider-managed tools in those paths and removes input callbacks. An SDK approval can pause a call before it reaches the guard.
- **LangChain** takes an array of tools and requires `request`. With a tool-call ID, read the guard result from the JSON in `ToolMessage.content`. Without an ID, the guard returns the object directly.

See the [adapter examples](docs/framework-adapters.md#shadow-mode-and-tool-rules) and [live comparison walkthrough](docs/evaluation.md#preview-tool-calls-in-shadow-mode).

### Narrow route names in TypeScript

`route` now infers names from the keys you pass. The existing `RouteResult` type remains available. Let TypeScript infer the result to keep the narrower names. A review result has `route: null` even when it includes a `suggestedRoute`.

```ts
import { route } from 'jev-recipes/route';

const decision = await route({
  request: 'I need a copy of my invoice.',
  routes: { billing: 'Invoices and payments', technical: 'Errors and outages' },
});

if (decision.status === 'ready') {
  const team: 'billing' | 'technical' = decision.route;
  console.log(team);
} else {
  console.log('Needs review', decision.suggestedRoute);
}
```

### Migrate saved evaluations

Keep your archives. Valid 0.9.17 runs still use archive format 2 and scoring revision 2. **Before your next held-out evaluation, replace any 0.9.17 policy with one frozen by 0.10.0.** You can reuse the new policy while its recipe version, requested model, development data and threshold stay the same.

First, check that your development and held-out cases have distinct IDs, families and decision inputs, even across files. Reordering keys, changing `minConfidence` or adding undeclared fields cannot make a repeated input distinct. If both splits share a file, the development cases must still match the frozen dataset.

Choose **one** of the paths below. Use new output directories and your own case files. Every `evaluate` command makes live calls and requires `TYPESAFE_API_KEY` and quota. The examples assume development requested `jev-1.13.0`. Omit `--model` if you used the provider default.

**If the recipe still matches your development archive**, replay it offline. For example, for an existing `route` run, the first command writes a new `policy.json`. The second uses it for the live held-out check.

```sh
npx jev-recipes replay ./results/development --out ./results/refrozen
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --split held-out --policy ./results/refrozen/policy.json --model jev-1.13.0 --out ./results/held-out-new
```

In JavaScript, call `freezePolicy(developmentRun)` to get the new policy. If development cases used several thresholds, choose one on development data first. For example, add `--min-confidence 0.9` to the replay command for an adjustable recipe.

**If the recipe fingerprint changed**, rerun development on the new version. This applies to 0.9.17 recordings of `tool-call-gate` and `completion-gate`. Keep the original package version available to replay the old implementation. Both commands below make live calls. The development run writes its own policy.

```sh
npx jev-recipes evaluate tool-call-gate --cases ./tool-cases.jsonl --split development --model jev-1.13.0 --out ./results/tool-development-new
npx jev-recipes evaluate tool-call-gate --cases ./tool-cases.jsonl --split held-out --policy ./results/tool-development-new/policy.json --model jev-1.13.0 --out ./results/tool-held-out-new
```

Use one frozen threshold for held-out cases. Do not pass `--min-confidence` alongside `--policy` or retune a held-out run. See [how to freeze and verify a policy](docs/evaluation.md#keep-held-out-cases-held-out).

**Comparing archives** requires the same recipe, scoring revision, split, case IDs, full saved inputs (including any case-level `minConfidence`) and answer keys. Malformed or duplicate rows can fail validation. The repository removed two overlapping held-out cases from `paragraph-boundary`, leaving 165. Its old and new held-out totals use different case sets.

### Update report readers

Allow newer reports to include the following fields and older reports to omit them.

- `compare` lists `changedFields` on each changed case. A different decision can leave accuracy unchanged. Confidence alone does not count as a changed decision.
- `tool-call-gate` reports count completed `allow`, `ask` and `deny` decisions under `actions`. A ready result can be a denial. Inspect `before.action` and `after.action` when comparing runs.
- `route-many` reports include `tickets` overall and at each threshold. A batch sent to review can contain tickets marked ready. If you dispatch tickets individually, check how many ready tickets went to the wrong route (`wrongReady`) or had no label to check against (`unknownReady`).

### Inspect evidence offline

After installation, these commands make no model calls and execute no tools.

| Command                                          | What to look for                                                            |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| `npx jev-recipes evidence`                       | Coverage across the installed recipes.                                      |
| `npx jev-recipes evidence route`                 | Model, label sources, results and limitations for one recipe.               |
| `npx jev-recipes shadow`                         | Five sample decisions, including one unexpected allow.                      |
| `npx jev-recipes shadow --ask edit_shared_draft` | The same decisions with that unexpected allow held for approval.            |
| `npx jev-recipes shadow ./observations.json`     | Your saved observations. Use `-` to read from standard input.               |
| `npx jev-recipes demo route --compare`           | A clear match and two reasons to request review, using authored fixtures.   |
| `npx jev-recipes demo route-many --compare`      | How a threshold affects individual tickets in recorded development results. |

### Compare Jev versions

The [benchmark](https://jev-recipes.com/typesafeai-benchmark/) covers the same 5,923 development cases across 248 recipes on 24 December 2026 (UTC). The snapshots record the pre-release checkout's package version as `0.9.17`. The Jev versions below identify the models.

| Model        | Correct | Accuracy | Ready | Review | Incorrect among ready |
| ------------ | ------: | -------: | ----: | -----: | --------------------: |
| `jev-1.13.0` |   5,495 |    92.8% | 4,491 |  1,432 |                    66 |
| `jev-1.14.0` |   5,540 |    93.5% | 4,534 |  1,389 |                    54 |
| `jev-1.16.0` |   5,648 |    95.4% | 4,964 |    959 |                    65 |

Moving from `jev-1.13.0` to `jev-1.16.0` improved the correct count for 88 recipes, left 138 unchanged and reduced it for 22. The largest drop was `clarify`, with eight fewer correct answers out of 50. The newest model also made 11 more mistakes on ready cases than `jev-1.14.0` while sending 430 fewer cases to review.

Check the recipes you rely on before switching models. Most labels are synthetic, and development cases can influence tuning. All recipes remain experimental. Validate the trade-off between missed errors and review volume on your own held-out data.

### For repository contributors

These changes affect a source checkout. Applications that install the npm package can skip them.

- **Setup and builds.** `make setup` installs the root dependencies. `make clean` removes compiled output using Node.js. Source builds that copy selected files must include the [recorded route-many example](evals/evidence/route-many/development-c30b065e-4c4c-4b67-ae1a-4f9803f233d6/run.json.gz) for the CLI.
- **Evaluation automation.** The scheduled live evaluation workflow and `make evals` have been retired. After `make build`, use `make validate-evals-offline` for dataset checks. A focused live run requires a selection such as `npm run eval -- route` or `npm run eval -- --featured`.
- **Benchmarks.** Run one approved model at a time with `make evals-benchmark-jev-1.13.0`, `make evals-benchmark-jev-1.14.0` or `make evals-benchmark-jev-1.16.0`. Each uses live quota for missing recordings and can resume compatible work on the same UTC day. Each model gets one [dated snapshot](site/benchmark-data/README.md#record-a-benchmark) per UTC day and refreshed regression baselines. Check an existing baseline first with a live command such as `npm run eval -- route --check --model jev-1.16.0`. A regression warning does not prevent replacement.
- **Documentation.** Each benchmark updates the model's accuracy in recipe READMEs. Only the reference benchmark (`jev-1.13.0`) refreshes the shared development reports in `evals/results/`. It preserves held-out reports. This repository setting does not pin the model in your application. `make docs` regenerates documentation and page dates. `make format` handles formatting separately.
- **Website and examples.** `make site` builds the Astro site and starts a local preview. Deployment still uses `npm run site:build` and `npm run site:preview`. The [example gallery](https://jev-recipes.com/typesafeai-examples/) adds simulations for agent permissions, scope creep and appointment rebooking.
- **Removed repository tools.** Remove any automation that calls `scripts/adoption-snapshot.mjs` or the standalone `support-routing` example and evaluation suite. These were separate from the installed package. See the [customer queue example](examples/customer-queue/README.md) for related decisions.
