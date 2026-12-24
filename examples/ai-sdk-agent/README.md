# An AI SDK agent with Jev decisions

From the repository root, run [`make build`](../README.md#run-a-workflow) followed by `node examples/ai-sdk-agent/run.mjs`. The offline example needs no API key. A scripted agent attempts two tasks in order, running the account tests and publishing version 1.2.0. The tests pass. Publishing requires a person's approval, so the host returns `pending_approval`.

Both tools are simulated. The text model uses `MockLanguageModelV3` from `ai/test`. Add `--live` with `TYPESAFE_API_KEY` to use API quota for Jev decisions. The text model and tools remain simulated, and the publishing rule still applies.

## Follow the four steps

In [run.mjs](run.mjs), `routeModelStep` selects the `fast` candidate once for the offline run. A single `generateText` call then takes four steps.

1. `guardTools` asks Jev to review `run_tests`. The fixture allows it, and the tool records the test results in the host's `execution` object.
2. The local rule `{ publish_release: 'ask' }` blocks publishing before any model review. The blocked result appears in `steps`. Only model decisions appear in `trace`.
3. `completionCheck` marks the claim that both tasks succeeded as `unverified` because the agent supplied no evidence.
4. The agent supplies test output and acknowledges that publishing is pending. The fixture returns `incomplete`. The loop reaches its step limit.

The host checks the tool results and its own execution record. The release tool never ran, so `execution.publishedVersion` remains `null`. The application owns approval and any later execution. See the [framework adapter guide](../../docs/framework-adapters.md).
