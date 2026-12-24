export function analyticsEnabled(origin, setting, local = false) {
  const loopback = ['localhost', '127.0.0.1', '[::1]'];
  return !local && setting !== 'false' && !loopback.includes(new URL(origin).hostname);
}

export function createEventValidator({ recipes, collections, examples, comparisons } = {}) {
  const recipe = knownId(recipes);
  const optionalRecipe = (value) => value === undefined || recipe(value);
  const searches = ['keyword', 'suggestion', 'jev'];
  const fields = {
    search_completed: {
      method: oneOf(...searches),
      results: (count) =>
        Number.isSafeInteger(count) && count > 0 && (!recipes || count <= recipes.length),
    },
    search_empty: { method: oneOf(...searches) },
    collection_selected: { collection: knownId(collections) },
    recipe_matched: { recipe },
    recipe_selected: {
      recipe,
      method: oneOf(...searches, 'browse', 'catalog', 'related'),
      firstSelection: isBoolean,
    },
    evidence_viewed: { recipe },
    code_copied: {
      recipe,
      method: oneOf(...searches, 'browse', 'guide'),
      firstCopy: isBoolean,
    },
    install_copied: { recipe: optionalRecipe },
    ai_prompt_copied: { recipe },
    evaluation_downloaded: { recipe },
    github_opened: { recipe: optionalRecipe },
    example_started: { example: knownId(examples) },
    example_completed: { example: knownId(examples) },
    benchmark_compared: { comparison: knownId(comparisons) },
  };

  return (value) => {
    if (!value || typeof value.event !== 'string' || !Object.hasOwn(fields, value.event))
      return false;
    const allowed = fields[value.event];
    return (
      Object.keys(value).every((key) => key === 'event' || Object.hasOwn(allowed, key)) &&
      Object.entries(allowed).every(([key, valid]) => valid(value[key]))
    );
  };
}

function knownId(ids) {
  const allowed = ids && new Set(ids);
  return (value) =>
    typeof value === 'string' &&
    (allowed ? allowed.has(value) : /^[a-z0-9][a-z0-9-]{0,191}$/.test(value));
}

function oneOf(...choices) {
  return (value) => choices.includes(value);
}

function isBoolean(value) {
  return typeof value === 'boolean';
}
