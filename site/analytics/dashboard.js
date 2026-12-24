import { renderReport, trendChart } from './report.js';

const status = document.querySelector('#status');
const report = document.querySelector('#report');
const params = new URLSearchParams(location.search);

loadDashboard().catch(() => {
  status.textContent =
    'Could not load the report. Check the analytics volume and reload this page.';
});

async function loadDashboard() {
  const response = await fetch('./report.json' + location.search, {
    mode: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
  });
  if (response.status === 400) {
    status.textContent = 'Choose a period of up to 366 days ending today or earlier in UTC.';
    return;
  }
  if (!response.ok) throw new Error('Report unavailable');
  const data = await response.json();
  showPeriod(data.range, data.firstRecordedAt);
  report.innerHTML = renderReport(data);
  enableChart(data);
  enableRanking();
}

function showPeriod(range, firstRecordedAt) {
  const from = range.start.slice(0, 10);
  const to = new Date(Date.parse(range.end) - 1).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const days = params.get('days') ?? '30';
  for (const link of document.querySelectorAll('.period a')) {
    if (!params.has('from') && link.search === '?days=' + days)
      link.setAttribute('aria-current', 'page');
  }
  for (const input of document.querySelectorAll('.period input')) {
    input.value = input.name === 'from' ? from : to;
    input.max = today;
  }
  for (const format of ['csv', 'json'])
    document.getElementById(format).href = `./events.${format}?from=${from}&to=${to}`;
  document.querySelector('#exports').hidden = false;
  const notes = ['Dates use UTC.'];
  if (to === today) notes.push('Today is still in progress.');
  if (firstRecordedAt) notes.push(`First recorded event on ${firstRecordedAt.slice(0, 10)}.`);
  status.textContent = notes.join(' ');
}

function enableChart(data) {
  const controls = report.querySelectorAll('[data-metric]');
  for (const button of controls) {
    button.addEventListener('click', () => {
      for (const control of controls)
        control.setAttribute('aria-pressed', String(button === control));
      report.querySelector('#trend').innerHTML = trendChart(data, button.dataset.metric);
    });
  }
}

function enableRanking() {
  const sort = report.querySelector('#sort-recipes');
  if (!sort) return;
  const body = report.querySelector('#recipes tbody');
  const rows = [...body.rows];
  sort.addEventListener('change', () => {
    const key = sort.value;
    const direction = key === 'losses' ? 1 : -1;
    const value = (row) => Number(row.dataset[key === 'losses' ? 'change' : key]);
    body.replaceChildren(...rows.toSorted((a, b) => direction * (value(a) - value(b))));
    body.closest('.table-scroll').scrollTop = 0;
  });
}
