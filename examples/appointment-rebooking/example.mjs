import { simulation } from '../shared/simulation.mjs';

const original = 'Thursday at 2 PM';
const replacement = 'Friday at 9 AM';
const request = 'I can’t make Thursday at two. Could we move my appointment to Friday?';
const proposal = 'Shall I move your Thursday appointment to Friday at 9 AM?';
const question = 'Friday might work. Is that the first appointment of the day?';
const answer = 'Yes, it is. Should I book Friday at 9 AM instead of Thursday?';
const confirmation = 'Yes, please move me to Friday at 9 AM.';

export const example = simulation({
  id: 'appointment-rebooking',
  title: 'Rebook an appointment without losing the original slot',
  summary:
    'A caller needs a different time. Watch how the receptionist handles a hesitant answer before moving the appointment.',
  input: original,
  steps: {
    intent: {
      at: 1,
      recipe: 'appointment-request-kind',
      input: { message: request },
      answers: { decision: 'reschedule' },
      decision: 'The caller wants to move an existing booking. The receptionist offers an opening.',
    },
    question: {
      at: 3,
      recipe: 'confirmation-match',
      input: { proposal, response: question },
      answers: { decision: 'unclear' },
      decision: 'That was a question. Keep Thursday booked and ask again.',
    },
    confirmation: {
      at: 5,
      recipe: 'confirmation-match',
      input: { proposal: answer, response: confirmation },
      answers: { decision: 'agrees' },
      decision: 'The caller accepted the exact time. The calendar can now try the move.',
    },
  },
  outcome: 'Friday at 9 AM is booked. Thursday at 2 PM is now available.',
  replay,
});

async function replay(decide) {
  const { appointmentRequestKind } = await import('jev-recipes/appointment-request-kind');
  const { confirmationMatch } = await import('jev-recipes/confirmation-match');

  const intent = await decide('intent', appointmentRequestKind);
  const firstReply = await decide('question', confirmationMatch);
  const finalReply = await decide('confirmation', confirmationMatch);
  const calendar = { booked: original, available: replacement };
  const pending = moveAppointment(calendar, intent, firstReply);
  const updated = moveAppointment(pending, intent, finalReply);
  if (pending.booked !== original || updated.booked !== replacement)
    throw new Error('The saved replies no longer produce a confirmed appointment change.');

  return { request, proposal, question, answer, confirmation, pending, updated };
}

function moveAppointment(calendar, intent, reply) {
  if (intent.status !== 'ready' || intent.verdict !== 'reschedule') return calendar;
  if (reply.status !== 'ready' || reply.verdict !== 'agrees') return calendar;
  if (calendar.booked !== original || calendar.available !== replacement) return calendar;
  return { booked: replacement, available: original };
}
