import { fixture } from './fixtures.mjs';

export function simulation({ id, title, summary, input, steps, outcome, replay }) {
  const sequence = Object.entries(steps).map(([name, step]) => ({ name, ...step }));
  return {
    id,
    title,
    summary,
    kind: 'Simulation',
    model: 'Offline fixture',
    source: `examples/${id}/example.mjs`,
    recipes: [...new Set(sequence.map((step) => step.recipe))],
    scenarios: [{ label: title, input, steps: sequence, outcome }],
    replay: () => playScenario(steps, replay),
  };
}

async function playScenario(steps, replay) {
  const results = {};
  const scene = await replay(decide);
  return { scene, results };

  async function decide(name, recipe) {
    const { input, answers } = steps[name];
    const respond = fixture(answers);
    const client = { systemOne: async (request) => respond(request) };
    const result = await recipe(input, { client });
    results[name] = result;
    return result;
  }
}
