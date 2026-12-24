# Build something with Jev

Start with a simulation to see a decision change what an application does. The simulations and workflows below use the package built from this checkout. To reproduce a problem with a specific npm release, use the [standalone reproduction](reproduction/README.md). It has its own pinned dependency and setup instructions.

## Play a simulation

Use Node.js 22.23.4 or newer. From the repository root, run `make setup` once, then `make site`. If generated files are out of date, run `make docs` before `make site`. Open the [local gallery](http://127.0.0.1:4173/typesafeai-examples/) and choose **Run agent** or **Play simulation** on an example page.

- [Agent authority](agent-authority/README.md) compares Unrestricted, Shadow and Enforced modes when a support agent tries to send a draft, refund $49 and open a private record.
- [Scope creep](scope-creep/README.md) catches a promise of extra work during a project call.
- [Appointment rebooking](appointment-rebooking/README.md) keeps the original appointment until a caller accepts an exact replacement.

Open **Recipe inputs and results** to inspect the decisions. The site runs the recipes with hand-written responses at build time. Playback needs no API key, makes no live calls and changes no external records.

## Run a workflow

Use Node.js 22.23.4 or newer. Run `make setup` once and `make build` from the repository root. Each guide below gives a Node command that uses offline fixtures by default.

- [Getting started](getting-started/README.md) shows ready decisions, review and provider errors for three recipes.
- [AI SDK agent](ai-sdk-agent/README.md) and [LangChain tools](langchain-tools/README.md) integrate routing, tool permissions and completion checks into an agent framework.
- [Agent loop](agent-loop/README.md) and [customer queue](customer-queue/README.md) propose the next step while the application retains control of execution.
- [Ingestion](ingestion/README.md) preserves original text while deciding whether to join paragraphs.

For a live recipe call, see the [direct and Gateway examples](../docs/integrations.md). [Checkers](checkers/README.md) calls Jev for each move using a server-side key. [Jevthoven](jevthoven/README.md) shows how a hosted music app turns decisions into audio. Playback requires sign-in.

## Add your project

Open a pull request adding `examples/your-project/README.md`. Use the optional [project template](TEMPLATE.md) for a runnable example or a walkthrough of an app you host. Include a live URL if available. Project authors maintain their code and deployments.

For a gallery entry, link the guide above and add the matching ID, source, recipes and scenarios to [the gallery data](../site/examples-data.mjs). For a playable simulation, follow the [email workflow](agent-authority/example.mjs) and [inbox view](agent-authority/Showcase.astro). The [shared helper](shared/simulation.mjs) pairs each named step with its saved answer. Use the same step timing in the view. After changing the gallery, run `make docs` to refresh page metadata and `make site` to preview it.

Keep application-specific setup beside the example. Leave out secrets, build output and installed dependencies. Include only code and assets you have permission to share.

Have a project to share but no pull request ready? [Share an integration](https://github.com/agencyenterprise/jev-recipes/issues/new?template=share-integration.yml). An early experiment is welcome when its limits are clear.
