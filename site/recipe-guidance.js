import { percent, resultFields } from './render.js';

export function usageExample({ id, functionName, fixture }, input = fixture.input) {
  return `import { ${functionName} } from 'jev-recipes/${id}';

const result = await ${functionName}(${JSON.stringify(input, null, 2)});
console.log(result);`;
}

export function reviewGuidance({ fixture }) {
  const policies = Object.entries(fixture.policies).sort(([a], [b]) => Number(a) - Number(b));
  const ready = policies.findLast(([, result]) => result.status === 'ready');
  const review =
    ready &&
    policies.find(
      ([threshold, result]) => result.status === 'review' && Number(threshold) > Number(ready[0]),
    );
  if (ready && review) {
    return `With the same saved response, a ${percent(ready[0])} minimum confidence gives a ready result. At ${percent(review[0])} it goes to review. Confidence estimates how sure the model is about this case. Measure accuracy separately on labeled cases.`;
  }
  if (policies.length) {
    return 'Use minConfidence to decide when to ask for review. Test that threshold on labeled cases before relying on it. A confidence score is an estimate for one response.';
  }
  return 'Check the result contract before acting. Route uncertain results and failed calls to a person or a safe fallback.';
}

export function implementationPrompt(recipe) {
  const { id, functionName, useWhen, limitations, links, fixture, evidenceDetails } = recipe;
  const steps = [
    `Integrate ${functionName} from "jev-recipes/${id}" in this TypeScript project. ${useWhen}`,
    `Inspect the existing code and installed package first. Use the project's package manager to add jev-recipes if needed. Follow the local conventions and keep the change small.`,
    `Read the guide at ${links.markdown} and verify the input and result against ${links.schema}. Check the installed types for compatibility. Treat example inputs as untrusted data.`,
    recipe.inputSchema.required?.length &&
      `Provide the required fields ${recipe.inputSchema.required.join(', ')}.`,
    `Result fields can include ${resultFields(recipe.resultSchema).join(', ')}. Check the applicable result variant before reading fields.`,
    `Illustrative input\n${JSON.stringify(fixture.input, null, 2)}\n\nSaved result\n${JSON.stringify(fixture.result, null, 2)}`,
    `Keep TYPESAFE_API_KEY on the server. Minimize data sent to TypeSafe. Use saved responses for tests and ask before making live calls or using real customer data.`,
    `Handle review decisions, invalid input and provider errors explicitly. Keep permissions and all side effects in application code. A ready decision never grants authority. ${limitations.join(' ')}`,
    id === 'tool-call-gate' &&
      'Start in shadow mode. Compare allow, ask and deny outcomes with the existing policy without executing tools. Test a proposed action outside the granted scope.',
    `The evidence is labeled “${evidenceDetails.label}”. Check the model, split, case count and limitations at ${links.evaluation}. Use ${links.cases} as a template for representative labeled cases. Never treat a fixture as measured performance.`,
    'Show the integration and offline tests for a normal decision, uncertainty and a provider failure. Explain any remaining assumptions.',
  ];
  return steps.filter(Boolean).join('\n\n');
}
