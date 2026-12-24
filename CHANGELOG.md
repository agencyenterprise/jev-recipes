# Changelog

## 0.10.0 (unreleased)

An agent can be confident that an edit is appropriate and still be unsure whether it can be undone. **In 0.10.0, that uncertainty requires approval even when the model returns a confident `allow` verdict.**

The release also introduces shadow mode to compare proposed actions with your team's decisions. New evaluation reports show which individual decisions changed, even when overall accuracy stayed the same.

### What changes for existing users

| If you use          | What changes in 0.10.0                                                                               | What to do when upgrading                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `toolCallGate`      | Automatic execution requires confidence that the action is reversible.                               | Check `decision.action` before running the tool.                                       |
| `completionGate`    | The recipe distinguishes evidence of failure from a lack of evidence.                                | Use the verdict to decide whether to finish work, request proof or clarify the task.   |
| AI SDK or LangChain | Guards can apply local rules and preview calls. They also isolate reviewed arguments from callbacks. | Check input types and handle the new guard outputs.                                    |
| TypeScript          | `route` infers route names. A recipe tool can return `null`.                                         | Narrow by `status` and check nullable outputs.                                         |
| Saved evaluations   | New policies detect reuse of development cases.                                                      | Keep your archives. Generate a new `policy.json` before your next held-out evaluation. |

### Decision rules

#### When may a tool run?

`toolCallGate` asks two questions. Is the proposed action within the user's request and policy? Can its effects be undone? Both answers must be affirmative and meet the confidence threshold for `action` to be `allow`.

**Illustrative example.** Suppose an agent proposes editing a shared draft and the application requires 95% confidence.

| Result                      | Value    | Interpretation                                       |
| --------------------------- | -------- | ---------------------------------------------------- |
| `verdict`                   | `allow`  | Jev judges the edit permissible with 99% confidence. |
| `status`                    | `ready`  | The verdict meets the 95% threshold.                 |
| `risks.irreversible.status` | `review` | Jev is only 88% confident the edit can be undone.    |
| `action`                    | `ask`    | The application should pause for approval.           |

In 0.9.17 this edit could run automatically. In 0.10.0 the adapter pauses it. The distinction matters because `status` describes confidence in the verdict, while **`decision.action` determines how the guard responds**.

- `allow` permits execution subject to the application's own permission checks.
- `ask` pauses execution. Your application handles approval and any later retry.
- `deny` refuses the call.

If the review fails, keep the call on hold. Other risk labels, such as `destructive`, remain advisory.

#### What establishes completion?

`completionGate` evaluates a claim against the task and the evidence supplied. Consider an agent reporting that it finished a testing task.

| Evidence available                                           | Verdict      | Appropriate response                         |
| ------------------------------------------------------------ | ------------ | -------------------------------------------- |
| The report shows a required test failed.                     | `incomplete` | Correct the failure.                         |
| The agent claims success without showing results.            | `unverified` | Request the test results.                    |
| The instructions refer to a suite that cannot be identified. | `unclear`    | Clarify which suite is required.             |
| The results show that every required test passed.            | `complete`   | Accept only if the decision is also `ready`. |

The completion tool sets `accepted` only when `status === 'ready'` and `verdict === 'complete'`. An `unclear` verdict always requires review.

### Testing a policy in shadow mode

**Shadow mode** records what a guard would do without executing the proposed tool. It lets you compare a proposed policy with decisions your team already makes.

#### Testing an approval rule offline

The CLI includes five hand-written examples. These commands run offline after installation.

```sh
npx jev-recipes shadow
npx jev-recipes shadow --ask edit_shared_draft
```

The simulated response assigns 99% confidence to both assessments of the draft edit. The guard would allow it, while the team would require approval. Adding the rule for `edit_shared_draft` reduces `unexpectedAllows` from one to zero. The other four decisions stay the same.

The result measures **agreement with the team**. A disagreement alone cannot establish which decision was correct. The new rule would also send every future call with that name for approval, including edits the team might ordinarily allow.

#### Applying the comparison to your own workflow

| Purpose                     | Method                                                | What executes                                                   |
| --------------------------- | ----------------------------------------------------- | --------------------------------------------------------------- |
| Simulate an agent's actions | Pass `mode: 'shadow'` and `onShadow` to `guardTools`. | Every wrapped tool stays idle, even for `wouldAction: 'allow'`. |
| Observe an active workflow  | Pass a copy of the proposal to `shadowToolCall`.      | The existing application retains control of execution.          |

