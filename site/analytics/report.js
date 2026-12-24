import { escapeHtml as html } from '../render.js';

const metrics = {
  copies: 'Code copies',
  selections: 'Recipe selections',
  searches: 'Searches',
  installs: 'Install command copies',
};
const methods = { jev: 'Jev', suggestion: 'Suggested question', keyword: 'Keyword' };
const number = new Intl.NumberFormat('en-US');
const day = 86_400_000;

export function renderReport(data) {
  if (!data.firstRecordedAt)
    return '<h2>No events yet</h2><p>Copy the install command on the public homepage, then refresh this page.</p>';
  if (!data.totals.events && !data.recipes.length)
    return '<h2>No events in this period</h2><p>Choose a different date range to view activity.</p>';

  return [
    activity(data),
    recipeRanking(data),
    searchPerformance(data.searches),
    table(
      'Site releases',
      ['Version', 'Searches', 'Selections', 'Code copies', 'Install copies'],
      data.releases.map((row) => [
        row.siteVersion,
        row.searches,
        row.selections,
        row.copies,
        row.installs,
      ]),
    ),
    table(
      'Example playback',
      ['Example', 'Starts', 'Completions', 'Completion rate'],
      data.examples.map((row) => [
        row.example,
        row.starts,
        row.completions,
        rate(row.completions, row.starts),
      ]),
    ),
    table(
      'Benchmark comparisons',
      ['Comparison', 'Views'],
      data.comparisons.map((row) => [row.comparison, row.views]),
    ),
    liveSearches(data),
    '<p>Rates compare events in this period. Actions can cross date boundaries or go unreported. A copy does not confirm an installation.</p>',
  ].join('');
}

function activity(data) {
  const { totals } = data;
  const controls = Object.entries(metrics).map(
    ([key, label]) =>
      `<button type="button" data-metric="${key}" aria-pressed="${key === 'copies'}">
       ${label}<strong>${number.format(totals[key])}</strong>
     </button>`,
  );
  return `<section aria-label="Daily activity">
    <div class="metric-picker" role="group" aria-label="Daily chart metric">${controls.join('')}</div>
    <div id="trend" aria-live="polite">${trendChart(data, 'copies')}</div>
    <details><summary>Daily counts</summary>
      ${table(
        'Activity by date',
        ['UTC date', ...Object.values(metrics)],
        dailyCounts(data)
          .reverse()
          .map((row) => [row.day, ...Object.keys(metrics).map((key) => row[key] ?? 0)]),
      )}
    </details>
    <dl>${[
      ['Evidence views', totals.evidence],
      ['AI prompt copies', totals.prompts],
      ['Case download clicks', totals.downloads],
      ['GitHub clicks', totals.github],
    ]
      .map(([label, count]) => `<div><dt>${label}</dt><dd>${number.format(count)}</dd></div>`)
      .join('')}</dl>
  </section>`;
}

export function trendChart(data, metric) {
  const days = dailyCounts(data);
  if (!days.length) return '';
  const peak = Math.max(...days.map((row) => row[metric] ?? 0));
  if (!peak)
    return `<p class="empty-plot">No ${html(metrics[metric].toLowerCase())} in this period.</p>`;
  const step = 1000 / days.length;
  const width = Math.min(step * 0.8, 80);
  const bars = days.map((row, index) => {
    const value = row[metric] ?? 0;
    const height = (value / peak) * 150;
    return `<rect x="${(index + 0.5) * step - width / 2}" y="${150 - height}" width="${width}" height="${height}">
      <title>${html(row.day)} · ${number.format(value)}</title></rect>`;
  });
  const start = days[0].day;
  const last = days.at(-1).day;
  return `<figure>
    <div class="plot">
      <span>${number.format(peak)}</span><span>0</span>
      <svg viewBox="0 0 1000 150" role="img" aria-label="Daily ${html(metrics[metric])}" preserveAspectRatio="none">
        ${bars.join('')}
      </svg>
    </div>
    <figcaption><span>${start}</span>${start === last ? '' : `<span>${last}</span>`}</figcaption>
  </figure>`;
}

function dailyCounts({ range, daily, firstRecordedAt }) {
  const counts = new Map(daily.map((row) => [row.day, row]));
  const start = Math.max(
    Date.parse(range.start),
    Math.floor(Date.parse(firstRecordedAt) / day) * day,
  );
  const rows = [];
  for (let time = start; time < Date.parse(range.end); time += day) {
    const date = new Date(time).toISOString().slice(0, 10);
    rows.push(counts.get(date) ?? { day: date });
  }
  return rows;
}

