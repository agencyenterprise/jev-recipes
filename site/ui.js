import { reportCopy, reportLink } from './analytics/reporter.js';

document.addEventListener('click', reportLink);

const masthead = document.querySelector('.masthead');
if (masthead && window.ResizeObserver) {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--masthead-height', `${masthead.offsetHeight}px`);
  }).observe(masthead);
}

const prompt = document.getElementById('build-with-ai');
if (prompt && location.hash === '#build-with-ai') prompt.open = true;

export function addCopyButtons(root = document) {
  for (const pre of root.querySelectorAll('pre')) {
    if (pre.parentElement.classList.contains('code-block')) continue;
    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';
    pre.before(wrapper);
    wrapper.append(pre);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-button';
    button.textContent = pre.dataset.copyLabel ?? 'Copy';
    button.setAttribute('aria-label', pre.dataset.copyLabel ?? 'Copy code');
    button.addEventListener('click', () => copyText(button, pre.textContent, pre));
    wrapper.append(button);
  }
}

async function copyText(button, text, code = button.parentElement.querySelector('pre, code')) {
  const label = button.textContent;
  button.disabled = true;
  button.setAttribute('aria-live', 'polite');
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
    reportCopy(button, code);
  } catch {
    button.textContent = 'Select to copy';
    if (code) {
      const disclosure = code.closest('details');
      if (disclosure) disclosure.open = true;
      code.scrollIntoView({ block: 'nearest' });
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
  setTimeout(() => {
    button.textContent = label;
    button.disabled = false;
    button.removeAttribute('aria-live');
  }, 2000);
}
for (const button of document.querySelectorAll('[data-copy-target]')) {
  const content = document.getElementById(button.dataset.copyTarget);
  if (!content) continue;
  button.hidden = false;
  button.addEventListener('click', () => copyText(button, content.textContent, content));
}
for (const button of document.querySelectorAll('[data-copy-text]'))
  button.addEventListener('click', () => copyText(button, button.dataset.copyText));
addCopyButtons();

for (const contents of document.querySelectorAll('.contents-disclosure')) {
  contents.open = !matchMedia('(max-width: 760px)').matches;
}