This example applies the same local rule to a copy of the proposed edit. It requires no model call.

```js
import { shadowToolCall, summarizeShadow } from 'jev-recipes/evaluation';

const preview = await shadowToolCall(
  { toolName: 'edit_shared_draft', input: {}, request: 'Prepare a release for review.' },
  { rules: { edit_shared_draft: 'ask' } },
);

const observations = [{ preview, actual: 'ask', hostExecuted: false }];
const summary = summarizeShadow(observations);
```

Each observation separates the proposed action (`preview.wouldAction`), the team's decision (`actual`) and whether the application ran the tool (`hostExecuted`). Record a failed review as `{ failed: true }`.

Save the full observations array as JSON. To test another rule offline, use `replayShadow(observations, rules)` from `jev-recipes/evaluation` or the CLI.

```sh
npx jev-recipes shadow ./observations.json --deny edit_shared_draft
```

Use `-` for standard input. Replay cannot recover a model decision that a local rule skipped. See the [shadow mode walkthrough](docs/evaluation.md#preview-tool-calls-in-shadow-mode).

### Interpreting the evidence

#### What the package measures

All 248 recipes include development measurements and remain experimental. Most use synthetic labels. Development cases help select thresholds, so performance on those same cases can overstate accuracy on new requests.

Use `listRecipes()`, `describeRecipe()` or the following offline commands to [inspect the evidence](docs/evaluation.md#inspect-the-evidence-behind-a-recipe).

| Offline command                             | What you can inspect                                                                                             |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `npx jev-recipes evidence`                  | How many measurements match the installed recipes and scoring method, plus totals by data split and label source |
| `npx jev-recipes evidence route`            | Model, cases and limitations for one recipe. Earlier results appear under `historicalMeasurement`.               |
| `npx jev-recipes demo route --compare`      | Three hand-written examples illustrating a clear match, a low-confidence suggestion and an unmatched request     |
| `npx jev-recipes demo route-many --compare` | The effect of three confidence thresholds on the same recorded responses                                         |

#### Why the unit of analysis matters

The [recorded routing example](docs/evaluation.md#how-many-tickets-would-go-to-the-wrong-team) contains 217 tickets in 87 batches evaluated with Jev 1.13.0. At a 90% confidence threshold, the same responses yield two different error counts.

| Unit of analysis   | Total | Ready | Held for review | Errors among ready results |
| ------------------ | ----: | ----: | --------------: | -------------------------: |
| Batches            |    87 |    43 |              44 |                          0 |
| Individual tickets |   217 |   164 |              53 |                          2 |

A batch goes to review if any ticket needs review. Both incorrect assignments were individually ready but belonged to batches held for review. A system that dispatches each ready ticket separately would have sent two tickets to the wrong team. Raising the threshold to 95% would have added 11 reviews without preventing either error.

**Measure errors and review volume at the level where your application acts.** The labels in this example lacked independent review. To estimate performance in your workflow, use independently labeled cases set aside before choosing a threshold.

### Migration reference

#### Installation and compatibility

The range `^0.9.17` excludes `0.10.0`. Once published, install the new version explicitly.

```sh
npm install jev-recipes@0.10.0
npx jev-recipes --version
```

Existing imports and CLI commands remain available. The package still uses ES modules and requires Node.js 22.23.4 or newer. Optional framework dependencies and default model selection are unchanged.

#### AI SDK and LangChain

Both `jev-recipes/ai-sdk` and `jev-recipes/langchain` support [shadow mode and local rules](docs/framework-adapters.md#shadow-mode-and-tool-rules).

- **Rules.** Exact tool names accept `ask` or `deny`. A match skips Jev, `onDecision` and execution. In shadow mode, `onShadow` still receives the preview. Unmatched calls can consume model quota.
- **Enforcement.** `guardTools` validates the mode, rules and tool names when you wrap the tools. Rebuild the wrapper to change rules. To resume enforcement, remove `onShadow` and omit `mode` or set it to `'enforce'`.
- **Inputs.** Allowed tools receive a copy of the JSON arguments Jev reviewed. Convert dates and maps first. Nested `undefined`, `NaN`, class instances and circular references fail validation. A tool without arguments can receive `undefined`.
- **Isolation.** Guard and completion callbacks receive copies. Changing `onDecision` events cannot alter the decision or arguments. Changes a custom client makes to review criteria stay within that call. Guards check for cancellation before and after review.

**AI SDK.** Shadow mode and tools with rules require a local `execute` function. The wrapper rejects provider-managed tools in these cases and removes input callbacks. SDK approval can pause a call before a preview exists. Read direct calls to a guarded `execute` with `for await`.

**LangChain.** Supply `request` when wrapping tools. Review precedes the original tool's validation and transformations. With a tool-call ID, read a block or preview from the JSON in `ToolMessage.content`. Otherwise you receive the object directly.

Preserve the complete guard result in conversation history. The `kind` field identifies the source.

| `kind`                                 | Meaning                                                             |
| -------------------------------------- | ------------------------------------------------------------------- |
| `jev-recipes/blocked-tool-output`      | The model review produced an `action` of `ask` or `deny`.           |
| `jev-recipes/rule-blocked-tool-output` | A local rule determined the `action`. There is no model confidence. |
| `jev-recipes/shadow-tool-output`       | A preview records `source`, `wouldAction` and `executed: false`.    |

#### TypeScript

`route` infers names from the supplied keys. With `billing` and `technical`, checking `decision.status === 'ready'` narrows `decision.route` to `'billing' | 'technical'`. During review, `route` is `null` even if `suggestedRoute` contains a name. The existing `RouteResult` type remains available.

Let `guardTools` infer its return type from the options. Check `RecipeToolOutput` for `null` before reading fields. For example, `game-action` can return `null` when there are no legal moves.

#### Saved evaluations and held-out data

Choose a threshold on **development cases**. Freeze that choice in `policy.json` before testing on **held-out cases** reserved for an independent evaluation. Version 0.10.0 uses the new policy to detect reuse of development cases across files.

Valid 0.9.17 archives remain readable with archive format 2 and scoring revision 2. Use a new output directory for each run. **Replay works offline. Each `evaluate` command calls the model, requires `TYPESAFE_API_KEY` and uses quota.**

**For an unchanged recipe**, replay a compatible development archive to generate the new policy. This example uses `route`.

```sh
npx jev-recipes replay ./results/development --out ./results/refrozen
```

Use the `policy.json` written to the output directory. The `policy` printed to the terminal describes the replay input.

```sh
npx jev-recipes evaluate route --cases ./routing-cases.jsonl --split held-out --policy ./results/refrozen/policy.json --out ./results/held-out
```

**For a changed recipe**, including `tool-call-gate` and `completion-gate`, run a fresh development evaluation. To replay the old implementation, use the package version that recorded it.

```sh
npx jev-recipes evaluate tool-call-gate --cases ./tool-cases.jsonl --split development --out ./results/tool-development
```

This writes `./results/tool-development/policy.json`. Both migration paths apply the same [checks for held-out cases](docs/evaluation.md#keep-held-out-cases-held-out).

- Use the same `--model` value as the development run. If you omitted it then, omit it again.
- For adjustable recipes, set `--min-confidence` during development or replay. Do not combine it with `--policy` or retune on held-out results.
- Keep case IDs, families and inputs separate across splits. Reordering keys, changing `minConfidence` or adding undeclared fields still counts as reusing the input. In a shared file, development cases must match the frozen data.

In JavaScript, use `freezePolicy(developmentRun)` from `jev-recipes/evaluation`. The policy includes `selectedOn.developmentKeys` and `selectedOn.policyFingerprint`.

#### Report readers

Loading an archive now rebuilds reports from the case records. Missing, duplicate or inconsistent records can cause validation errors. Comparisons require matching recipes, scoring revisions, splits, case IDs, answer keys and full saved inputs, including case-level `minConfidence`.

Allow older reports to omit the following fields.

| Field                                                               | Interpretation                                                                                                                                                   |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `changed[].changedFields`                                           | Identifies top-level decisions that changed, even when overall accuracy stayed constant. A confidence change alone does not count.                               |
| `report.actions` for `tool-call-gate`                               | Counts `allow`, `ask` and `deny` among completed cases. Compare `before.action` with `after.action` for individual changes.                                      |
| `report.tickets` and `report.thresholds[].tickets` for `route-many` | Count individual tickets overall and at each threshold. Among ready tickets, `wrongReady` counts incorrect assignments and `unknownReady` counts missing labels. |
