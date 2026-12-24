import { examples } from './examples-data.mjs';
import { source } from './pages.mjs';

export function recipeResources(id, origin) {
  const guide = `${origin}/recipes/${id}/`;
  const links = {
    guide,
    markdown: guide + 'index.md',
    schema: guide + 'schema.json',
    evaluation: guide + 'evaluation.json',
    examples: guide + 'examples.json',
    cases: guide + 'cases.jsonl',
    benchmark: `${origin}/typesafeai-benchmark/?recipe=${id}`,
    source: `${source}/tree/main/recipes/${id}`,
  };
  const scenarios = examples
    .filter((example) => example.recipes.includes(id))
    .map(({ id, title, model, kind, summary }) => ({
      id,
      title,
      model,
      kind,
      summary,
      path: `/typesafeai-examples/${id}/`,
    }));
  return { links, scenarios };
}

export function recipeDocuments(recipe) {
  const { id, links, inputSchema, resultSchema, fixture, scenarios } = recipe;
  return {
    schema: { id, input: inputSchema, result: resultSchema },
    evaluation: {
      id,
      evidence: recipe.evidenceDetails,
      measurement: recipe.measured,
      benchmarks: recipe.benchmarks,
      cases: links.cases,
      report: links.report ?? null,
    },
    examples: {
      id,
      offline: {
        command: `npx jev-recipes demo ${id}`,
        input: fixture.input,
        result: fixture.result,
      },
      scenarios: scenarios.map(({ path, ...example }) => ({
        ...example,
        url: new URL(path, links.guide).href,
      })),
    },
  };
}

export function markdownResources({ links, evidenceDetails, updatedAt }) {
  const resources = [
    ['Canonical guide', links.guide],
    ['Input and result schemas', links.schema],
    ['Saved example and scenarios', links.examples],
    ['Evaluation evidence', links.evaluation],
    ['Development cases template', links.cases],
    ['Compare model versions', links.benchmark],
  ];
  return [
    '## Recipe resources',
    '',
    `${evidenceDetails.label}. Last updated ${updatedAt}.`,
    '',
    ...resources.map(([label, url]) => `- [${label}](${url})`),
  ].join('\n');
}
