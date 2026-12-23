# Astro site and recipe catalog

From the repository root, run `make setup` once. If you edited published content,
run `make docs` to refresh generated files and page dates. Then run `make site` to
build the site and start a preview at
[http://127.0.0.1:4173](http://127.0.0.1:4173). Use `make site PORT=4400` to pick
another port. Press Ctrl+C to stop. Run the command again to rebuild after edits.

The equivalent commands are `npm run site:build` and `npm run site:preview -- --local`.
The `--local` flag limits the preview to this machine. Without it, the server
listens on all interfaces for deployment. The preview loads `.env` when present.
Set `TYPESAFE_API_KEY` on the server to enable **Match with Jev**. Building pages,
typing in keyword search and exploring saved fixtures make no model calls.

Astro is a private build dependency under `site/`. The first build on a clean
checkout installs the locked site dependencies in `site/node_modules/` with
lifecycle scripts disabled. To install them ahead of time, run
`npm ci --prefix site --include=dev --ignore-scripts` from the repository root.
The library and preview server do not depend on Astro at runtime.

## How the site builds

1. [The catalog loader](catalog.mjs) reads the package metadata, compiled schemas,
   saved responses, featured collections, reports and Markdown. It runs each
   displayed fixture and confidence policy locally.
2. [The site builder](build.mjs) supplies this data to Astro as `virtual:jev-catalog`.
   [Page templates](src/pages/) share the [site and guide layouts](src/layouts/).
   One recipe template generates every guide. Astro bundles the styles, fonts
   and browser scripts. The explorer imports the library's own keyword search.
3. [The download builder](downloads.mjs) writes the catalog, Markdown, aggregate
   benchmarks, reports, sitemap and discovery files from the same data.

The build also creates a linked catalog at `/recipes/` and a complete HTML guide at
`/recipes/<id>/` for each recipe. These pages include the same contracts, fixtures,
evidence, and limitations without requiring JavaScript. The homepage retains the
interactive explorer and links to the guides.

## Benchmark and examples

The [Jev benchmark](http://127.0.0.1:4173/typesafeai-benchmark/) compares
dated model runs. Each recipe is a column. Scroll horizontally or search by
recipe name to follow the same metric across the catalog. The totals in the
key cover the entire comparison. The ticket chart uses the saved `route-many`
confidence scores to show the trade-off between
review volume and incorrect routes. Each comparison has a downloadable file
of aggregate counts. The site reads `site/benchmark-data/records/` and builds
both directions of every compatible pair. Each approved model can have one
snapshot per UTC day. Recording a benchmark also updates the recipe READMEs
and regression baselines for that model. Run `make docs` after recording the
models you want to compare. The [benchmark guide](benchmark-data/README.md)
covers the commands, API usage and reuse of recordings from the same UTC day.

The [example gallery](http://127.0.0.1:4173/typesafeai-examples/) builds a page per entry in
[`examples-data.mjs`](examples-data.mjs). Each entry links to the source and
the recipes it uses. Search and playback run locally in the browser.

Each simulation lives in its own folder under [examples](../examples/).
For example, the [email workflow](../examples/agent-authority/example.mjs)
runs the recipes against hand-written responses at build time. Its
[inbox scene](../examples/agent-authority/Showcase.astro) displays the results.
The [shared player](src/components/Simulation.astro) synchronizes the scene
and the recipe decisions using the same numbered steps. With JavaScript
disabled, the full story and its outcome are visible together.

To add a simulation, follow the [example contribution guide](../examples/README.md#add-your-project).

## Page metadata and discovery

Each recipe guide embeds the hand-written sections of `recipes/<id>/README.md`
and has a Markdown sibling at `/recipes/<id>/index.md` with absolute links. The
guides in `docs/` listed in `scripts/lib/docs.mjs` are published at
`/docs/<name>/` with a Markdown sibling at `/docs/<name>.md`. `/llms.txt` indexes
these files and `/llms-full.txt` concatenates every recipe guide.

`site/updated.json` records a content hash and the last update date for each
recipe, guide, example and benchmark page. `make docs` compares Markdown by
what it renders. Rewrapping a paragraph, padding a table or changing quote style
in a TypeScript example keeps the existing date. Changing a link destination,
an example value, a schema or a measured result can change the date.

The first run converts older hashes to `v2:` and preserves dates when it can
match the previous content. The summary lists converted hashes separately from
date changes. Pages use these dates for `dateModified`, the visible “Last
updated” line and sitemap `lastmod`.

Canonical URLs, Open Graph metadata, JSON-LD, `robots.txt`, and `sitemap.xml` use
`https://jev-recipes.com` by default. Set `SITE_URL` to another HTTP(S) origin at
build time when deploying elsewhere. Dates are not invented for metadata or the
sitemap. The preview server serves directory index pages and redirects directory
URLs to their trailing-slash form. Other static hosts must support the same
directory-index behavior.

Search by task, filter by collection or evidence, inspect the contract and saved result, or compare related recipes. The [evaluation guide](../docs/evaluation.md#inspect-the-evidence-behind-a-recipe) explains how current and historical reports are distinguished. Missing measurements and older reports remain visible.

`site/dist` is generated and excluded from Git and the npm archive. Its pages and keyword search can be served by any static host; live matching requires the Node endpoint below. Deployment is a separate release action.

## Match with Jev

Submitting a description calls `POST /api/find`. The server uses the library's
`rerank` recipe on all catalog entries in batches of up to 25, with at most
three requests in flight per search. It returns up to five results with
relevance of at least 0.6. Relevance scores estimate the match and may
differ in calibration across batches. Descriptions
and “use when” text come from catalog metadata.

The browser displays live results separately from keyword fallback and exposes
the recipe, evaluated count, threshold, and elapsed time. Editing the query or
filters cancels the request and returns to keyword search. A failed batch makes
the whole search fall back rather than presenting incomplete coverage.

Configuration at server startup:

- `TYPESAFE_API_KEY`: required for matching; never copied to `site/dist`.
- `SITE_URL`: public origin, such as `https://jev-recipes.com`, for origin checks
  behind an HTTPS proxy. Defaults to `https://jev-recipes.com`, matching the
  canonical URL default. Loopback previews also accept their own exact origin
  when the request comes from a loopback socket. Set this at build time too for
  canonical URLs.
- `JEV_FIND_ENABLED=false`: disable model calls.
- `JEV_FIND_HOURLY_LIMIT=60` limits submitted searches per fixed hourly
  window per process, starting at server startup. Zero disables calls.
  A full search uses one provider request per batch, with retries off.
- `JEV_FIND_TRUST_FORWARDED=true`: key the per-visitor limit on the first
  `x-forwarded-for` address instead of the socket address. Set this only when
  a trusted reverse proxy such as Railway sits in front of the server;
  otherwise the header is spoofable.

Limits also include two concurrent searches, five submissions per minute per
visitor address, 1,000 characters per query, a 4 KB body, and a 25-second model
request deadline. These are in-memory limits and reset on restart. Forwarded IP
headers are ignored by default, so clients behind a reverse proxy share the
socket-address limit until `JEV_FIND_TRUST_FORWARDED` is enabled. Before
scaling to multiple instances, use a shared quota store. The hourly limit caps
request count, not dollar spend.

The preview server sends `cache-control: public, max-age=300,
stale-while-revalidate=86400` for built files and `no-store` for `/api/find`
and error responses. Every response carries a `default-src 'self'` content
security policy, `x-content-type-options: nosniff`, and a strict referrer
policy. Missing paths return the built `404.html` with the site navigation.

The application does not persist descriptions or log provider responses. Submitted
descriptions are sent to TypeSafe; its retention policy applies independently.

Live checks found unrelated high scores in 50- and 100-item batches for a
tool-permission query. The finder uses 25-item batches based on that observation.

## Railway deployment

Use the repository root as the service directory. The build needs Node.js
22.23.4 or newer, the root development dependencies and the `examples/` folder.
After changing page content, run `make docs` locally and include the refreshed
`site/updated.json` in the deployment. The build stops if generated files are stale.

1. **Build** with `npm run site:build`. This checks generated files, compiles
   the library into `dist/` and builds the Astro pages and downloads in `site/dist/`.
2. **Start** with `npm run site:preview`. The Node server listens on `0.0.0.0`
   using Railway's `PORT`. It serves the built pages and `/api/find`.

Keep `--local` for local previews. Set `SITE_URL` to the public origin
(`https://jev-recipes.com`) at build time and runtime. Only live matching
needs the server-side `TYPESAFE_API_KEY`. The running server needs the compiled
library, site output and runtime dependencies. Astro runs only during the build.

## Interface and local verification

The homepage puts saved decision examples above keyword search and optional live matching.
Suggested starting recipes appear first when the search is empty. Query and filter values
are retained in the URL. Recipe details use keyboard-accessible tabs, copyable examples,
and a mobile back-to-results control. Evidence remains labeled independently of demo outcomes.

The extended introduction is published from `docs/getting-started.md`. Static guides include
an on-page contents menu and shared copy controls from `site/ui.js`; their content and
navigation remain available without JavaScript. IBM Plex Sans and Mono are served locally
from `site/fonts/` under the included SIL Open Font License.

For focused checks after `make build`, run
`node --test tests/tooling/site-find.test.mjs tests/tooling/catalog-site.test.mjs`.
The catalog test builds the site and checks its pages and navigation.

For offline UI review, run `JEV_FIND_ENABLED=false make site`. Verify the saved
routing threshold at 80% and 95%, both hero scenarios, keyword filters, matching failure
fallback, all four inspector tabs (including arrow keys), comparison, copy controls, and
mobile selection/back navigation. No live provider calls are needed for these checks.
