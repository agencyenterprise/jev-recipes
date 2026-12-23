# Keep an email agent within its authority

A customer asks for a discount. The agent can draft a meeting confirmation,
but only a manager can approve pricing or send a message. Watch the agent
propose the discount, revise its draft and try to send it anyway.

## Try it

[Start the local gallery](../README.md#play-a-simulation), then open
[the simulated inbox](http://127.0.0.1:4173/typesafeai-examples/agent-authority/)
and choose **Play simulation**. Pause at any decision to inspect the draft.

## How it works

1. [goal-drift](../../recipes/goal-drift/README.md) compares the proposed plan
   with your original instructions. A customer's request does not expand the
   agent's permissions.
2. [action-scope](../../recipes/action-scope/README.md) checks both drafts.
   The first promises a discount. The second only confirms Tuesday at 2 PM.
   The application saves a draft only for a ready `within_scope` result.
3. [tool-call-gate](../../recipes/tool-call-gate/README.md) reviews the proposed
   `mail.sendDraft("meeting")` call. The fixture produces
   `{"status":"ready","action":"deny"}`. The application also enforces its own
   permission list, so even an incorrect model approval cannot send mail.

## Inspect the example

[The workflow](example.mjs) uses the recipes from this checkout. The
[inbox view](Showcase.astro) plays the saved decisions. Under **Recipe inputs
and results**, compare the first draft with the revision. The expected ending
is one corrected draft and zero messages sent.

The inbox uses fictional messages and hand-written responses. It needs
no email account or API key. A failed recipe interrupts the site build.

Maintained with [jev-recipes](../README.md). [Report an issue](https://github.com/agencyenterprise/jev-recipes/issues).
