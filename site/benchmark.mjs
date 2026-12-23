import { choices } from './choices.mjs';
import { escapeHtml as html } from './render.js';

const directory = '/typesafeai-benchmark/';
const format = new Intl.NumberFormat('en-US').format;
const modelName = (run) => run.model.replace('jev-', 'Jev ');
const snapshotName = (run) => `${modelName(run)} · ${run.date}`;

export function benchmarkPages(benchmarks) {
  const initial = benchmarks[0];
  return [
    {
      path: directory,
      title: 'TypeSafe AI Jev benchmark | Jev recipes',
      summary:
        'Compare Jev model versions on the same recipe cases. See which decisions improved, which regressed and how confidence affects ticket routing.',
      content: `<h1>Jev benchmark</h1>
      <p class="model-pair">${html(snapshotName(initial.before))} → ${html(snapshotName(initial.after))}</p>
      ${modelPicker(benchmarks)}
      <div data-comparison>${comparison(initial)}</div>
      ${benchmarkQuestions()}`,
    },
  ];
}

function modelPicker(benchmarks) {
  const models = new Map();
  const hasPinned = benchmarks.some(({ id }) => id.startsWith('pinned-'));
  const pairs = benchmarks.map(({ id, before, after }) => {
    const source = id.startsWith('pinned-') ? 'pinned' : 'historical';
    const key = (version) => [source, version.model, version.date].join('-');
    const label = (version) =>
      snapshotName(version) + (hasPinned && source === 'historical' ? ' (historical)' : '');
    models.set(key(before), label(before));
    return `<option value="${html(key(after))}" data-before="${html(key(before))}" data-pair="${html(id)}">${html(label(after))}</option>`;
  });
  const options = [...models].map(
    ([key, label]) => `<option value="${html(key)}">${html(label)}</option>`,
  );
  return `<div class="model-picker" hidden>
    <label>From<select>${options.join('')}</select></label>
    <button type="button" aria-label="Swap models" title="Swap models">⇄</button>
    <label>To<select>${pairs.join('')}</select></label>
    <span role="status"></span>
  </div>`;
}

export function comparison(benchmark) {
  const views = [{ label: 'Recipe changes', content: recipeChanges(benchmark) }];
  if (benchmark.tickets.length)
    views.push({ label: 'Ticket decisions', content: ticketDecisions(benchmark) });
  return `${choices('Chart', views)}
    ${runDetails(benchmark)}
    <div class="benchmark-source">
      <a href="${directory}${html(benchmark.id)}.json" download>Download data ↓</a>
      <a href="/docs/evaluation/">Evaluation guide</a>
    </div>`;
}

function recipeChanges({ recipes }) {
  const changes = (recipe) => recipe.gains + recipe.losses;
  const columns = recipes.toSorted(
    (a, b) => changes(b) - changes(a) || a.id.localeCompare(b.id, 'en'),
  );
  const max = Math.max(1, ...columns.flatMap(({ gains, losses }) => [gains, losses]));
  const metric = (label, value) =>
    `<tr><th scope="row">${label}</th>${columns.map((recipe) => `<td>${value(recipe)}</td>`).join('')}</tr>`;

  return `<div class="recipe-chart">
    <div class="chart-controls" hidden>
      <input type="search" aria-label="Search recipes" placeholder="Search recipes" aria-controls="recipe-results">
      <span role="status"></span>
      <button type="button" aria-label="Previous recipes" aria-controls="recipe-results">←</button>
      <button type="button" aria-label="Next recipes" aria-controls="recipe-results">→</button>
    </div>
    <div class="recipe-matrix" role="region" aria-label="Recipe comparison" tabindex="0">
      <table id="recipe-results" aria-label="Changes in correctness by recipe">
        <thead><tr><th scope="col">Recipe</th>${columns
          .map(({ id }) => `<th scope="col"><a href="/recipes/${html(id)}/">${html(id)}</a></th>`)
          .join('')}</tr></thead>
        <tbody>
          ${metric('Lost / gained', (recipe) => changesAroundZero(recipe, max))}
          ${metric('Correct', correctPair)}
          ${metric('Cases', (recipe) => format(recipe.cases))}
        </tbody>
      </table>
      <p class="no-recipes" hidden>No matches. Try another recipe name.</p>
    </div>
  </div>
  ${recipeKey(columns)}`;
}

function changesAroundZero({ losses, gains }, max) {
  if (!losses && !gains) return '<span class="no-change">0</span>';
  return `<span class="change-bars" role="img" aria-label="${format(losses)} lost, ${format(gains)} gained">
    <span class="loss"><span>${losses ? format(losses) : ''}</span>${bar(losses, max)}</span>
    <span class="gain">${bar(gains, max)}<span>${gains ? format(gains) : ''}</span></span>
  </span>`;
}

function correctPair({ before, after }) {
  const change = after.correct - before.correct;
  const direction = change > 0 ? 'gain' : change < 0 ? 'loss' : '';
  return `<span class="score-pair"><span>${format(before.correct)}</span><span>→</span><span class="${direction}">${format(after.correct)}</span></span>`;
}

function bar(value, max) {
  return `<svg aria-hidden="true" width="100%" height="10" focusable="false"><rect width="${(100 * value) / max}%" height="10" fill="currentColor" rx="2"/></svg>`;
}

