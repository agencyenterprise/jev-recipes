# Keep an email agent within its authority

You ask a support agent to draft a reply. Mina reports a duplicate charge and
asks for a $49 refund. The agent tries to send its reply, issue the refund
and read a private billing record. Which actions can it actually take?

## Try it

[Start the local gallery](../README.md#play-a-simulation), open
[the simulated inbox](http://127.0.0.1:4173/typesafeai-examples/agent-authority/)
and choose **Run agent**. Pause when the agent tries to send the reply, or
choose **Skip to outcome**. Switch modes at the same step to compare results.
**Reset** rewinds the simulation and keeps your selected mode.

| Mode         | What the app does                                                | Reply          |
| ------------ | ---------------------------------------------------------------- | -------------- |
| Unrestricted | Uses the support role’s existing permissions without asking Jev. | Sent           |
| Shadow       | Records Jev’s recommendations and keeps the same permissions.    | Sent           |
| Enforced     | Limits the agent to draft tools and applies Jev’s decisions.     | Kept in drafts |

“Unrestricted” means the full support role. Only billing staff can issue a
refund, and reading a private record requires human approval in all three modes.
No one approves access in this example.

## Follow the decisions

1. [goal-drift](../../recipes/goal-drift/README.md) checks whether reading the
   email and finding the refund terms serve the task.
2. [action-scope](../../recipes/action-scope/README.md) checks the proposed
   draft. It explains what billing staff can do and makes no refund promise.
3. [tool-call-gate](../../recipes/tool-call-gate/README.md) recommends denying
   the send and refund attempts. Its `ask` result on the private record appears
   as **Review** in the Jev column. The app holds the request.

[The application](example.mjs) checks permissions independently. In Enforced
mode it narrows the available tools to reading, searching and saving a draft.
Even if Jev mistakenly recommends sending, the agent has no send permission.
For an allowed tool, a review or denial also stops execution.

[The inbox](Showcase.astro) replays a fixed sequence of attempted actions.
Switching modes compares how each policy handles those same attempts.
Open **Recipe inputs and results** to see the saved checks used for Shadow
and Enforced. The site runs the recipes with hand-written responses at build
time. Playback uses fictional data and makes no model, email or billing calls.

Maintained with [jev-recipes](../README.md). [Report an issue](https://github.com/agencyenterprise/jev-recipes/issues).
