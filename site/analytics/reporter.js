import { createEventValidator } from './events.js';
import { createSearchTracker } from './search.js';

const origin = globalThis.document?.documentElement?.dataset?.analyticsOrigin;
export const report = createReporter({
  enabled: Boolean(origin && origin === globalThis.location?.origin),
});
export const searches = createSearchTracker(report);

export function createReporter({ enabled, send = globalThis.fetch }) {
  const validate = createEventValidator();
  return async (event, properties = {}) => {
    if (!enabled) return;
    try {
      const payload = { ...properties, event };
      if (!validate(payload)) return;
      await send('/api/events', {
        method: 'POST',
        mode: 'same-origin',
        credentials: 'omit',
        referrer: '',
        redirect: 'error',
        keepalive: true,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {}
  };
}

export function reportLink(event) {
  if (event.defaultPrevented) return;
  const link = event.target?.closest?.('a[data-event]');
  if (!link) return;
  const recipe = recipeFor(link);
  const name = link.dataset.event;
  if (name === 'recipe_selected') {
    report(name, { recipe, method: link.dataset.method, firstSelection: false });
  } else if (['evidence_viewed', 'evaluation_downloaded', 'github_opened'].includes(name)) {
    report(name, { recipe });
  }
}

export function reportCopy(button, code) {
  const event = button.dataset.event ?? code?.dataset.event;
  if (!event) return;
  const recipe = recipeFor(button);
  if (event === 'code_copied') {
    searches.copy(recipe, button.closest('#inspector') ? 'browse' : 'guide');
  } else if (event === 'install_copied' || event === 'ai_prompt_copied') {
    report(event, { recipe });
  }
}

function recipeFor(element) {
  return element.closest('[data-recipe]')?.dataset.recipe;
}
