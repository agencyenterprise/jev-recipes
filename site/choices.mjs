import { escapeHtml as html } from './render.js';

export function choices(label, options) {
  if (options.length === 1) return options[0].content;
  const buttons = options.map(
    ({ label }, index) =>
      `<button type="button" aria-pressed="${index === 0}">${html(label)}</button>`,
  );
  const panels = options.map(
    ({ label, content }) =>
      `<section class="choice-panel" aria-label="${html(label)}">
      <h2 class="choice-heading">${html(label)}</h2>${content}
    </section>`,
  );
  return `<div data-choices>
    <div class="choice-buttons" role="group" aria-label="${html(label)}" hidden>${buttons.join('')}</div>
    ${panels.join('')}
  </div>`;
}
