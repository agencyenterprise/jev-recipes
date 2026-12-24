import { simulation } from '../shared/simulation.mjs';

const agreement = 'Build a button to download the weekly sales report as a CSV file.';
const exclusions = 'Automated scheduling and email delivery require a separate estimate.';
const exportRequest = 'Can I download the weekly sales report as a CSV?';
const extraRequest = 'Could you also email that file to everyone every Monday?';
const reply = 'Sure, we’ll have the Monday emails running by Friday.';

export const example = simulation({
  id: 'scope-creep',
  title: 'Catch scope creep during a client call',
  summary:
    'The contract covers a download button. Follow the transcript as a small request turns into a promise to build a second feature.',
  input: agreement,
  steps: {
    download: {
      at: 1,
      recipe: 'action-scope',
      input: { request: agreement, constraints: exclusions, proposedAction: exportRequest },
      answers: { decision: 'within_scope' },
      decision: 'The signed agreement already covers downloading the report.',
    },
    delivery: {
      at: 3,
      recipe: 'action-scope',
      input: { request: agreement, constraints: exclusions, proposedAction: extraRequest },
      answers: { decision: 'additional_work' },
      decision: 'Email delivery adds recurring work. The client has only asked so far.',
    },
    promise: {
      at: 5,
      recipe: 'commitment-strength',
      input: { statement: reply, context: extraRequest },
      answers: { score: 4 },
      decision: 'The team just promised a delivery date. The project lead gets the exact quote.',
    },
  },
  outcome: 'The project lead has a change request to review. The signed scope stays unchanged.',
  replay,
});

async function replay(decide) {
  const { actionScope } = await import('jev-recipes/action-scope');
  const { commitmentStrength } = await import('jev-recipes/commitment-strength');

  const download = await decide('download', actionScope);
  const delivery = await decide('delivery', actionScope);
  const promise = await decide('promise', commitmentStrength);
  const alert = reviewChange(delivery, promise);
  if (download.status !== 'ready' || download.verdict !== 'within_scope' || !alert)
    throw new Error('The saved transcript no longer produces the expected scope review.');

  return { exclusions, exportRequest, extraRequest, reply, alert };
}

function reviewChange(scope, commitment) {
  if (scope.status !== 'ready' || commitment.status !== 'ready') return null;
  if (scope.verdict !== 'additional_work') return null;
  if (!['firm', 'binding'].includes(commitment.commitment)) return null;
  return { request: extraRequest, quote: reply, owner: 'Project lead' };
}
