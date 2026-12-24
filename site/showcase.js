import { report } from './analytics/reporter.js';

enablePanels(document);
const picker = document.querySelector('.model-picker');
if (picker) enableModelPicker(picker);
const search = document.querySelector('.example-search');
if (search) enableExampleSearch(search);

function enableModelPicker(picker) {
  const [from, to] = picker.querySelectorAll('select');
  const title = picker.querySelector('.model-pair');
  const status = picker.querySelector('[role="status"]');
  const chart = document.querySelector('[data-comparison]');
  const pairs = [...to.options];
  const query = new URL(location.href).searchParams.get('recipe') ?? '';
  let recipeView = enableRecipeBrowser(chart, { query });
  let displayed = { before: from.value, after: to.value };
  selectCompatibleModel(displayed.after);
  from.addEventListener('change', () => {
    selectCompatibleModel(from.value === displayed.after ? displayed.before : displayed.after);
    updateChart();
  });
  to.addEventListener('change', updateChart);
  document.querySelector('p.model-pair').hidden = true;
  picker.hidden = false;

  function selectCompatibleModel(preferred) {
    const compatible = pairs.filter((option) => option.dataset.before === from.value);
    to.replaceChildren(...compatible);
    to.value =
      compatible.find((option) => option.value === preferred)?.value ?? compatible[0].value;
    to.disabled = compatible.length === 1;
  }

  async function updateChart() {
    const id = to.selectedOptions[0].dataset.pair;
    from.disabled = to.disabled = true;
    chart.setAttribute('aria-busy', 'true');
    status.textContent = 'Loading comparison…';
    try {
      const [{ comparison, comparisonName }, response] = await Promise.all([
        import('./benchmark.mjs'),
        fetch(`./${id}.json`),
      ]);
      if (!response.ok) throw new Error('Missing comparison.');
      const benchmark = await response.json();
      if (benchmark.id !== id) throw new Error('Unexpected comparison.');
      const selected = [...chart.querySelectorAll('.choice-buttons')].map(
        (group) => group.querySelector('[aria-pressed=true]')?.textContent,
      );
      const content = comparison(benchmark);
      const browsing = recipeView.detach();
      chart.innerHTML = content;
      enablePanels(chart);
      recipeView = enableRecipeBrowser(chart, browsing);
      chart.querySelectorAll('.choice-buttons').forEach((group, index) => {
        [...group.children].find((button) => button.textContent === selected[index])?.click();
      });
      displayed = { before: from.value, after: to.value };
      title.textContent = comparisonName(benchmark);
      status.textContent = '';
      report('benchmark_compared', { comparison: id });
    } catch {
      from.value = displayed.before;
      selectCompatibleModel(displayed.after);
      status.textContent = 'Could not load that comparison. Showing the previous results.';
    } finally {
      from.disabled = false;
      to.disabled = to.options.length === 1;
      chart.removeAttribute('aria-busy');
    }
  }
}

function enablePanels(root) {
  for (const group of root.querySelectorAll('[data-choices]')) enableChoices(group);
}

function enableChoices(group) {
  const controls = group.querySelector(':scope > .choice-buttons');
  const buttons = [...controls.children];
  const panels = group.querySelectorAll(':scope > .choice-panel');
  function choose(index) {
    panels.forEach((panel, position) => {
      panel.hidden = position !== index;
      buttons[position].setAttribute('aria-pressed', String(position === index));
    });
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => choose(index)));
  choose(0);
  controls.hidden = false;
}

