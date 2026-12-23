# Evaluate, retain the evidence, and replay the policy

The installed npm package can evaluate JSONL cases, save the requests and responses locally, replay a confidence policy offline, and compare compatible runs. Requires Node.js 22.23.4 or newer. Live evaluation uses API quota; replay and comparison do not need credentials.

## Preview tool calls in shadow mode

**Would the AI have waited for approval?** Shadow mode lets you answer that question while your team keeps making the real decisions.

Imagine a customer asks for a $120 refund. A support rep puts it on hold for a manager. You want to know whether an automated reviewer would have let the refund go through.

1. **Copy the proposed action.** Give Jev the request, tool name and arguments. Keep the refund tool itself in your application.
2. **Compare the two decisions.** Suppose Jev says `allow` and the rep says `ask`. That counts as one unexpected allow. The refund stays on hold because your app still follows the rep's decision.
3. **Try a rule.** Replay the same observations with `issue_refund: 'ask'`. Count how many missed approvals the rule would catch and how many extra reviews it would add.

If you want to [run an agent with all its wrapped tools disabled](framework-adapters.md#shadow-mode-and-tool-rules), use `guardTools` with `mode: 'shadow'` in a separate run. The comparison below works alongside an existing process.

### Try the comparison offline

From a built checkout, try the same idea with five hand-authored coding agent examples. No credentials, model calls or tool executions are involved.

```sh
node dist/cli/index.js shadow
node dist/cli/index.js shadow --ask edit_shared_draft
```

Find `edit_shared_draft` in the first result. Its `wouldAction` is `allow`, while `actual` is `ask`. After the rule, both say `ask`. The other four decisions stay the same.

| Policy                           | Would run | Would ask | Would deny | Unexpected allows |
| -------------------------------- | --------: | --------: | ---------: | ----------------: |
| Original rules                   |         2 |         2 |          1 |                 1 |
| Ask before editing shared drafts |         1 |         3 |          1 |                 0 |

### Compare a decision from your app

Start with a decision your team has already made. Supply a string for the optional `toolCallId` and use JSON values for the arguments. Omit optional properties whose value is `undefined`.

This example uses an invented refund request. **The preview sends the proposal to the configured model and uses API quota.** With the default client, set `TYPESAFE_API_KEY`. The model's answer can vary. The comparison and replay run locally.

To try this **without an API key or a model call**, replace the `const preview` line below with `const preview = await shadowToolCall(proposal, { rules: { issue_refund: 'ask' } });`.

```js
import { replayShadow, shadowToolCall, summarizeShadow } from 'jev-recipes/evaluation';

const proposal = {
  request: 'Please refund the $120 I paid for my order.',
  toolName: 'issue_refund',
  toolCallId: 'refund-42',
  input: { amount: 120, currency: 'USD' },
};

const preview = await shadowToolCall(proposal);
const observations = [{ preview, actual: 'ask', hostExecuted: false }];
const revised = replayShadow(observations, { issue_refund: 'ask' });

console.log('Jev recommends', preview.wouldAction);
console.log('Before the rule', summarizeShadow(observations));
console.log('After the rule', summarizeShadow(revised));
```

If Jev recommends `allow`, look for `unexpectedAllows` to drop from 1 to 0 after replay. If Jev already says `ask`, the decision stays the same. The rule covers every call named `issue_refund`, regardless of amount. Your app handles the actual approval.

### Read the report

Your app supplies and saves the observations. Match each preview to your own records using `toolCallId`. In the refund example, `actual: 'ask'` records the rep's decision and `hostExecuted: false` records that your app held the refund. The preview itself always has `executed: false`.

Use `allow`, `ask`, or `deny` for the decision at that moment. Omit `actual` or `hostExecuted` if you don't know the answer. If a manager later approves a retry, record it separately.

| Report field                            | How to read it                                                                                              |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `wouldAllow`, `wouldAsk`, `wouldDeny`   | What the proposed policy would do with successful previews.                                                 |
| `compared`, `disagreements`             | How many previews have a reference decision and how many differ.                                            |
| `unexpectedAllows`                      | The policy would run something the reference decision held or refused.                                      |
| `host.observed`, `host.executed`        | How many execution outcomes your application supplied and how many actually ran.                            |
| `host.unexpectedExecutions`             | The application ran a tool when the recorded decision was `ask` or `deny`.                                  |
| `unlabeled`, `host.unlabeledExecutions` | Previews or actual executions without a reference decision. These never count as agreements.                |
| `failed`                                | Record a failed review as `{ failed: true }`. You can still provide its actual decision and host execution. |

### Replay saved decisions

Save `JSON.stringify(observations)` to `observations.json`. Use a single JSON array for shadow mode. The `evaluate` command uses a separate JSONL format.

```sh
node dist/cli/index.js shadow observations.json
node dist/cli/index.js shadow observations.json --ask issue_refund
```

You can also pipe the array to `jev-recipes shadow -`. Use `--deny issue_refund` to test refusing every refund. Replay changes only the proposed decisions. It preserves failures, your team's decisions and what your app actually did. It cannot simulate a different model, recover skipped model calls or predict later steps that depend on a tool's real output.

Keep tool names and IDs free of sensitive information. Previews omit the original request and arguments. Use [the framework adapters](framework-adapters.md#shadow-mode-and-tool-rules) to run a separate dry run with wrapped tools.

## Inspect the evidence behind a recipe

`jev-recipes evidence` groups recipes by the evidence available in this installation. `jev-recipes evidence route` shows the model, date, data split, label sources and case counts. A current report matches the installed recipe and evaluator revision. An earlier report appears separately under `historicalMeasurement`. A fixture shows behavior only. None of these checks call a model or establish accuracy on your own data.

## How many tickets would go to the wrong team?

Replay the same saved answers at three confidence cutoffs without an API key.

```sh
npx jev-recipes demo route-many --compare
```

| Minimum confidence | Ready tickets | Wrong among ready | Sent for review |
| -----------------: | ------------: | ----------------: | --------------: |
|                80% |           174 |                 3 |              43 |
|                90% |           164 |                 2 |              53 |
|                95% |           153 |                 2 |              64 |

The first increase sent ten more tickets to review and caught one wrong assignment. The next increase added eleven reviews without catching either remaining mistake. Both scored 96%. For example, the model sent “Does Enterprise include SSO?” to account support. The label calls for sales.

**Why can all 43 ready cases be correct at 90% while two tickets are wrong?** A case contains one or more tickets. One ticket needing review puts the whole case into review. Both wrong assignments were in cases like that. An app dispatching each ready ticket would still send them.

These [87 development cases](../evals/route-many/cases.jsonl) use [recorded Jev 1.13.0 responses](../evals/evidence/route-many/development-c30b065e-4c4c-4b67-ae1a-4f9803f233d6/run.json.gz) from October 4, 2026. Sixty cases are synthetic and the other 27 have unspecified authorship. The labels lack independent review. Use your own labeled tickets to choose a cutoff.

### Check your own tickets

Save this one-line example as `tickets.jsonl`. Replace the messages and queue descriptions with sanitized examples. Label each item by its zero-based position. Use `null` when no queue fits.

```text
{"id":"inbox","input":{"requests":[{"id":"a","text":"Can I get an invoice?"},{"id":"b","text":"Are you hiring?"}],"routes":{"billing":"Payments and invoices","technical":"Bugs and outages"}},"expected":{"items.0.suggestedRoute":"billing","items.1.suggestedRoute":null},"rationale":"The invoice belongs to billing. Neither queue handles job applications."}
```

The first command sends the inputs to TypeSafe and requires `TYPESAFE_API_KEY`. The second reuses the recorded responses offline. Choose a new output directory for each live run.

```sh
npx jev-recipes evaluate route-many --cases tickets.jsonl --out ./results/tickets
npx jev-recipes replay ./results/tickets --min-confidence 0.9
```

Read `report.tickets` for the active policy and `report.thresholds[].tickets` for each development cutoff. The `total` includes `ready`, `review` and `failed` tickets. Ready tickets split into `correctReady`, `wrongReady` and `unknownReady` (missing labels). A failed call returns no usable decisions, so all tickets in that case count as failed. The existing `readyAccuracy` and suggested cutoff use whole cases.

## Evaluate single requests

For the single-request `route` recipe, use a file such as `routing-cases.jsonl` with one labeled decision per line.

```sh
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --out ./results/baseline --model jev-1.13.0
npx jev-recipes replay ./results/baseline --min-confidence 0.9 --out ./results/review-at-90
npx jev-recipes compare ./results/baseline ./results/review-at-90
```

## See when a tool would ask for approval

An agent can be confident about a request and still need a person to approve the action. For `tool-call-gate`, read `report.actions` to see how many completed cases would `allow`, `ask`, or `deny`. The separate `report.review` count tracks uncertainty about the main verdict.

For example, suppose Jev recommends allowing a draft edit with 99% confidence and is 88% confident the edit can be undone. At an 80% cutoff the tool can run. At 95% it needs confirmation. Both runs have a confident main verdict. The comparison shows `before.action` as `allow` and `after.action` as `ask` in the matching entry of `changed`.

For any recipe, `changed[].changedFields` lists the top-level decision fields that differ. A change to a ticket inside a batch appears under `items` even when the whole batch still needs review. Changes in confidence alone leave the list empty when the decision and review status stay the same.

## Label the decision

Each nonblank line is one JSON object:

```json
{
  "id": "duplicate-charge",
  "family": "invoice-issue",
  "split": "development",
  "input": {
    "request": "Please refund a duplicate charge.",
    "routes": { "billing": "Payments and invoices", "technical": "Errors and outages" }
  },
  "expected": { "suggestedRoute": "billing" },
  "rationale": "The request concerns a payment.",
  "provenance": {
    "method": "author-synthetic",
    "source": "An authored support example; no independent review."
  }
}
```

`expected` maps result paths to ungated decisions, such as `verdict`, `suggestedRoute`, or `items.0.verdict`. Do not label recipe metadata such as confidence, probabilities, or `status`. A field with a `suggested` twin, such as `route` beside `suggestedRoute`, is rejected because the review policy can null it; label the twin. Caller payloads are different: `game-action.action` is compared exactly, including fields named `status`, `score`, or `model`. A path such as `action.steps.0.score` is valid caller data. The result schema determines where metadata ends and payload begins. A low-confidence correct answer and an incorrect answer are different observations. Compound cases count as correct only when every expected path matches. Item counts refer to expected paths, not tokens or provider calls.

Every case needs a unique ID, valid recipe input, a nonempty answer key, and a rationale. The evaluator validates the entire file, including the unselected split, before making a model call. Missing provenance is explicitly recorded as unspecified. Related counterfactuals can share a `family`; a family cannot cross development and held-out splits.

## Control the run

`--concurrency` defaults to 4 and accepts 1 through 32. `--max-cases` and `--max-requests` each default to 1000. The former rejects a selected split that is too large; the latter caps logical `systemOne` calls. An injected SDK client can retry an HTTP request internally, so logical calls are not necessarily transport attempts. Disable SDK retries when you need that distinction controlled.

Use `--model` to pin the requested model and `--min-confidence` to set an explicit policy. With no override, each case uses its input and the recipe's default. Requested and returned model identities are saved separately. Cost estimates require `--prices <file.json>` containing `model`, `inputPerMillion`, `outputPerMillion`, `currency: "USD"`, `date`, and `source`. Costs are unavailable when usage or failure costs are unknown, or when the returned models do not match the supplied rate.

Reports separate completed, wrong, ready, review, and failed cases. Overall accuracy includes failures in its denominator; completed accuracy excludes them. Review rate is measured among completed cases. Threshold tables replay the actual recipe, preserving mandatory review and compound decision rules. They include ready/review/failure counts and confidence intervals. A suggested development threshold is exploratory and is not proof of readiness. Case-level Wilson intervals assume independent observations; related synthetic variants can make those intervals too optimistic.

Batched recipes wait for every launched chunk to settle before rejecting a failed batch. This lets archives retain later responses and known usage even when another chunk failed. No partial-success result or automatic retry is introduced. Rejection may wait for the slowest outstanding request. Default SDK calls have a timeout; custom clients must honor their own timeout and abort contract. Failure costs can still be unknown.

When several chunks fail, the error comes from the first failed chunk in input order. This makes failure selection consistent between execution and offline replay. Earlier versions selected whichever failure arrived first, so the reported error can differ after upgrading when multiple chunks fail.

## Keep held-out cases held out

Choose a policy on development cases. Replay those responses to set one threshold before evaluating fresh, reserved cases.

```sh
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --split development --min-confidence 0.8 --model jev-1.13.0 --out ./results/development
npx jev-recipes replay ./results/development --min-confidence 0.9 --out ./results/chosen-policy
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --split held-out --policy ./results/chosen-policy/policy.json --model jev-1.13.0 --out ./results/held-out
```

The CLI writes `policy.json` for each development run and replay. In JavaScript, use `freezePolicy(developmentRun)`. Before any held-out model call, the evaluator checks the recipe fingerprint, requested model, frozen threshold and development data. Reusing a development case ID, input or family fails even across separate files. The input comparison ignores object key order, the top-level `minConfidence` and unknown fields that a recipe strips from nested objects. It preserves caller-defined payloads and route names. If both splits share a file, its development cases must still match the frozen dataset.

Use one confidence threshold across the split. An explicit policy threshold overrides the input values. For an older policy file, replay its compatible development archive into a new directory to regenerate the policy offline. Format 2 held-out archives must match their recorded policy, recipe and requested model. The evaluator rejects conflicting case splits and threshold searches on held-out cases.

The policy contains hashes of development IDs, inputs and families. Its checksum detects accidental edits. Use trusted archives, assign related examples the same `family`, and reserve fresh cases after inspecting results. These checks cannot detect paraphrases or track prior use in unrelated runs. Pin a versioned model and compare the returned model identities before relying on the result.

## Understand the archive

The output directory must not already exist. It contains `manifest.json`, per-case checkpoints under `cases/`, `run.json`, `report.json`, and `policy.json`. The manifest remains running if the process does not finish. Completed archives retain package version, recipe dependency fingerprint, exact labeled cases and provenance, model requests and responses, outputs, timing, usage, and the applied policy. The provider client's authentication configuration is not recorded. Error text redacts known secret environment values and bearer tokens.

Raw input and model responses may contain sensitive application data. Archives stay local, are created with private filesystem permissions where supported, and are never automatically uploaded. Avoid putting credentials inside evaluation inputs. Repository evidence uses synthetic or previously public cases and is saved as `run.json.gz`; `readRun` and the CLI can read either form.

Replay loads the installed recipe and rejects a changed recipe fingerprint or any unrecorded request. It reuses recorded responses and propagates recorded provider failures. Timing and token totals remain measurements of the original run, not the cost of replay. Comparison requires matching recipe IDs, input case IDs and content, split, and answer keys; differences in version, model, policy, outcomes, and failures are shown explicitly.

## Archive format and evidence origin

New archives use format 2 and scoring revision 2. The evaluator supports this one current format and one corrected comparison algorithm. It rejects older formats rather than migrating them or reproducing old scoring behavior. Historical response files stay untouched and can be inspected directly; they are not inputs to the current replay API.

`createdAt` describes this archive operation. `evaluatedAt` describes the original responses. Required `sourceMode` is `live` or `fixture`; `mode` still describes `live`, `fixture`, or `replay`. Replaying twice preserves the original mode/date and links each replay to its immediate `sourceRun`. Replay latency and usage are retained response measurements, not new provider work.

Fixture reports never become verified live measurements in the catalog, site, or generated guides. Summary-only reports without verifiable provenance are labeled unknown. Historical reports using the earlier evaluator remain experimental, even when the recipe fingerprint is unchanged. They do not establish accuracy under the corrected evaluator. A new accuracy claim needs a current run; no paid run is implied by updating the code.

Revision 2 compares caller payloads exactly. Case totals, per-field metrics, and threshold replay all use that same comparator. Changed recipe fingerprints still block replay. Original archives are never rewritten.

## Use the JavaScript API

```js
import { evaluate, readEvaluationCases, replay, compare } from 'jev-recipes/evaluation';

const cases = await readEvaluationCases('./routing-cases.jsonl');
const baseline = await evaluate('route', cases, {
  model: 'jev-1.13.0',
  policy: { minConfidence: 0.8 },
  out: './results/baseline',
});
const candidate = await replay(baseline, { minConfidence: 0.9 });
console.log(compare(baseline, candidate));
```

Pass `client` for an existing integration or a test client. Use `mode: 'fixture'` for fixture-backed runs so their evidence is identified honestly. This API has no dependency on contributor formatting tools.

## Repository evaluation

`npm run eval -- <recipe>` saves a development baseline in `evals/baselines/`, updates the report and recipe guide, and retains responses in an ignored `evals/runs/` archive. Before updating the report, it also saves an immutable compressed run under `evals/evidence/<recipe>/development-<run-id>/run.json.gz`. Commit that evidence with the report and guide so CI can audit and replay the published results. Cases without a split are treated as development cases. `--no-write` and `--check` remain read-only. A run in which every case fails saves nothing, a run with some provider failures saves only with `--allow-failures`, and a development run leaves an existing held-out report and guide in place unless `--replace-held-out` is passed.

Use `npm run eval -- --featured --check` to check all 20 featured recipes against their recorded development baselines. This is also the optional golden check in the evaluation workflow. The check uses each baseline's model and confidence policy, and validates every selected dataset and baseline before the first provider call. It leaves held-out reports in `evals/results/` untouched. Without a separate baseline, a compatible development report in `evals/results/` can be used; held-out reports, unknown dataset identities, and changed case files are rejected. For other recipes, save a development baseline before enabling regression checks.

The featured evaluation runner validates all 20 datasets before its first request. Its dated TypeSafe rate comes from [the model documentation](https://docs.typesafe.ai/models). It reserves the full documented request token allowance against an explicit budget before each request, disables retries, and retains the reservation when usage is unknown. Its budget ledger persists across both splits:

```sh
npm run eval:featured -- --budget 5 --split development --out evals/runs/my-featured-run
npm run eval:featured -- --budget 5 --split held-out --out evals/runs/my-featured-run
```

These commands retain local archives. To deliberately update the repository's public evidence, add `--write-evidence` when running each split, then run `npm run docs`. Each compressed evidence archive receives a unique run ID. Development reports update regression baselines; held-out reports become the current guide summaries. Existing raw runs are retained.

The featured policy is declared in each `dataset.json` before evaluation: confidence 0.8, at least 20 held-out ready cases, at least 95% accuracy among those ready cases, and no provider failures. Missing that policy leaves a recipe experimental for this use. Meeting it means only that the policy was met on these authored cases. It is not independent human validation or a general production-readiness claim.

## Offline evidence audit

After building, run `npm run eval:audit`. It validates current-format recipe archives, checks current reports against their source runs, and replays current-format archives with matching recipe fingerprints. It blocks network access. Stale fingerprints and historical files are reported separately from damaged current evidence; the command fails for damaged or inconsistent current evidence. CI includes this check. Historical files are inventoried but are not migrated, validated, or replayed by this command.

To retain the detailed audit in a new file, run `npm run eval:audit -- --out /tmp/jev-evidence-audit.json`. The command never overwrites a file or updates saved accuracy claims. Shared helper changes can make recipe fingerprints stale; this is not a reason to bypass the replay guard.

Development `--check` requires the current scoring revision before spending quota. Create a current development baseline before enabling that check. No live run or budget is implied by the offline checks.

## Gateway evaluation

Set `VERCEL_GATEWAY_API_KEY` (or `AI_GATEWAY_API_KEY`) in your local `.env`. After building, run a development evaluation explicitly:

```sh
node --env-file=.env evals/gateway.mjs --recipe text-block-role --cases evals/text-block-role/cases.jsonl --out evals/runs/my-document-evaluation/development
```

Then freeze that development policy for the held-out split:

```sh
node --env-file=.env evals/gateway.mjs --recipe text-block-role --cases evals/text-block-role/cases.jsonl --split held-out --development evals/runs/my-document-evaluation/development --out evals/runs/my-document-evaluation/held-out
```

These commands make paid calls. They disable SDK retries and retain every provider response using the existing evaluator. Use a new output directory for each run. Provider failures set a nonzero exit status. A changed response model between splits also prevents promotion, although unchanged alias text cannot prove an unchanged backend model. Billing limits remain with your provider configuration.

The September 2026 document datasets retain pinned Node.js Markdown sources, their license, hashes, and provenance in `evals/sources/node-v22.20.0/`. Rebuild cases offline with `node scripts/build-ingestion-cases.mjs`. Labels come from source markup and documented transformations, not independent human review. Source documents never cross splits. This initial corpus covers heading/body/code and prose boundaries in technical documentation, not all block roles, languages, PDF layouts, or OCR noise.

`evals/lib/ingestion-metrics.mjs` supplies frozen deterministic baselines and descriptive document-bootstrap intervals. Unsupported classes and insufficient independent documents keep the new recipes experimental regardless of fixture correctness. Previously inspected cases for the three revised featured recipes are now development/regression cases; their new held-out families remain correlated synthetic evidence.

Catalog and CLI descriptions include an `evidence` object derived from the same saved reports as the static site. Its `kind` describes provenance and source freshness; `experimental` separately indicates an absent or unmet current acceptance policy. A current public-dataset report does not imply independently reviewed labels.

## Compare an application workflow

The [support-routing comparison](../evals/support-routing/README.md) uses this evaluator for primary Jev responses and a small example-specific layer for rules and an optional chat fallback. It records both stages, shares the same primary response between strategies, reports review and failure separately, and refuses replay when a required fallback response is missing. The [web starter](../examples/support-routing/web/README.md) uses the same workflow. Its fixtures are behavior demonstrations; its authored live cases remain experimental.

## Independent calibration study

Why should you believe Jev's outputs? Jev was reportedly trained on undisclosed synthetic data and claims to supply
calibrated probabilistic answers to questions you ask using your data. To probe this claim, a synthetic dataset of
emails was created with well-understood statistical properties and used to test Jev's calibration. Findings include
that Jev is not necessarily calibrated in the sense of probabilities being accurate on new, unseen data: Jev answers
with near-certainty (99-100%) on emails designed to be uncertain. Also, Jev may supply inconsistent answers to the same
question asked in different ways. If you have labeled data (i.e., sets of questions and known answers), you can
calibrate Jev yourself, or fairly quickly build your own Jev-like model: about 5 minutes of training on a laptop. In
this investigation, results from calibrating Jev beat those from training your own model at a few hundred labeled
samples, tied at about 1,000, and lost from 5,000 on. Consequently, Jev seems especially valuable when you have little
or no labeled data, although it's worth critically examining the outputs for your domain.

Read the full write-up in [DIY Jev](https://www.steveklosterman.com/diy-jev/) by Steve Klosterman. Code and data at [klostest/diy-jev](https://github.com/klostest/diy-jev).
