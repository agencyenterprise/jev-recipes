enablePanels(document);
const picker = document.querySelector('.model-picker');
if (picker) enableModelPicker(picker);
const search = document.querySelector('.example-search');
if (search) enableExampleSearch(search);

function enableModelPicker(picker) {
  const [from, to] = picker.querySelectorAll('select');
  const swap = picker.querySelector('button');
  const status = picker.querySelector('[role="status"]');
  const chart = document.querySelector('[data-comparison]');
  const pairs = [...to.options];
  let recipeView = enableRecipeBrowser(chart);
  let displayed = { before: from.value, after: to.value };
  selectCompatibleModel(displayed.after);
  from.addEventListener('change', () => {
    selectCompatibleModel(from.value === displayed.after ? displayed.before : displayed.after);
    updateChart();
  });
  to.addEventListener('change', updateChart);
  swap.addEventListener('click', () => {
    from.value = displayed.after;
    selectCompatibleModel(displayed.before);
    updateChart();
  });
  document.querySelector('.model-pair').hidden = true;
  picker.hidden = false;

  function selectCompatibleModel(preferred) {
    const compatible = pairs.filter((option) => option.dataset.before === from.value);
    to.replaceChildren(...compatible);
    to.value =
      compatible.find((option) => option.value === preferred)?.value ?? compatible[0].value;
  }

  async function updateChart() {
    const id = to.selectedOptions[0].dataset.pair;
    from.disabled = to.disabled = swap.disabled = true;
    chart.setAttribute('aria-busy', 'true');
    status.textContent = '';
    try {
      const [{ comparison }, response] = await Promise.all([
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
    } catch {
      from.value = displayed.before;
      selectCompatibleModel(displayed.after);
      status.textContent = 'Could not load that comparison. Showing the previous results.';
    } finally {
      from.disabled = to.disabled = swap.disabled = false;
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

  controls.hidden = false;
  search.value = query;
  filter(first);
  search.addEventListener('input', () => filter(0));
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
