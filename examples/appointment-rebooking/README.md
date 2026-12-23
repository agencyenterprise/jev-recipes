# Rebook an appointment without losing the original slot

A caller wants to change a Thursday appointment. Friday at 9 AM might
work, but the caller has a question. The original booking stays in place
until the caller confirms the precise time and the calendar accepts it.

## Try it

[Start the local gallery](../README.md#play-a-simulation), then open
[the simulated call](http://127.0.0.1:4173/typesafeai-examples/appointment-rebooking/)
and choose **Play simulation**. Pause after the caller asks about the first
appointment of the day. Thursday should still be booked.

## How it works

[appointment-request-kind](../../recipes/appointment-request-kind/README.md)
identifies a request to reschedule. Then
[confirmation-match](../../recipes/confirmation-match/README.md) compares each
reply with the exact proposal.

- “Friday might work. Is that the first appointment of the day?” produces
  `{"status":"review","verdict":"unclear"}`. The receptionist answers and asks again.
- “Yes, please move me to Friday at 9 AM.” produces
  `{"status":"ready","verdict":"agrees"}`. The app can attempt a move.

[The workflow](example.mjs) checks both the existing appointment and the
available replacement. It updates the simulated calendar in one operation.
A real booking system would need to enforce that condition itself.

## Inspect the example

[The call view](Showcase.astro) displays a scripted text conversation.
Compare the confirmation results under **Recipe inputs and results**.
The ending shows Friday booked and Thursday available.

The call uses hand-written responses. It needs no API key, phone service
or calendar integration. A failed recipe interrupts the site build.

Maintained with [jev-recipes](../README.md). [Report an issue](https://github.com/agencyenterprise/jev-recipes/issues).