function recipeRanking({ recipes, range, firstRecordedAt }) {
  const compare = firstRecordedAt <= range.previousStart;
  const visible = recipes.filter((row) => compare || row.copies || row.selections || row.installs);
  if (!visible.length) return '';
  const peak = Math.max(1, ...visible.map((row) => row.copies));
  const rows = visible.map(({ recipe, copies, selections, installs, previousCopies }) => {
    const change = compare ? copies - previousCopies : 0;
    const direction = change > 0 ? 'gain' : change < 0 ? 'loss' : '';
    return `<tr data-copies="${copies}" data-change="${change}" data-selections="${selections}">
      <th scope="row">${html(recipe)}</th>
      <td>${number.format(selections)}</td>
      <td><span class="copy-count"><meter aria-hidden="true" value="${copies}" max="${peak}"></meter>${number.format(copies)}</span></td>
      <td class="${direction}">${compare ? (change > 0 ? '+' : '') + number.format(change) : '—'}</td>
      <td>${number.format(installs)}</td>
    </tr>`;
  });
  const sort = `<label>Sort by <select id="sort-recipes">
    <option value="copies">Most copies</option>
    <option value="selections">Most selections</option>
    ${compare ? '<option value="change">Biggest gains</option><option value="losses">Biggest drops</option>' : ''}
  </select></label>`;
  const duration = (Date.parse(range.end) - Date.parse(range.start)) / day;
  const note = compare
    ? `Change compares code copies with the preceding ${duration === 1 ? 'day' : duration + ' days'}.`
    : 'Change appears once the preceding period has a full history.';
  return `<section id="recipes"><div class="section-title"><h2>Recipe activity</h2>${sort}</div>
    <p>${note} Install copies here come from recipe guides.</p>
    ${grid('Recipe activity', ['Recipe', 'Selections', 'Code copies', 'Change', 'Install copies'], rows)}
  </section>`;
}

function searchPerformance(rows) {
  const note =
    'Selections and copies count once per result list. Copy rate includes searches with no results.';
  return table(
    'Search effectiveness',
    ['Method', 'Searches', 'Empty', 'Selections', 'Copies', 'Copy rate'],
    rows.map((row) => [
      methods[row.method],
      row.searches,
      row.empty,
      row.selections,
      row.copies,
      rate(row.copies, row.searches),
    ]),
    note,
  );
}

function liveSearches({ models, dailyMatches, outcomes }) {
  if (!models.length) return '';
  const summary = table(
    'Live Jev searches',
    ['Model', 'Requests', 'Matches', 'No match', 'Mean time'],
    models.map((row) => [
      row.model,
      row.requests,
      row.ready,
      row.review,
      milliseconds(row.avgDurationMs),
    ]),
    'No match means the search completed below the relevance threshold. Unknown means no batch reported a model.',
  );
  const timeline = table(
    'Daily matching performance',
    [
      'UTC date',
      'Model',
      'Matches',
      'No match',
      'Timeouts',
      'Errors',
      'Provider limits',
      'Mean time',
    ],
    dailyMatches.map((row) => [
      row.day,
      row.model,
      row.ready,
      row.review,
      row.timeouts,
      row.errors,
      row.providerLimits,
      milliseconds(row.responseMs),
    ]),
    'Daily means cover completed searches only. Rejected and canceled requests appear in the outcomes below.',
  );
  const requests = table(
    'Live request outcomes',
    ['Outcome', 'Requests'],
    outcomes.map((row) => [row.outcome.replaceAll('_', ' '), row.requests]),
  );
  return (
    summary +
    (timeline
      ? `<details><summary>Daily matching performance</summary>${timeline}</details>`
      : '') +
    requests
  );
}

function milliseconds(value) {
  return value == null ? '—' : number.format(Math.round(value)) + ' ms';
}

function rate(count, total) {
  return total ? ((100 * count) / total).toFixed(1) + '%' : '—';
}

function table(title, headers, data, note) {
  if (!data.length) return '';
  const rows = data.map(([name, ...values]) => {
    const cells = values.map(
      (value) => `<td>${typeof value === 'number' ? number.format(value) : html(value)}</td>`,
    );
    return `<tr><th scope="row">${html(name)}</th>${cells.join('')}</tr>`;
  });
  return `<section><h2>${title}</h2>${note ? `<p>${note}</p>` : ''}${grid(title, headers, rows)}</section>`;
}

function grid(title, headers, rows) {
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${title}">
    <table aria-label="${title}">
      <thead><tr>${headers.map((name) => `<th scope="col">${name}</th>`).join('')}</tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>
  </div>`;
}
