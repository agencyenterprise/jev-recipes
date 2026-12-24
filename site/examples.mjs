import { examples } from './examples-data.mjs';
import { choices } from './choices.mjs';
import { source } from './pages.mjs';
import { escapeHtml as html } from './render.js';

const directory = '/typesafeai-examples/';

export function examplePages() {
  return [
    {
      path: directory,
      title: 'TypeSafe AI examples | Jev recipes',
      summary:
        'Explore Jev recipes for support tickets, AI agents, games and more. Compare inputs, recipe decisions and outcomes in offline examples.',
      type: 'CollectionPage',
      content: exampleDirectory(),
    },
    ...examples.map((example) => ({
      path: directory + example.id + '/',
      title: `${example.title} | TypeSafe AI examples | Jev recipes`,
      summary: example.summary,
      ...(example.replay ? { simulation: example } : { content: exampleDetail(example) }),
    })),
  ];
}

function exampleDirectory() {
  return `<header class="showcase-heading">
      <h1>Jev examples</h1>
      <p>Play a simulation or step through a saved example to see what each recipe decides and what the app does next.</p>
    </header>
    <div class="example-search" hidden>
      <input type="search" aria-label="Search examples" placeholder="Search tasks or recipes" />
      <span role="status">${examples.length} examples</span>
    </div>
    <div class="example-columns" aria-hidden="true"><span>Example</span><span>Recipes used</span><span>Jev model</span></div>
    <ul class="example-list">${examples.map(exampleRow).join('')}</ul>
    <p class="empty-search" hidden>No matching examples. <button type="button">Clear search</button></p>
    <p class="example-note">Offline fixtures use saved responses. <a href="/typesafeai-benchmark/">Compare results from live Jev runs</a>.</p>`;
}

function exampleRow(example) {
  const keywords = example.scenarios
    .flatMap(({ label, input, outcome }) => [label, input, outcome])
    .join(' ');
  return `<li class="example-row" data-keywords="${html(example.id + ' ' + keywords)}">
    <div><h2><a href="${directory}${html(example.id)}/">${example.replay ? '<span class="play-mark" aria-label="Play simulation">▶</span>' : ''}${html(example.title)}</a></h2> <p>${html(example.summary)}</p></div>
    <div class="example-recipes"><span class="column-label">Recipes used</span>${recipeLinks(example)}</div>
    <div class="example-model"><span class="column-label">Jev model</span>${html(example.model)}</div>
  </li>`;
}

function recipeLinks(example) {
  return example.recipes.map((id) => `<a href="/recipes/${html(id)}/">${html(id)}</a>`).join(' ');
}

function exampleDetail(example) {
  const setup =
    example.id === 'integrations'
      ? '/docs/integrations/'
      : `${source}/tree/main/examples/${html(example.id)}/`;
  const scenarios = example.scenarios.map((scenario) => ({
    label: scenario.label,
    content: scenarioSteps(scenario),
  }));
  return `<article class="example-detail">
    <a class="back-link" href="${directory}">← All examples</a>
    <header class="showcase-heading"><h1>${html(example.title)}</h1><p>${html(example.summary)}</p></header>
    <dl class="example-facts">
      <div><dt>Recipes used</dt><dd class="example-recipes">${recipeLinks(example)}</dd></div>
      <div><dt>Jev model</dt><dd>${html(example.model)}</dd></div>
    </dl>
    <h2>${html(example.kind)}</h2>
    ${choices('Choose a scenario', scenarios)}
    <p class="example-note">These steps use saved responses. Switching scenarios makes no model calls.</p>
    <div class="example-links">
      <a href="${source}/blob/main/${html(example.source)}" target="_blank" rel="noopener noreferrer">View source ↗</a>
      <a href="${setup}"${setup.startsWith(source) ? ' target="_blank" rel="noopener noreferrer"' : ''}>Setup guide</a>
    </div>
  </article>`;
}

function scenarioSteps({ input, steps, outcome }) {
  return `<ol class="decision-steps">
    <li><strong>Input</strong><p>${html(input)}</p></li>
    ${steps.map((step) => `<li><a href="/recipes/${html(step.recipe)}/">${html(step.recipe)}</a><p>${html(step.decision)}</p></li>`).join('')}
    <li><strong>Outcome</strong><p>${html(outcome)}</p></li>
  </ol>`;
}