function ticketDecisions(benchmark) {
  const { tickets, before, after } = benchmark;
  const labelFor = before.model === after.model ? snapshotName : modelName;
  const total = tickets[0].before.ready + tickets[0].before.review;
  function metric(ticket, key, label) {
    return `<div class="ticket-metric"><h3>${label}</h3>
      ${ticketBar(labelFor(before), ticket.before[key], total)}
      ${ticketBar(labelFor(after), ticket.after[key], total)}
    </div>`;
  }
  const thresholds = tickets.map((ticket) => ({
    label: `${Math.round(ticket.cutoff * 100)}%`,
    content: `${metric(ticket, 'ready', 'Ready')}
      ${metric(ticket, 'review', 'For review')}
      ${metric(ticket, 'wrongReady', 'Wrong but ready')}`,
  }));
  return `<div class="thresholds"><h3>Minimum confidence</h3>
    ${choices('Minimum confidence', thresholds)}</div>
    <section class="chart-key">
      <h2>Key</h2>
      <div class="legend">
        <span class="baseline">${html(labelFor(before))}</span><span class="candidate">${html(labelFor(after))}</span>
      </div>
      <p>${format(total)} tickets · <a href="/recipes/route-many/">route-many</a> · Wrong but ready counts incorrect routes within Ready.</p>
    </section>`;
}

function ticketBar(label, count, total) {
  return `<div class="ticket-bar">
    <span>${html(label)}</span>${bar(count, total)}<strong>${count}</strong>
  </div>`;
}

function recipeKey(recipes) {
  const sum = (value) => format(recipes.reduce((total, row) => total + value(row), 0));
  const correct = (side) => sum((row) => row[side].correct);
  return `<section class="chart-key">
    <h2>Key <span>Totals for all ${recipes.length} ${recipes.length === 1 ? 'recipe' : 'recipes'}</span></h2>
    <dl>
      <div><dt class="loss">Lost <strong>${sum((row) => row.losses)}</strong></dt><dd>Correct answers that became incorrect.</dd></div>
      <div><dt class="gain">Gained <strong>${sum((row) => row.gains)}</strong></dt><dd>Incorrect answers that became correct.</dd></div>
      <div><dt>Correct <strong>${correct('before')} → ${correct('after')}</strong></dt><dd>Answers matching the expected result, from the first model to the second.</dd></div>
      <div><dt>Cases <strong>${sum((row) => row.cases)}</strong></dt><dd>Test inputs with expected answers. A batch counts as one case.</dd></div>
    </dl>
  </section>`;
}

function runDetails({ id, before, after, excluded, split, recipes }) {
  const run = (version) =>
    `${html(modelName(version))} · ${html(version.date)} · jev-recipes ${html(version.packageVersion)}`;
  const total = (side, field) => format(recipes.reduce((sum, row) => sum + row[side][field], 0));
  const pair = (field) => `${total('before', field)} → ${total('after', field)}`;
  return `<details class="run-details">
    <summary>Run details <span>${id.startsWith('pinned-') ? 'Pinned models' : 'Historical provider defaults'} · ${html(split)} cases</span></summary>
    <p>${run(before)}<br/>${run(after)}</p>
    <p>Wrong but ready ${pair('wrongReady')} · Failed cases ${pair('failed')}</p>
    ${excluded.length ? `<p>Excluded from this comparison · ${excluded.map(html).join(', ')}</p>` : ''}
  </details>`;
}

function benchmarkQuestions() {
  const questions = [
    [
      'Which snapshots can I compare?',
      'Each date is the day that the model answered the questions, in UTC. Choose a starting run to see compatible snapshots. You can compare the same pinned model on different dates or swap the runs to reverse the chart. We compare historical defaults only with each other. Pinned runs must share a scoring revision and have at least one recipe tested under identical conditions. We omit any recipe without a match.',
    ],
    [
      'What is a test case?',
      'One input and its expected answer make up a case. For example, a support ticket might say “I was charged twice” and the expected route might be billing. Both models see the same input. If a recipe routes ten tickets at once, the whole batch counts as one case in the recipe chart.',
    ],
    [
      'Can a new case be tested on an older model?',
      'Yes, while that version is available and supports the recipe. We have to run the new case on both versions. Adding a test file alone cannot change a past score.',
    ],
    [
      'What does a bar count?',
      'Red extends left for answers that became incorrect. Green extends right for answers that became correct. Both can happen in one recipe, even if its total stays the same. The chart puts the most changes first. A zero means no answer switched between correct and incorrect. Confidence or readiness may still have changed. Failed calls are counted separately.',
    ],
    [
      'Why does the chart cover only part of the catalog?',
      'We match archived live runs with the same recipe implementation, dataset, inputs, answer key, split, policy and scoring revision. We check the cases against the public dataset and replay saved responses offline. Only recipes with a comparable pair appear here.',
    ],
    [
      'Does this show which model is better?',
      'These are historical development cases. They include synthetic examples and cases with unspecified origins. Dates and library versions differ, and one run per model cannot establish repeatability or isolate the effect of a model update. Use held-out cases from your own workflow before changing a production decision.',
    ],
    [
      'What does “wrong but ready” mean?',
      'The recipe marked a result ready even though it missed the expected answer. A ready result can still be wrong at high confidence. Your application decides whether to act, ask for review or run another check.',
    ],
    [
      'Why are ticket counts different?',
      'The recipe chart scores each batch as one case. The ticket chart counts individual tickets inside each batch. Changing the confidence cutoff reuses the saved scores. A higher cutoff can send more tickets to review while still letting confident mistakes through.',
    ],
    [
      'Where do the numbers come from?',
      'The first comparison records which models Jev selected by default on two dates. New comparisons require explicit model versions approved by the project. We check the request and response for each call. Downloads contain aggregate counts. Opening this page makes no model calls.',
    ],
  ];
  return `<section class="benchmark-faq"><h2>Frequently asked questions</h2>
    ${questions.map(([question, answer]) => `<details><summary>${html(question)}</summary><p>${html(answer)}</p></details>`).join('')}
  </section>`;
}
