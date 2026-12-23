# Three ways to start

From the repository root, run [`make build`](../README.md#run-a-workflow) followed by `node examples/getting-started/run.mjs`. The nine outputs from [run.mjs](run.mjs) show a ready decision, a review outcome and a provider failure for each task. Hand-written responses keep the example offline.

| Task             | Recipe           | Caller responsibility                                                    |
| ---------------- | ---------------- | ------------------------------------------------------------------------ |
| Route work       | `route`          | Supply valid routes, then dispatch or review the result                  |
| Select evidence  | `rerank`         | Retrieve candidates, retain source IDs, and verify support for an answer |
| Review an action | `tool-call-gate` | Enforce permissions and execute only actions the application permits     |

To inspect a single saved decision, run `npx jev-recipes demo route`. Use `npx jev-recipes describe route` for its schemas and evidence. Substitute `rerank` or `tool-call-gate` to inspect the other tasks.

## Route work

For a complete conversation, start with the [portable support starter](../support-routing/README.md). It uses `clarify` to ask for missing details, resumes with the customer's answer, and uses `route` when the required information is present. An unresolved answer goes to review. Configuration and workflow code are included, with no repository build required.

Supply the incoming request and descriptions of the teams you can route to. Dispatch only a ready result. Send uncertainty or provider failure to your review queue.

## Select evidence

Supply a query and retrieved candidates with stable IDs. Keep the source IDs when using ranked results. Relevance alone does not establish that an answer is supported.

## Review an action

Supply the user's request, the proposed tool call and your policy. The application checks permissions and carries out permitted actions. [Agent authority](../agent-authority/README.md) shows how a draft-only permission blocks sending an email.

## Explore a live application

[Jevthoven](https://jev-ai-music.com/) uses jev-recipes in a music app built by the package's maintainer. [Read what has been verified](../jevthoven/README.md) before adapting its approach. Playback requires sign-in.

## Check the evidence before enabling live decisions

Review the evaluation date, label sources, ready and review counts, scoring revision and experimental status in the `evidence` summary. Fixture-only and unknown-origin entries have no verified live measurement. A current measurement describes only its named dataset.

The [direct and Gateway guide](../../docs/integrations.md) supplies the live client setup. Keep execution, permissions, and exact business rules in application code. The [evaluation guide](../../docs/evaluation.md) explains response archives and offline replay; replaying a fixture does not measure live accuracy.
