import { report } from '../../analytics/reporter.js';

for (const player of document.querySelectorAll('[data-simulation]')) enablePlayback(player);

function enablePlayback(player) {
  const example = player.dataset.simulation;
  const controls = player.querySelector('.player');
  const play = controls.querySelector('[data-play]');
  const skip = controls.querySelector('[data-finish]');
  const reset = controls.querySelector('[data-reset]');
  const startLabel = play.textContent;
  const progress = controls.querySelector('progress');
  const frames = [...player.querySelectorAll('[data-at]')].map((element) => ({
    element,
    start: Number(element.dataset.at),
    end: Number(element.dataset.until ?? Infinity),
  }));
  const stepDurationMs = Number(controls.dataset.stepDurationMs ?? 2200);
  let position = 0;
  let timer;

  show(0);
  controls.hidden = false;
  play.addEventListener('click', () => (timer ? pause() : start()));
  skip.addEventListener('click', () => show(progress.max));
  reset?.addEventListener('click', () => {
    pause();
    show(0);
    play.textContent = startLabel;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer) pause();
  });

  function start() {
    player.toggleAttribute('data-running', true);
    play.textContent = 'Pause';
    if (position === 0 || position === progress.max) {
      report('example_started', { example });
      show(1);
    }
    timer = setInterval(() => {
      show(position + 1);
      if (position === progress.max) report('example_completed', { example });
    }, stepDurationMs);
  }

  function pause() {
    clearInterval(timer);
    timer = undefined;
    player.removeAttribute('data-running');
    play.textContent = position === progress.max ? 'Replay' : 'Resume';
  }

  function show(next) {
    position = next;
    progress.value = position;
    for (const { element, start, end } of frames) {
      element.hidden = position < start || position >= end;
    }
    skip.disabled = position === progress.max;
    if (reset) reset.disabled = position === 0;
    if (skip.disabled) pause();
  }
}
