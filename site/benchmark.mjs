import { choices } from './choices.mjs';
import { source } from './pages.mjs';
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
      <p class="model-pair">${html(comparisonName(initial))}</p>
      ${modelPicker(benchmarks)}
      <div data-comparison>${comparison(initial)}</div>
      ${benchmarkQuestions()}`,
    },
  ];
}

export function comparisonName({ id, before, after }) {
  const label = before.model === after.model ? snapshotName : modelName;
  const historical = id.startsWith('pinned-') ? '' : ' · Historical';
  return `${label(before)} → ${label(after)}${historical}`;
}

function modelPicker(benchmarks) {
  const initial = benchmarks[0];
  const groups = [
    ['Pinned versions', benchmarks.filter(({ id }) => id.startsWith('pinned-'))],
    ['Historical defaults', benchmarks.filter(({ id }) => !id.startsWith('pinned-'))],
  ];
  const options = groups
    .filter(([, pairs]) => pairs.length)
    .map(([label, pairs]) => modelOptions(label, pairs, initial));

  return `<details class="model-picker" hidden>
    <summary>
      <span class="model-pair">${html(comparisonName(initial))}</span>
      <span class="change-models">Change models</span>
    </summary>
    <div class="model-options">
      <label>Baseline<select>${options.map(({ baselines }) => baselines).join('')}</select></label>
      <label>Compare with<select>${options.map(({ comparisons }) => comparisons).join('')}</select></label>
    </div>
    <span role="status"></span>
  </details>`;
}

function modelOptions(label, pairs, initial) {
  const key = (run) => `${label}-${run.model}-${run.date}`;
  const baselines = new Map(pairs.map(({ before }) => [key(before), before]));
  const versions = [...baselines.values()].sort(byVersion);
  const runs = Map.groupBy(versions, (run) => run.model);
  const name = (run) => (runs.get(run.model)?.length > 1 ? snapshotName(run) : modelName(run));
  const selected = pairs.includes(initial) ? key(initial.before) : null;
  const baseline = versions.map((run) => {
    const active = selected === key(run) ? ' selected' : '';
    return `<option value="${html(key(run))}"${active}>${html(name(run))}</option>`;
  });
  const comparisons = pairs
    .toSorted((a, b) => byVersion(a.after, b.after))
    .map(({ id, before, after }) => {
      const active = id === initial.id ? ' selected' : '';
      return `<option value="${html(key(after))}" data-before="${html(key(before))}" data-pair="${html(id)}"${active}>${html(name(after))}</option>`;
    });
  return {
    baselines: `<optgroup label="${label}">${baseline.join('')}</optgroup>`,
    comparisons: comparisons.join(''),
  };
}

function byVersion(a, b) {
  return b.model.localeCompare(a.model, 'en', { numeric: true }) || b.date.localeCompare(a.date);
}

export function comparison(benchmark) {
  const views = [{ label: 'Recipe changes', content: recipeChanges(benchmark) }];
  if (benchmark.tickets.length)
    views.push({ label: 'Ticket decisions', content: ticketDecisions(benchmark) });
  return `${choices('Chart', views)}
    ${runDetails(benchmark)}
    <div class="benchmark-source">
      <a href="${directory}${html(benchmark.id)}.json" download>Download data ↓</a>
      <a href="${directory}index.json">Benchmark index (JSON)</a>
      <a href="/docs/evaluation/">Evaluation guide</a>
    </div>`;
}

function recipeChanges({ id, recipes }) {
  const changes = (recipe) => recipe.gains + recipe.losses;
  const columns = recipes.toSorted(
    (a, b) => changes(b) - changes(a) || a.id.localeCompare(b.id, 'en'),
  );
  const max = Math.max(1, ...columns.flatMap(({ gains, losses }) => [gains, losses]));
  const metric = (label, value) =>
    `<tr><th scope="row">${label}</th>${columns.map((recipe) => `<td>${value(recipe)}</td>`).join('')}</tr>`;

  return `<div class="recipe-chart" data-comparison-id="${html(id)}">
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
          ${metric('Cases', (recipe) => caseCount(id, recipe))}
        </tbody>
      </table>
      <p class="no-recipes" hidden>No matches. Try another recipe name or model pair.</p>
    </div>
  </div>
  ${recipeKey(columns)}
  <dialog class="case-dialog" aria-labelledby="case-title">
    <header>
      <h2 id="case-title"></h2>
      <form method="dialog"><button autofocus>Close</button></form>
    </header>
    <p role="status"></p>
    <div data-case-results></div>
  </dialog>`;
}

function caseCount(pair, recipe) {
  const { id, cases, gains, losses, becameReady, becameReview } = recipe;
  if (!gains && !losses && !becameReady && !becameReview) return format(cases);
  return `<a href="${directory}${html(pair)}.changes.json" data-cases="${html(id)}"
    aria-label="${format(cases)} cases in ${html(id)}, view changes" aria-haspopup="dialog">${format(cases)}</a>`;
}

export function caseDetails({ before, after, recipes }, recipeId) {
  const { changes } = recipes.find(({ id }) => id === recipeId);
  const label = before.model === after.model ? snapshotName : modelName;
  const reference = changes[0].id
    ? `<a href="${source}/blob/main/evals/${html(recipeId)}/cases.jsonl" target="_blank" rel="noopener noreferrer">Public cases on GitHub ↗</a>`
    : 'Case numbers follow the saved order by ID. The current dataset differs.';
  const groups = [
    { type: 'lost', name: 'Lost', color: 'loss' },
    { type: 'gained', name: 'Gained', color: 'gain' },
    { type: 'readiness', name: 'Readiness only', color: '' },
  ];
  return `<p>${reference}</p>
    <table aria-label="Changes by test case">
      <thead><tr><th scope="col">Case</th><th scope="col">${html(label(before))}</th><th scope="col">${html(label(after))}</th></tr></thead>
      ${groups.map((group) => changeGroup(changes, group)).join('')}
    </table>`;
}

function changeGroup(changes, { type, name, color }) {
  const rows = changes.filter(({ change }) => change === type);
  if (!rows.length) return '';
  return `<tbody>
    <tr><th scope="rowgroup" colspan="3" class="${color}">${name} · ${format(rows.length)}</th></tr>
    ${rows
      .map(
        ({ number, id, before, after }) => `<tr>
      <th scope="row">${html(id ?? `Case ${number}`)}</th>
      <td>${decisionState(before)}</td>
      <td>${decisionState(after)}</td>
    </tr>`,
      )
      .join('')}
  </tbody>`;
}

function decisionState(outcome) {
  const answer = outcome.startsWith('correct-') ? 'Correct' : 'Wrong';
  const action = outcome.endsWith('-ready') ? 'Ready' : 'Review';
  return `<span class="${outcome === 'wrong-ready' ? 'loss' : ''}">${answer} · ${action}</span>`;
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
      <div><dt>Cases <strong>${sum((row) => row.cases)}</strong></dt><dd>Inputs with expected answers. Select a linked count to inspect changes.</dd></div>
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
      'Open Change models to choose a baseline. The second list shows compatible runs. Choose the second model as your baseline to reverse a comparison. Dates distinguish repeated runs of the same version and use UTC. Historical defaults can only be compared with each other.',
    ],
    [
      'Which cases changed?',
      'Select a linked count in the Cases row. Lost cases were correct on the baseline and wrong on the second run. Gained cases improved. Readiness only means the answer stayed correct or stayed wrong while the decision to act changed. Look for wrong answers marked Ready, where a mistake could pass through without review.',
    ],
    [
      'Why do some cases have numbers instead of names?',
      'We show public case IDs only when the development dataset matches the saved snapshot. Otherwise, numbers follow the original case IDs in sorted order. Snapshots record correctness and readiness, so the comparison cannot show the original response or explain why a model chose it.',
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
      'Why might a recipe be missing?',
      'We match archived live runs with the same recipe implementation, dataset, inputs, answer key, split, policy and scoring revision. We check the cases against the public dataset and replay saved responses offline. Only recipes with a comparable pair appear here.',
    ],
    [
      'Does this show which model is better?',
      'These development cases include synthetic examples and cases with unspecified origins. Dates and library versions can differ. One run per model cannot establish repeatability or isolate the effect of a model update. Use held-out cases from your own workflow before changing a production decision.',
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
      'Historical runs used the provider’s default model. Pinned runs request an approved version and check the returned model for every call. Download data contains totals for this comparison. The benchmark index links to every comparison and its changed cases. Opening this page makes no model calls.',
    ],
  ];
  return `<section class="benchmark-faq"><h2>Frequently asked questions</h2>
    ${questions.map(([question, answer]) => `<details><summary>${html(question)}</summary><p>${html(answer)}</p></details>`).join('')}
  </section>`;
}
