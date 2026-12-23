# Evaluate, retain the evidence, and replay the policy

This guide explains how to measure how well a recipe performs on your own data before you rely on it.

A **recipe** is a function in this package that asks **Jev**, a decision model from TypeSafe AI, one specific question. Jev assigns a probability to each possible answer. The recipe compares the probability of the best answer with a **confidence threshold** (the `minConfidence` input). If the answer meets the threshold, the result has `status: 'ready'` and your application can act on it. If it does not, the result has `status: 'review'`, which means a person should check the case. A confident answer can still be wrong, so the only reliable way to choose a threshold is to test the recipe on examples whose correct answers you already know.

The installed npm package provides the tools for this test. It can:

- evaluate a file of labeled examples with live model calls;
- save every request and response in a local archive;
- replay the saved responses offline at a different confidence threshold;
- compare two compatible runs.

You need Node.js 22.23.4 or newer. Live evaluation sends your examples to TypeSafe, requires `TYPESAFE_API_KEY` and uses API quota. Replay and comparison use saved responses, so they need no API key and make no model calls.

If you are working in a copy of this repository, see [Repository evaluation](#repository-evaluation) for offline dataset checks, live measurements and model benchmarks.

## What you can do

| Goal                                                         | Command or function                         | API key needed         |
| ------------------------------------------------------------ | ------------------------------------------- | ---------------------- |
| See what evidence exists for a recipe                        | `npx jev-recipes evidence <recipe>`         | No                     |
| See how a threshold changes mistakes on saved data           | `npx jev-recipes demo route-many --compare` | No                     |
| Measure a recipe on your own labeled examples                | `npx jev-recipes evaluate`                  | Yes                    |
| Try another threshold on the same saved responses            | `npx jev-recipes replay`                    | No                     |
| Compare two runs case by case                                | `npx jev-recipes compare`                   | No                     |
| Compare Jev's tool-call decisions with your team's decisions | `shadowToolCall` and `jev-recipes shadow`   | Only for live previews |

## Key terms

| Term                  | Meaning                                                                                                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Case                  | One labeled example: a recipe input, the expected answer and a short rationale. Cases are stored one per line in a JSONL file.                                                            |
| Answer key            | The `expected` field of a case. It names the result fields to check and their correct values.                                                                                             |
| Ready, review, failed | A completed case is either ready (confident) or review (not confident). A case is failed when the recipe threw an error, for example because the provider call failed.                   |
| Development split     | Cases you may inspect and use to choose a threshold. Cases without a `split` field are development cases.                                                                                 |
| Held-out split        | Cases reserved for a final check after the threshold is fixed. They give an estimate that was not tuned on the same data.                                                                 |
| Family                | A label that groups closely related cases, such as variations of one scenario. All cases in a family must stay in one split, so that near-copies of a development case are not held out. |
| Policy                | The confidence threshold applied during a run. A **frozen policy** also records which development run it was chosen on.                                                                   |
| Archive               | The output directory of a run. It holds the cases, every model request and response, the report and the policy.                                                                           |
| Replay                | Rerunning the recipe offline against the responses saved in an archive, usually with a different threshold.                                                                              |
| Baseline              | A saved development report that later runs are compared with to detect a drop in accuracy.                                                                                                |
| Fixture               | A hand-written model response used for demonstrations and tests. A fixture shows behavior. It does not measure accuracy.                                                                  |

## Inspect the evidence behind a recipe

Before you measure a recipe yourself, check what has already been measured. These commands read data shipped with the package and make no model calls.

```sh
npx jev-recipes evidence
npx jev-recipes evidence route
```

The first command counts recipes by the kind of evidence available in this installation. The second shows one recipe's saved measurement, including the model, the evaluation date, the data split, the label sources and the case counts.

The output distinguishes three kinds of evidence:

- A **current** measurement matches the installed recipe code and the current scoring method.
- An **earlier** measurement was made with an older version of the recipe or of the evaluator. It appears under `historicalMeasurement` rather than `measurement`.
- A **fixture** shows how the recipe behaves on a hand-written response. It says nothing about accuracy.

None of these checks establishes accuracy on your own data.

## How many tickets would go to the wrong team?

The `route-many` recipe assigns several support tickets to teams in a single call. Each ticket receives its own confidence. The following command replays saved responses at three confidence thresholds. It needs no API key.

```sh
npx jev-recipes demo route-many --compare
```

| Minimum confidence | Ready tickets | Wrong among ready | Sent for review |
| -----------------: | ------------: | ----------------: | --------------: |
|                80% |           174 |                 3 |              43 |
|                90% |           164 |                 2 |              53 |
|                95% |           153 |                 2 |              64 |

Raising the threshold from 80% to 90% sent ten more tickets to review and removed one wrong assignment. Raising it to 95% added eleven more reviews but removed neither of the remaining two mistakes, because Jev was 96% confident in both. For example, Jev sent "Does Enterprise include SSO?" to account support, while the label assigns it to sales.

**Why can all 43 ready cases be correct at 90% while two tickets are wrong?** A case contains one or more tickets. If any ticket in a case needs review, the whole case counts as review. Both wrong tickets were in cases of that kind. An application that dispatches each ready ticket individually would still send both of them to the wrong team.

The data consists of [87 development cases](../evals/route-many/cases.jsonl) with [recorded Jev 1.13.0 responses](../evals/evidence/route-many/development-c30b065e-4c4c-4b67-ae1a-4f9803f233d6/run.json.gz) from October 4, 2026. Sixty cases are AI-authored synthetic examples. The authorship of the other 27 was not recorded. No one has independently reviewed the labels. Use your own labeled tickets to choose a threshold.

### Check your own tickets

1. Save the following one-line example as `tickets.jsonl`. Replace the messages and queue descriptions with sanitized examples from your application. Refer to each ticket by its zero-based position in `requests`. Use `null` when no queue fits.

   ```text
   {"id":"inbox","input":{"requests":[{"id":"a","text":"Can I get an invoice?"},{"id":"b","text":"Are you hiring?"}],"routes":{"billing":"Payments and invoices","technical":"Bugs and outages"}},"expected":{"items.0.suggestedRoute":"billing","items.1.suggestedRoute":null},"rationale":"The invoice belongs to billing. Neither queue handles job applications."}
   ```

2. Run the evaluation and then replay it. The first command sends the inputs to TypeSafe and requires `TYPESAFE_API_KEY`. The second reuses the recorded responses offline. Choose a new output directory for each live run.

   ```sh
   npx jev-recipes evaluate route-many --cases tickets.jsonl --out ./results/tickets
   npx jev-recipes replay ./results/tickets --min-confidence 0.9
   ```

3. Read the ticket counts in the report. `report.tickets` describes the policy used in that run, and `report.thresholds[].tickets` describes each threshold tested on development cases.

| Field          | Meaning                                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `total`        | All tickets: `ready` plus `review` plus `failed`.                                                                      |
| `ready`        | Tickets confident enough to dispatch: `correctReady` plus `wrongReady` plus `unknownReady`.                            |
| `correctReady` | Ready tickets whose route matches the label.                                                                           |
| `wrongReady`   | Ready tickets whose route differs from the label.                                                                      |
| `unknownReady` | Ready tickets without a label.                                                                                         |
| `review`       | Tickets that need a person.                                                                                            |
| `failed`       | Tickets in cases whose call failed. A failed call returns no decisions, so every ticket in that case counts as failed. |

The case-level fields, such as `readyAccuracy` and `suggestedMinConfidence`, count whole cases rather than tickets.

## Evaluate single requests

This section shows the basic workflow with the `route` recipe, which assigns one request to one team. It uses a file such as `routing-cases.jsonl` with one labeled decision per line. See [Label the decision](#label-the-decision) for the file format.

```sh
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --out ./results/baseline --model jev-1.13.0
npx jev-recipes replay ./results/baseline --min-confidence 0.9 --out ./results/review-at-90
npx jev-recipes compare ./results/baseline ./results/review-at-90
```

1. `evaluate` calls the model for each development case, scores the results and saves an archive in `./results/baseline`. This step uses API quota.
2. `replay` reapplies the recipe to the saved responses with a 90% threshold and writes a second archive. It makes no model calls.
3. `compare` reports the change in accuracy, ready accuracy, review count and failure count, and lists each case whose outcome changed.

Each command prints JSON. The output of `compare` contains a `changed` list. In each entry, `changedFields` names the top-level decision fields that differ between the two runs, and `before` and `after` show whether the case was correct, ready or failed. A change to one ticket inside a batch appears under `items`, even when the whole batch still needs review. A change in confidence alone does not appear in `changedFields`.

### See when a tool would ask for approval

The `tool-call-gate` recipe decides whether an AI agent may run a proposed tool call. Its result has two separate parts. The main verdict states whether the call is acceptable, and `action` states what the application should do: `allow`, `ask` (request a person's approval) or `deny`. An agent can be confident about the verdict and still need approval, for example when an action may be impossible to undo.

For this recipe, `report.actions` counts how many completed cases would `allow`, `ask` or `deny`. The separate `report.review` count measures uncertainty about the main verdict only.

For example, suppose Jev recommends allowing a draft edit with 99% confidence and is 88% confident that the edit can be undone. At an 80% threshold, both answers are confident, so the tool can run. At a 95% threshold, the reversibility answer is not confident enough, so the action becomes `ask`. The main verdict is confident in both runs. In the comparison, the matching entry of `changed` shows `before.action` as `allow` and `after.action` as `ask`.

## Label the decision

Each nonblank line of the case file is one JSON object. The example below spans several lines for readability. In the file, each case must be on a single line.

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
    "source": "An authored support example without independent review."
  }
}
```

| Field         | Required | Meaning                                                                                                                                                       |
| ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | Yes      | A unique name for the case.                                                                                                                                   |
| `input`       | Yes      | A valid input for the recipe.                                                                                                                                 |
| `expected`    | Yes      | The answer key. It must contain at least one decision field.                                                                                                  |
| `rationale`   | Yes      | A short explanation of the expected answer.                                                                                                                   |
| `split`       | No       | `development` (the default) or `held-out`.                                                                                                                    |
| `family`      | No       | A group name for related cases. A family cannot appear in both splits.                                                                                        |
| `provenance`  | No       | Where the label came from. `method` is `author-synthetic`, `human-reviewed`, `public-dataset` or `unspecified`. If omitted, it is recorded as `unspecified`. |
| `contested`   | No       | `true` for a case whose correct answer is debatable. The report gives a separate accuracy for these cases.                                                    |
| `adversarial` | No       | `true` for a case designed to mislead the model. The report gives a separate accuracy for these cases.                                                        |

### Write the answer key

The keys of `expected` are paths into the recipe result, such as `verdict`, `suggestedRoute` or `items.0.verdict`. Follow these rules:

- **Label the decision, not the metadata.** Do not label confidence, probabilities, scores, `status` or `model`. The evaluator rejects these paths.
- **Label the suggested value when one exists.** Some fields have a `suggested` twin, such as `route` beside `suggestedRoute`. The plain field is set to `null` when the result needs review, so it does not show what Jev actually chose. The evaluator rejects the plain field and asks you to label the twin.
- **Caller data is compared exactly.** Some recipes return data that you supplied. For example, `game-action` returns your original action object. Such data is compared exactly, including fields named `status`, `score` or `model`. A path such as `action.steps.0.score` is valid caller data. The recipe's result schema determines where metadata ends and caller data begins.

A case with several expected paths counts as correct only when every path matches. When a report gives item counts, it counts expected paths, not tokens or provider calls. A correct answer with low confidence and an incorrect answer are recorded as different outcomes.

### Validation before any model call

The evaluator validates the whole file before it makes a model call, including cases in the split you did not select. It rejects the file if a case ID repeats, an input is invalid, an answer key is empty or names an unknown field, a family appears in both splits, or the same input appears in both splits.

## Control the run

`jev-recipes evaluate <recipe>` accepts the following options.

| Option                   | Default                | Meaning                                                                                                                                                    |
| ------------------------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cases <file.jsonl>`   | Required               | The case file.                                                                                                                                             |
| `--out <new-directory>`  | Required               | The archive directory. It must not already exist.                                                                                                          |
| `--split <split>`        | `development`          | `development` or `held-out`.                                                                                                                               |
| `--model <model>`        | The provider's default | The model to request. Requested and returned model names are saved separately. Without this option, the requested model is recorded as `provider-default`. |
| `--min-confidence <n>`   | None                   | A threshold applied to every case. Without it, each case uses the `minConfidence` in its input or the recipe's default.                                    |
| `--policy <policy.json>` | None                   | A frozen policy, required for held-out runs. Cannot be combined with `--min-confidence`.                                                                   |
| `--concurrency <n>`      | 4                      | The number of cases evaluated at once, from 1 to 32.                                                                                                       |
| `--max-cases <n>`        | 1000                   | The run is rejected if the selected split has more cases than this.                                                                                        |
| `--max-requests <n>`     | 1000                   | The maximum number of logical model calls. Further calls fail once the limit is reached.                                                                   |
| `--prices <prices.json>` | None                   | A price file used to estimate cost.                                                                                                                        |

A logical call is one call to the client's `systemOne` method. An SDK client can retry an HTTP request internally, so the number of logical calls can be lower than the number of network attempts. Disable SDK retries if you need the two numbers to match.

A price file contains `model`, `inputPerMillion`, `outputPerMillion`, `currency: "USD"`, `date` and `source`. The report gives no cost estimate when any response lacks usage data, when any request failed, or when a returned model differs from the model in the price file.

### Read the evaluation report

The report separates completed, correct, wrong, ready, review and failed cases.

| Field                    | Meaning                                                                                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accuracy`               | Correct cases divided by all cases. Failed cases count in the denominator.                                                                                |
| `completedAccuracy`      | Correct cases divided by completed cases. Failed cases are excluded.                                                                                      |
| `readyAccuracy`          | Correct cases among ready cases.                                                                                                                          |
| `reviewRate`             | Review cases divided by completed cases.                                                                                                                  |
| `thresholds`             | For development runs, the ready, review and failed case counts, ready accuracy and a 95% interval at each threshold from 0.50 to 0.95 in steps of 0.05. |
| `suggestedMinConfidence` | The lowest tested threshold at which ready accuracy reaches 95%, or `null`.                                                                               |

The threshold table replays the actual recipe at each threshold, so it applies the same rules as a live call, including mandatory review and the rules for combining several answers into one decision. The suggested threshold is exploratory and does not show that a recipe is ready for production.

The intervals are Wilson score intervals computed over cases. They assume that cases are independent. Related synthetic variants are not independent, so the intervals can appear narrower than the evidence supports.

### Failures in batched recipes

Some recipes, such as `route-many`, split a large input into chunks and send each chunk as a separate request. If one chunk fails, the recipe waits for every launched chunk to finish before it throws an error. As a result, the archive keeps the later responses and their known usage even though the case failed. The recipe does not return partial results and does not retry automatically. The error can therefore take as long as the slowest outstanding request. The default SDK client uses a 30-second timeout. A custom client must enforce its own timeout and honor the abort signal. The cost of failed requests can remain unknown.

When several chunks fail, the reported error comes from the first failed chunk in input order. This keeps the reported error the same in live runs and in offline replay.

## Keep held-out cases held out

A threshold chosen by looking at results fits those results better than it fits new data. To get an honest estimate, choose the threshold on development cases, fix it, and then evaluate held-out cases that played no part in the choice.

For this example, `routing-cases.jsonl` contains both `development` and `held-out` cases, and each split uses its own families.

```sh
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --split development --min-confidence 0.8 --model jev-1.13.0 --out ./results/development
npx jev-recipes replay ./results/development --min-confidence 0.9 --out ./results/chosen-policy
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --split held-out --policy ./results/chosen-policy/policy.json --model jev-1.13.0 --out ./results/held-out
```

1. Evaluate the development cases.
2. Replay the development archive at the threshold you choose. Every development run, and every replay of one, writes a frozen `policy.json`. In JavaScript, call `freezePolicy(developmentRun)` to obtain the same policy.
3. Evaluate the held-out cases with that policy.

Before any held-out model call, the evaluator checks that the policy belongs to the same recipe version, the same requested model, the same threshold and the same development data. The run fails if a held-out case reuses a development case ID, input or family, even when the development cases are in a separate file. The input comparison ignores the order of object keys, the top-level `minConfidence`, and fields that the recipe's input schema does not declare. It keeps caller-defined data and route names. If both splits are in the same file, the development cases must still match the frozen dataset.

Additional rules:

- The held-out split uses one confidence threshold. A threshold in the policy overrides the thresholds in individual case inputs.
- A held-out archive cannot be replayed at a different threshold, and held-out runs do not test multiple thresholds.
- A held-out archive must match its recorded policy, recipe version and requested model.
- If a policy file made by an older version is rejected, replay its compatible development archive into a new directory to produce a current policy offline.

The policy stores hashes of the development IDs, inputs and families, together with a checksum that detects accidental edits. These checks have limits. They cannot detect paraphrased cases or remember whether cases were used in unrelated runs. Use archives you trust, give related examples the same `family`, and reserve fresh held-out cases once you have inspected results. Request a specific model version and compare the returned model names before relying on the result.

## Understand the archive

The `--out` directory must not already exist. A run writes the following files:

| File            | Contents                                                                    |
| --------------- | --------------------------------------------------------------------------- |
| `manifest.json` | The run status. It remains `running` if the process stops before finishing. |
| `cases/`        | One checkpoint file per completed case.                                     |
| `run.json`      | The complete run, which `replay` and `compare` read.                        |
| `report.json`   | The report.                                                                 |
| `policy.json`   | The policy. For a development run, this is the frozen policy.               |

A completed archive records the package version, a fingerprint of the recipe code, the exact labeled cases and their provenance, every model request and response, the outputs, timing, token usage and the applied policy. It does not record the client's authentication settings. Error messages are redacted: values of environment variables whose names contain `KEY`, `TOKEN`, `SECRET` or `PASSWORD`, and bearer tokens, are replaced with `[redacted]`.

Inputs and model responses may contain sensitive application data. Archives stay on your machine and are never uploaded automatically. Where the file system supports it, they are created with permissions that only your user can read. Do not put credentials in evaluation inputs. The repository stores its published evidence in compressed form as `run.json.gz`. `readRun` and the CLI read either form.

Replay loads the installed recipe. It rejects the archive if the recipe code has changed since the recording or if the recipe makes a request that was not recorded. It reuses recorded responses, and it reproduces recorded provider failures. Timing and token totals in a replay describe the original run, not the replay itself.

`compare` requires the same recipe, scoring revision, split, case IDs, inputs and answer keys. It reports differences in package version, model, policy, outcomes and failures explicitly.

### Archive format and evidence origin

The evaluator reads and writes archive format 2 with scoring revision 2. It rejects older formats rather than converting them or reproducing the old scoring method. Older response files remain in the repository unchanged for direct inspection, but the replay API does not accept them. Scoring revision 2 compares caller-supplied data exactly, and it uses the same comparison for case totals, per-field metrics and threshold replay.

Each archive records two dates and two modes:

| Field         | Meaning                                                        |
| ------------- | -------------------------------------------------------------- |
| `evaluatedAt` | When the original responses were recorded.                     |
| `createdAt`   | When this archive was written.                                 |
| `sourceMode`  | How the original responses were produced: `live` or `fixture`. |
| `mode`        | How this archive was produced: `live`, `fixture` or `replay`.  |
| `sourceRun`   | For a replay, the run ID of the archive it was replayed from.  |

A replay of a replay keeps the original `sourceMode` and `evaluatedAt`, and links to its immediate source through `sourceRun`. Latency and usage in a replay are the original measurements, not new provider work. Replay never rewrites the original archive.

Fixture runs never appear as live measurements in the catalog, on the website or in the generated recipe guides. A report without a verifiable response origin is labeled unknown. Reports produced by an older recipe version or by the earlier scoring method are labeled as earlier measurements and remain experimental, even when the recipe code has not changed. They do not establish accuracy under the current evaluator. A new accuracy claim requires a new run. Changing the code does not trigger a paid run.

## Use the JavaScript API

The same functions are available from `jev-recipes/evaluation`.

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

`evaluate` accepts the options from [Control the run](#control-the-run) in camel case (`split`, `concurrency`, `maxCases`, `maxRequests`, `price`), plus the following:

- `client` uses an existing client or a test client instead of the default TypeSafe client.
- `mode: 'fixture'` marks a run that uses fixture responses, so that its evidence is not mistaken for a live measurement.
- `out` saves an archive. Without it, the run is returned but not saved.

`replay(run, policy, out)` takes an optional output directory as its third argument. `readRun(directory)` loads a saved archive, and `freezePolicy(run)` returns a frozen policy from a development run. The evaluation API does not depend on the repository's development tools.

## Preview tool calls in shadow mode

**Would the AI have waited for approval?** **Shadow mode** answers this question while your team keeps making the real decisions. Jev reviews a copy of each proposed tool call and records what it would have done. Nothing runs, and your application continues to follow your team's decision.

Imagine a customer asks for a $120 refund. A support representative puts it on hold for a manager. You want to know whether an automated reviewer would have let the refund go through.

1. **Copy the proposed action.** Give Jev the request, the tool name and the arguments. The refund tool itself stays in your application.
2. **Compare the two decisions.** Suppose Jev says `allow` and the representative says `ask`. This counts as one unexpected allow. The refund stays on hold because your application still follows the representative's decision.
3. **Try a rule.** Replay the same observations with the rule `issue_refund: 'ask'`. Count how many missed approvals the rule would catch and how many extra reviews it would add.

To run an agent with all of its wrapped tools disabled, use `guardTools` with `mode: 'shadow'` in a separate run. See [shadow mode in the framework adapters](framework-adapters.md#shadow-mode-and-tool-rules). The comparison described here works alongside an existing process instead.

### Try the comparison offline

From the repository root, run `make setup` once and then `make build`. The following demonstration uses five hand-written examples from a coding agent. It needs no credentials and makes no model calls or tool executions.

```sh
node dist/cli/index.js shadow
node dist/cli/index.js shadow --ask edit_shared_draft
```

In the first result, find `edit_shared_draft`. Its `wouldAction` is `allow`, while `actual` is `ask`. After the rule is added, both are `ask`. The other four decisions do not change.

| Policy                           | Would run | Would ask | Would deny | Unexpected allows |
| -------------------------------- | --------: | --------: | ---------: | ----------------: |
| Original rules                   |         2 |         2 |          1 |                 1 |
| Ask before editing shared drafts |         1 |         3 |          1 |                 0 |

### Compare a decision from your app

Start with a decision your team has already made. If you supply the optional `toolCallId`, it must be a string. The arguments in `input` must be JSON values. Omit optional properties whose value is `undefined`.

The example below uses an invented refund request. **The preview sends the proposal to the configured model and uses API quota.** With the default client, set `TYPESAFE_API_KEY`. The model's answer can vary between calls. The comparison and the replay run locally.

To try the example **without an API key or a model call**, replace the `const preview` line with `const preview = await shadowToolCall(proposal, { rules: { issue_refund: 'ask' } });`. A rule decides the action directly, so no model is called.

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

If Jev recommends `allow`, `unexpectedAllows` falls from 1 to 0 after the replay. If Jev already recommends `ask`, nothing changes. The rule applies to every call named `issue_refund`, whatever the amount. Your application remains responsible for the actual approval.

`shadowToolCall` accepts the same review options as the framework adapters, including `rules`, `minConfidence`, `policy`, `context`, `client` and `model`.

### Read the report

Your application supplies and stores the observations. Each observation pairs a preview with what actually happened:

- `actual` is your team's decision at that moment: `allow`, `ask` or `deny`.
- `hostExecuted` states whether your application actually ran the tool.

In the refund example, `actual: 'ask'` records the representative's decision, and `hostExecuted: false` records that your application held the refund. The preview itself always has `executed: false`. Use `toolCallId` to match each preview with your own records. Omit `actual` or `hostExecuted` if you do not know the value. If a manager later approves a retry, record it as a separate observation. If the review itself failed, record `{ failed: true }`. You can still add the actual decision and whether the tool ran.

`summarizeShadow` returns the following counts:

| Report field                          | How to read it                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------------- |
| `observed`                            | All observations, including failed reviews.                                             |
| `wouldAllow`, `wouldAsk`, `wouldDeny` | What the proposed policy would do with each successful preview.                         |
| `failed`                              | Observations recorded as `{ failed: true }`.                                            |
| `compared`, `disagreements`           | How many previews have a reference decision, and how many of those differ from it.      |
| `unexpectedAllows`                    | The policy would run something that the reference decision held or refused.            |
| `unlabeled`                           | Previews without a reference decision. These never count as agreements.                |
| `host.observed`, `host.executed`      | How many execution outcomes your application supplied, and how many tools actually ran. |
| `host.unexpectedExecutions`           | The application ran a tool although the recorded decision was `ask` or `deny`.          |
| `host.unlabeledExecutions`            | The application ran a tool for which no reference decision was recorded.               |

### Replay saved decisions

Save `JSON.stringify(observations)` to `observations.json`. Shadow mode uses a single JSON array, unlike the JSONL case files used by `evaluate`.

```sh
node dist/cli/index.js shadow observations.json
node dist/cli/index.js shadow observations.json --ask issue_refund
```

You can also pipe the array to `jev-recipes shadow -`. Use `--deny issue_refund` instead to test refusing every refund. Each command accepts one rule. A rule that names a tool absent from the observations causes an error.

Replay changes only the proposed decisions. It keeps failed reviews, your team's decisions and what your application actually did. It cannot simulate a different model, recover model calls that were never made, or predict later steps that depend on a tool's real output.

Keep tool names and IDs free of sensitive information. Previews store the tool name, the ID and the decision, but not the original request or arguments.

## Repository evaluation

This section applies to a copy of this repository and is run from the repository root. To evaluate a recipe in your own application, use the installed package as described in [Evaluate single requests](#evaluate-single-requests). The repository's [model settings](../evals/lib/models.mjs) apply only to its own evaluation commands. Applications choose their own model.

Each single-recipe dataset is stored as `evals/<recipe>/cases.jsonl`. Some datasets also have a `dataset.json` file that describes their origin, limitations and acceptance policy.

### Validate cases offline

1. On a fresh checkout, run `make setup` once.
2. Run `make build`.
3. Run `make validate-evals-offline`.

The last command validates every single-recipe dataset, including both splits. It needs no credentials. Validation checks the format and consistency of the cases. It cannot establish that the expected answers are correct.

Most datasets contain 16 development cases and 8 held-out cases, with separate families in each split. Their labels are AI-authored and await independent review. Other datasets differ in size and origin. Inspect the cases and their provenance before you interpret a score.

### Refresh development results

**Live commands spend API quota.** Run `make build` first, and set `TYPESAFE_API_KEY` in the environment or in the repository's `.env` file.

- `make evals` validates all datasets and then evaluates every single-recipe dataset.
- `npm run eval -- route` evaluates one recipe. You can list several recipe names.

These commands evaluate the development split and request the pinned `evaluationModel` from the [model settings](../evals/lib/models.mjs). The scheduled smoke checks use the same model.

A saved run does the following:

1. It keeps the local archive in `evals/runs/`.
2. It writes compressed evidence to `evals/evidence/<recipe>/development-<run-id>/run.json.gz`.
3. It updates the regression baseline in `evals/baselines/` and the report in `evals/results/`.
4. It updates the measured accuracy section of the recipe guide, and adds that section if this is the recipe's first saved result.

Then run `make docs` to refresh the catalog and page dates. Commit the evidence archive together with the published results so that the [offline audit](#offline-evidence-audit) can replay them.

| Option               | Effect                                                                                                                                                                                              |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--no-write`         | Makes live calls and prints the results without saving anything.                                                                                                                                    |
| `--write`            | Saves results. This is the default unless `--check` is used.                                                                                                                                        |
| `--allow-failures`   | Saves a measurement even when some cases failed. Without it, such a run is printed but not saved, and the command exits with an error. A run in which every case failed is never saved.           |
| `--replace-held-out` | Replaces an existing held-out report and its guide section with this development run. Without it, they stay in place, although the development baseline and evidence are still updated.          |
| `--concurrency <n>`  | The number of cases evaluated at once. The default is 4.                                                                                                                                            |

If the provider returns a model other than the one requested, the runner stops with an error before it updates that recipe's report, guide or baseline.

### Compare model versions

A **benchmark** records the development cases of every single-recipe dataset with one specific model version on one UTC date, so that versions can be compared on the website.

1. Run `make build`.
2. Run `make evals-benchmark-jev-1.13.0` to record one model.
3. Repeat with another approved version, for example `make evals-benchmark-jev-1.14.0`, on the same checkout.

The [benchmark guide](../site/benchmark-data/README.md) lists the full sequence of commands, including how to preview the chart.

Each benchmark command reuses compatible successful recordings from the same UTC day, requests results that are missing, replays the responses offline and saves a dated snapshot. Benchmark commands do not change baselines or the measurements in recipe guides. Run `make evals` first if you also want to refresh the recipe guides. A snapshot can be compared once the website can pair it with a compatible snapshot. Historical runs that used the provider's default model remain a separate comparison.

To add a version to the benchmark, add its exact ID to `approvedModels` in the [model settings](../evals/lib/models.mjs). Keep the earlier IDs, because saved snapshots and baseline checks refer to them. Changing `evaluationModel`, the model used for ordinary evaluations, is a separate decision. Earlier versions must still be available from the provider and must support the questions being evaluated.

### Check a regression baseline

A regression check compares fresh live results with a saved baseline.

- `npm run eval -- route --check` checks one recipe.
- `npm run eval -- --featured --check` checks every recipe in the [featured set](../evals/featured.json).

Both commands make live calls. By default they save nothing. A drop of more than five percentage points in accuracy fails the check.

The runner verifies all selected baselines before it spends any quota. Each baseline must match the current development dataset and scoring revision, and must name a single approved model. If `evals/baselines/` has no baseline for a recipe, a compatible development report in `evals/results/` can serve instead. A held-out report cannot. The check uses the baseline's model and confidence policy.

The [evaluation workflow](../.github/workflows/evals.yml) runs live smoke checks every day. It can also be started manually with an optional golden check, which runs the featured regression check. Neither job updates benchmark snapshots.

### Evaluate the featured set with a budget

The featured set is a group of 20 recipes listed in [featured.json](../evals/featured.json). Its runner enforces a spending limit in US dollars.

```sh
npm run eval:featured -- --budget 5 --split development --out evals/runs/my-featured-run
npm run eval:featured -- --budget 5 --split held-out --out evals/runs/my-featured-run
```

Run the development split first. The held-out run freezes its policy from the development archives in the same `--out` directory. The development split uses a confidence threshold of 0.8.

The runner works as follows:

- It uses the model and rate from the dated price file `evals/prices/jev-1.13.0.json`.
- It validates every featured dataset before the first request.
- Before each request, it reserves the cost of the full per-request token allowance against the budget. It releases the unused part once the actual usage is known, and keeps the full reservation when usage is unknown.
- It disables SDK retries and stops after three consecutive provider failures.
- Both splits share one budget ledger in the output directory. Use the same `--budget` value for both commands.
- If you rerun a command, recipes already recorded in that directory are skipped.

These commands keep their archives locally. To update the repository's published evidence, add `--write-evidence` to each command and then run `make docs`. Each compressed archive receives a unique run ID. Development reports update the regression baselines. Held-out reports become the current summaries in the recipe guides. Existing recordings are not changed.

Each featured `dataset.json` declares an acceptance policy before evaluation: a confidence threshold of 0.8, at least 20 ready held-out cases, at least 95% accuracy among those ready cases, and no provider failures. A recipe that does not meet the policy remains experimental for this purpose. Meeting it shows only that the policy was met on these authored cases. It is not independent human validation and not a general claim of production readiness.

## Offline evidence audit

The audit checks that the published evidence is consistent. After `make build`, run:

```sh
npm run eval:audit
```

The audit validates current-format archives, checks each current report against its source run, and replays archives whose recipe fingerprint matches the installed code. It blocks network access. It reports stale fingerprints and historical files separately from damaged current evidence, and it fails only when current evidence is damaged or inconsistent. Historical files are listed but are not converted, validated or replayed. CI runs this check.

To keep the detailed results, run `npm run eval:audit -- --out /tmp/jev-evidence-audit.json`. The `--out` file must not already exist. The audit never overwrites a file and never updates saved accuracy claims.

Changes to shared helper code can make recipe fingerprints stale. That is not a reason to bypass the replay check. To compare fresh model responses with a saved baseline, use the live regression check described in [Repository evaluation](#repository-evaluation).

## Gateway evaluation

This separate study calls Jev through Vercel AI Gateway. The Gateway refers to the model by the alias `typesafe-ai/jev` rather than by a version number, so its results cannot join the pinned model benchmarks.

1. Set `VERCEL_GATEWAY_API_KEY` (or `AI_GATEWAY_API_KEY`) in the repository's `.env` file.
2. Run `make build`.
3. Evaluate the development split:

   ```sh
   node --env-file=.env evals/gateway.mjs --recipe text-block-role --cases evals/text-block-role/cases.jsonl --out evals/runs/my-document-evaluation/development
   ```

4. Freeze that development policy and evaluate the held-out split:

   ```sh
   node --env-file=.env evals/gateway.mjs --recipe text-block-role --cases evals/text-block-role/cases.jsonl --split held-out --development evals/runs/my-document-evaluation/development --out evals/runs/my-document-evaluation/held-out
   ```

These commands make paid calls. The development run uses a threshold of 0.8 unless you pass `--min-confidence`. The script disables SDK retries and saves every provider response with the standard evaluator. Use a new output directory for each run. The command exits with a nonzero status if any provider call fails. It also exits with a nonzero status if the returned model differs between the two splits; in that case, do not promote the policy. An unchanged alias cannot prove that the model behind it is unchanged. Spending limits are set in your provider account.

### Document datasets

The document datasets for `text-block-role` and `paragraph-boundary`, created in September 2026, are built from the public Node.js v22.20.0 Markdown documentation. The source files, their license, hashes and provenance are kept in `evals/sources/node-v22.20.0/`. To rebuild the cases offline, run `node scripts/build-ingestion-cases.mjs`.

- Labels come from the source markup and documented transformations, not from independent human review.
- All excerpts from one source document stay in the same split.
- The corpus covers heading, body and code blocks and prose boundaries in technical documentation. It does not cover all block roles, other languages, PDF layouts or OCR noise.

`evals/lib/ingestion-metrics.mjs` provides fixed rule-based baselines and descriptive intervals computed by resampling whole source documents. Unsupported classes and too few independent documents keep these recipes experimental, regardless of fixture results.

For the featured recipes `action-effects`, `completion-gate` and `context-prune`, all previously inspected cases are development and regression cases. Their held-out families are newer synthetic scenarios that share templates, so they are correlated evidence.

### Evidence in the catalog

Catalog and CLI descriptions include an `evidence` object built from the same saved reports as the website. Its `kind` describes where the labels came from and whether the measurement is current, for example `synthetic`, `public-dataset`, `human-reviewed`, `earlier` or `fixture`. The separate `experimental` flag is `true` when no current acceptance policy exists or when it was not met. A current report on a public dataset does not mean that the labels were independently reviewed.

## Compare an application workflow

The [support-routing comparison](../evals/support-routing/README.md) evaluates a whole application workflow rather than a single recipe. It uses `workflow-cases.jsonl` to compare strategies for routing a single message: keyword rules, Jev alone, and Jev with a fallback to a larger model. It records both stages, reuses the same primary Jev response for both model strategies, reports review and failure separately, and refuses to replay when a required fallback response was never recorded. Its runner is separate from the single-recipe commands.

The [web starter](../examples/support-routing/web/README.md) can also ask a follow-up question and resume the conversation. The single-message comparison does not measure that loop.

## Independent calibration study

A model is **calibrated** when its stated confidence matches how often it is right: answers given with 90% confidence should be correct about 90% of the time. Jev is reported to be trained on undisclosed synthetic data and is claimed to return calibrated probabilities. An independent study tested this claim with a synthetic dataset of emails whose statistical properties were known in advance.

The study reported the following findings:

- Jev was not necessarily calibrated on new, unseen data. It answered with near certainty (99–100%) on emails designed to be uncertain.
- Jev could give inconsistent answers to the same question asked in different ways.
- With labeled data (questions with known answers), a user can calibrate Jev's outputs, or train a comparable model of their own in about five minutes on a laptop. Calibrated Jev outperformed a self-trained model at a few hundred labeled examples, performed about equally at around 1,000, and performed worse from 5,000 onward.

The study concludes that Jev appears most useful when little or no labeled data is available, and that its outputs should still be examined critically for each domain.

Read the full write-up in [DIY Jev](https://www.steveklosterman.com/diy-jev/) by Steve Klosterman. The code and data are at [klostest/diy-jev](https://github.com/klostest/diy-jev).
