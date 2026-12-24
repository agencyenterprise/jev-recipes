export function createSearchTracker(report, idleMs = 700) {
  let current;
  let timer;

  function show(method, matches) {
    reset();
    current = {
      method,
      recipes: new Set(matches.map(({ id }) => id)),
      reported: false,
      selected: false,
      copied: false,
    };
    if (method === 'keyword') timer = setTimeout(settle, idleMs);
    else settle();
  }

  function select(recipe) {
    const search = searchFor(recipe);
    report('recipe_selected', {
      recipe,
      method: search?.method ?? 'browse',
      firstSelection: search?.selected === false,
    });
    if (search) search.selected = true;
  }

  function copy(recipe, fallback) {
    const search = searchFor(recipe);
    report('code_copied', {
      recipe,
      method: search?.method ?? fallback,
      firstCopy: search?.copied === false,
    });
    if (search) search.copied = true;
  }

  function reset() {
    clearTimeout(timer);
    current = undefined;
  }

  function searchFor(recipe) {
    if (!current?.recipes.has(recipe)) return;
    settle();
    return current;
  }

  function settle() {
    if (!current || current.reported) return;
    clearTimeout(timer);
    current.reported = true;
    const { method, recipes } = current;
    if (!recipes.size) return report('search_empty', { method });
    report('search_completed', { method, results: recipes.size });
    if (method === 'jev') report('recipe_matched', { recipe: recipes.values().next().value });
  }

  return { show, select, copy, reset };
}
