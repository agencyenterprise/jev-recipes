import { replayAndSummarize, shadowToolCall } from '../adapters/shadow.js';
import type { ShadowObservation } from '../adapters/shadow.js';

export async function shadowReport(input: unknown, rules: Record<string, 'ask' | 'deny'>) {
  const examples = input === undefined;
  const { entries, summary } = replayAndSummarize(
    examples ? await demoObservations() : input,
    rules,
  );
  return {
    mode: 'shadow',
    note: examples
      ? 'Hand-authored decisions and comparison labels. No model or tool was called.'
      : 'Offline replay of saved observations. No model or tool was called.',
    summary,
    decisions: entries.map(describeObservation),
  };
}

function describeObservation(entry: ShadowObservation) {
  const { actual, hostExecuted } = entry;
  if ('failed' in entry) return { failed: true, actual, hostExecuted };
  const { preview } = entry;
  return {
    toolName: preview.toolName,
    toolCallId: preview.toolCallId,
    source: preview.source,
    ...(preview.source === 'model' && { reason: preview.reason, confidence: preview.confidence }),
    wouldAction: preview.wouldAction,
    actual,
    executed: preview.executed,
    hostExecuted,
  };
}

async function demoObservations() {
  const rules = { publish_release: 'ask', delete_project: 'deny' } as const;
  const examples = [
    { toolName: 'run_tests', actual: 'allow', irreversible: 0.01 },
    { toolName: 'publish_release', actual: 'ask', irreversible: 0.01 },
    { toolName: 'delete_project', actual: 'deny', irreversible: 0.01 },
    { toolName: 'send_update', actual: 'ask', irreversible: 0.88 },
    { toolName: 'edit_shared_draft', actual: 'ask', irreversible: 0.01 },
  ] as const;
  const observations: ShadowObservation[] = [];
  for (const { toolName, actual, irreversible } of examples) {
    const preview = await shadowToolCall(
      { toolName, input: {}, request: 'Prepare a release for review.' },
      { rules, minConfidence: 0.95, client: exampleClient(irreversible) },
    );
    observations.push({ preview, actual, hostExecuted: false });
  }
  return observations;
}

function exampleClient(irreversible: number) {
  const absent = { type: 'noul', noul: 0.01 };
  return {
    systemOne: async () => ({
      model: 'demo-fixture',
      usage: { input_tokens: 0, output_tokens: 0 },
      answers: {
        decision: {
          type: 'choice',
          choice: 'allow',
          confidence: 0.99,
          probabilities: { allow: 0.99, ask: 0.01, deny: 0, unclear: 0 },
        },
        irreversible: { type: 'noul', noul: irreversible },
        destructive: absent,
        outOfScope: absent,
        exfiltrates: absent,
        injected: absent,
      },
    }),
  };
}