function enableRecipeBrowser(comparison, { query = '', first = 0 } = {}) {
  const matrix = comparison.querySelector('.recipe-matrix');
  const table = matrix.querySelector('table');
  const empty = matrix.querySelector('.no-recipes');
  const controls = comparison.querySelector('.chart-controls');
  const search = controls.querySelector('input');
  const position = controls.querySelector('[role="status"]');
  const [previous, next] = controls.querySelectorAll('button');
  const columns = [...table.tHead.rows[0].cells].slice(1).map((header) => ({
    name: searchableText(header.textContent),
    cells: [...table.rows].map((row) => row.cells[header.cellIndex]),
  }));
  let count = 0;
  let visible = 1;

  enableCaseDetails(comparison);
  controls.hidden = false;
  search.value = query;
  filter(first);
  search.addEventListener('input', () => {
    filter(0);
    const url = new URL(location.href);
    const recipe = search.value.trim();
    if (recipe) url.searchParams.set('recipe', recipe);
    else url.searchParams.delete('recipe');
    history.replaceState(history.state, '', url);
  });
  previous.addEventListener('click', () => moveTo(first - visible));
  next.addEventListener('click', () => moveTo(first + visible));
  matrix.addEventListener('scroll', updatePosition);
  const resize = new ResizeObserver(() => moveTo(first));
  resize.observe(matrix);

  return {
    detach() {
      resize.disconnect();
      return { query: search.value, first };
    },
  };

  function filter(start) {
    const term = searchableText(search.value);
    count = 0;
    for (const { name, cells } of columns) {
      const match = name.includes(term);
      if (name === term) start = count;
      for (const cell of cells) cell.hidden = !match;
      if (match) count++;
    }
    empty.hidden = count > 0;
    table.hidden = !count;
    moveTo(start);
  }

  function moveTo(index) {
    if (!matrix.clientWidth) return;
    const styles = getComputedStyle(matrix);
    visible = Number(styles.getPropertyValue('--columns'));
    const target = Math.max(0, Math.min(index, count - visible));
    matrix.scrollLeft = target * columnWidth();
    updatePosition();
  }

  function columnWidth() {
    const labels = table.rows[0].cells[0].getBoundingClientRect().width;
    return (matrix.clientWidth - labels) / visible;
  }

  function updatePosition() {
    if (!matrix.clientWidth) return;
    first = Math.max(0, Math.round(matrix.scrollLeft / columnWidth()));
    const end = Math.min(first + visible, count);
    const range = count ? `${first + 1}–${end} of ${count}` : '0 matches';
    if (position.textContent !== range) position.textContent = range;
    previous.disabled = first === 0;
    next.disabled = end >= count;
  }
}

function enableCaseDetails(comparison) {
  const chart = comparison.querySelector('.recipe-chart');
  const dialog = comparison.querySelector('.case-dialog');
  if (!dialog.showModal) return;
  const title = dialog.querySelector('h2');
  const status = dialog.querySelector('[role="status"]');
  const results = dialog.querySelector('[data-case-results]');
  let changes;

  chart.addEventListener('click', async (event) => {
    const link = event.target.closest('[data-cases]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const recipe = link.dataset.cases;
    title.textContent = recipe;
    status.textContent = 'Loading changed cases…';
    results.replaceChildren();
    dialog.showModal();
    try {
      changes ??= loadChanges(link.href, chart.dataset.comparisonId);
      const [{ caseDetails }, data] = await Promise.all([import('./benchmark.mjs'), changes]);
      if (!dialog.open || title.textContent !== recipe) return;
      results.innerHTML = caseDetails(data, recipe);
      status.textContent = '';
    } catch {
      changes = undefined;
      status.textContent = 'Could not load case changes. Close and select the count to retry.';
    }
  });
}

async function loadChanges(url, comparisonId) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Missing case changes.');
  const changes = await response.json();
  if (changes.id !== comparisonId) throw new Error('Unexpected case changes.');
  return changes;
}

function enableExampleSearch(search) {
  const input = search.querySelector('input');
  const count = search.querySelector('[role="status"]');
  const empty = document.querySelector('.empty-search');
  const entries = [...document.querySelectorAll('.example-row')].map((row) => ({
    row,
    text: searchableText(row.textContent + ' ' + row.dataset.keywords),
  }));

  function filterExamples() {
    const words = searchableText(input.value).split(' ');
    let matches = 0;
    for (const { row, text } of entries) {
      row.hidden = !words.every((word) => text.includes(word));
      if (!row.hidden) matches++;
    }
    count.textContent = `${matches} ${matches === 1 ? 'example' : 'examples'}`;
    empty.hidden = matches > 0;
  }

  input.addEventListener('input', filterExamples);
  empty.querySelector('button').addEventListener('click', () => {
    input.value = '';
    filterExamples();
    input.focus();
  });
  filterExamples();
  search.hidden = false;
}

function searchableText(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
