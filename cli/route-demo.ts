import { route, routeInputSchema } from '../recipes/route/index.js';
import type { DemoFixture } from './schema.js';

export async function compareRouteDemo({ input, response }: DemoFixture) {
  const { routes, request, minConfidence } = routeInputSchema.parse(input);
  const scenarios = [
    { label: 'Clear match', request, answer: response.answers.route },
    {
      label: 'Low confidence',
      request: 'The payment page froze. Was I charged?',
      answer: {
        type: 'choice',
        choice: 'technical',
        confidence: 0.6,
        probabilities: { billing: 0.32, technical: 0.63, __review__: 0.05 },
      },
    },
    {
      label: 'No matching route',
      request: 'Are you hiring designers?',
      answer: {
        type: 'choice',
        choice: '__review__',
        confidence: 0.95,
        probabilities: { billing: 0.01, technical: 0.02, __review__: 0.97 },
      },
    },
  ];

  const cases = [];
  for (const { label, request, answer } of scenarios) {
    const client = { systemOne: async () => ({ ...response, answers: { route: answer } }) };
    const result = await route({ request, routes, minConfidence }, { client });
    const { status, suggestedRoute, confidence } = result;
    cases.push({ label, request, status, route: result.route, suggestedRoute, confidence });
  }

  return {
    mode: 'demo',
    recipe: 'route',
    note: 'Hand-authored examples. No model was called. Only dispatch a ready route.',
    routes,
    minConfidence,
    cases,
  };
}
