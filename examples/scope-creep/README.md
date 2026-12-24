# Catch scope creep during a project call

The signed scope covers a button that downloads a CSV. During the meeting,
the client asks for a scheduled email. The important moment comes a few
seconds later, when an engineer promises delivery by Friday.

## Try it

[Start the local gallery](../README.md#play-a-simulation), then open
[the simulated meeting](http://127.0.0.1:4173/typesafeai-examples/scope-creep/)
and choose **Play simulation**. Watch the transcript at 08:54 and 09:02.

## How it works

[The workflow](example.mjs) compares each request with the same scope and
exclusions. [action-scope](../../recipes/action-scope/README.md) returns
`within_scope` for the download and `additional_work` for recurring emails.

[commitment-strength](../../recipes/commitment-strength/README.md) evaluates
“Sure, we’ll have the Monday emails running by Friday.” The fixture produces
`{"status":"ready","commitment":"binding"}`. That label describes the wording
of a promise. A person still decides whether to change the agreement.

The app flags the quote when the scope result is ready and identifies extra
work, and the commitment is ready and either firm or binding. An uncertain
result cannot trigger that automatic flag. The agreement never changes.

## Inspect the example

[The meeting view](Showcase.astro) replays a fictional transcript. Compare the
two scope inputs under **Recipe inputs and results**. The requested action
changes while the agreement remains fixed.

The meeting uses hand-written responses. It needs no conferencing service,
API key or customer data. A failed recipe interrupts the site build.

Maintained with [jev-recipes](../README.md). [Report an issue](https://github.com/agencyenterprise/jev-recipes/issues).
