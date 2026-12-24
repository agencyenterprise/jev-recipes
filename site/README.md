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
3. [The download builder](downloads.mjs) writes the catalog, Markdown, benchmarks,
   reports, sitemap and discovery files from the same data. The
   [development case loader](development-cases.mjs) reads each public dataset
   once for both the labeled templates and the benchmark case names.

The build also creates a linked catalog at `/recipes/` and a complete HTML guide at
`/recipes/<id>/` for each recipe. These pages include the same contracts, fixtures,
evidence, and limitations without requiring JavaScript. The homepage retains the
interactive explorer and links to the guides.

The [decision search](decisions.js) recognizes common tasks and explains the
matching recipes. Add a task by giving it groups of words to match and one
reason per recipe. A label and a sample question also put it on the homepage.
Exact recipe names keep their priority. Other queries use the package search.
Typing and choosing a starting question work without a TypeSafe key.

**Build with AI** creates a prompt locally from the public fixture, schema,
limits and evaluation links. It opens no external service. **Test your own
data** offers a JSONL starter with up to two labeled development cases.
Running the evaluation sends inputs to TypeSafe. Replaying an archive is offline.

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
and the recipe decisions using the same numbered steps. Switch between
Unrestricted, Shadow and Enforced to compare the same proposed action under
different permissions. With JavaScript disabled, the full story and its
enforced outcome are visible together.

To add a simulation, follow the [example contribution guide](../examples/README.md#add-your-project).

## Page metadata and discovery

Each recipe guide embeds the hand-written sections of `recipes/<id>/README.md`
and has a Markdown sibling at `/recipes/<id>/index.md` with absolute links. The
guides listed in [site-docs.mjs](../scripts/lib/site-docs.mjs) are published at
`/docs/<name>/` with a Markdown sibling at `/docs/<name>.md`. The
[changelog](../CHANGELOG.md) comes from the repository root and appears at
`/docs/changelog/`. `/llms.txt` indexes these files and `/llms-full.txt`
concatenates every recipe guide.

Start with [catalog.json](https://jev-recipes.com/catalog.json). Every entry
has a `links` object for the canonical guide, Markdown, schemas, evaluation,
examples, case template, benchmark and source. A full report link appears
only when a report exists. The [recipe resource module](recipe-resources.mjs)
keeps the Markdown links and downloadable data together.

| Resource under `/recipes/<id>/` | Contents                                                                   |
| ------------------------------- | -------------------------------------------------------------------------- |
| `schema.json`                   | Input and result JSON schemas                                              |
| `examples.json`                 | Offline command, input, result and related site examples                   |
| `evaluation.json`               | Evidence provenance, available measurement and comparable development runs |
| `cases.jsonl`                   | Editable labeled cases for the CLI                                         |

The existing `/recipes/<id>.json` detail files remain available. The
[benchmark index](https://jev-recipes.com/typesafeai-benchmark/index.json)
lists model summaries, dated snapshots and compatible comparisons.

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

The server sends `no-store` for `/api/find` and error responses.
Every response carries a `default-src 'self'` content
security policy, `x-content-type-options: nosniff`, and a strict referrer
policy. Missing paths return the built `404.html` with the site navigation.

The application does not persist descriptions or log provider responses. Submitted
descriptions are sent to TypeSafe; its retention policy applies independently.

Live checks found unrelated high scores in 50- and 100-item batches for a
tool-permission query. The finder uses 25-item batches based on that observation.

## Site analytics

The website measures which searches lead to recipe selections and code copies,
which examples people play through, and how reliably live matching works. The npm
package, CLI and recipes contain no analytics. Only the site server writes
events. It keeps Railway logs and can also save history to a private SQLite file
using Node's built-in [SQLite module](https://nodejs.org/api/sqlite.html).

Public deployments enable collection by default. The browser only reports on
the configured `SITE_URL` origin. Local previews with `make site` stay off.
Set `JEV_ANALYTICS_ENABLED=false` at build time and runtime to disable both
reporting and collection. Restarting with the flag off also discards events from
previously cached pages. Rebuilding stops new pages from sending them.

The browser sends small, same-origin JSON requests to `POST /api/events`, even
when Cloudflare served the page from cache. The server checks the event name,
fields and public IDs against the built site. It limits requests to 1 KiB each,
120 per connection and 1,200 per process per minute. Reporting is best effort.
Blocking requests or losing connectivity leaves the site usable.

Analytics records contain no search text, prompts, clipboard contents, URLs,
referrers, IP addresses or visitor identifiers. Analytics sets no cookies.
Ordinary hosting and proxy access logs are separate. Opening a shared explorer
URL can still send its `q` parameter to the host. Live matching still sends the
description to TypeSafe.

### Saving history on Railway

For `https://jev-recipes.com`, the only new variable to set for the dashboard
is `JEV_ANALYTICS_PASSWORD`. Saving history requires a persistent volume.

| Variable                    | Railway setup                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------- |
| `JEV_ANALYTICS_PASSWORD`    | Set privately for dashboard access and downloads. The username is `admin`.            |
| `SITE_URL`                  | Defaults to `https://jev-recipes.com`. Use the same origin at build time and runtime. |
| `RAILWAY_VOLUME_MOUNT_PATH` | Railway supplies this when a volume is attached.                                      |
| `JEV_ANALYTICS_ENABLED`     | Leave unset for public deployments. Use `false` to switch analytics off.              |
| `JEV_ANALYTICS_DIRECTORY`   | Leave unset to use the mounted Railway volume.                                        |
| `JEV_SITE_VERSION`          | Leave unset to group events by the package version.                                   |

1. Attach a [persistent volume](https://docs.railway.com/volumes) to the website
   service at `/data`. Railway provides `RAILWAY_VOLUME_MOUNT_PATH` at runtime.
   The server opens `/data/analytics.sqlite` on startup and applies any pending
   schema updates. Leave the build and start commands unchanged.
2. To use the private dashboard, set `JEV_ANALYTICS_PASSWORD` in the website
   service's private variables. Use a unique, randomly generated password of
   32–256 printable ASCII characters without spaces. Keep it out of source
   control, public variables, URLs and browser code. The database can record
   events without a dashboard password.
3. Deploy, then visit `https://jev-recipes.com/admin/analytics/` on the
   configured `SITE_URL`. Enter `admin` and the password in the browser prompt.
   To check the setup, copy the install command on the public homepage and
   refresh the dashboard. The dashboard itself sends no interaction events.
4. Enable [volume backups](https://docs.railway.com/volumes/backups) in Railway
   and monitor free space. The history starts when storage is enabled. There
   is no import of older logs or automatic event expiration.

Railway [volumes](https://docs.railway.com/volumes/reference) require a single
service replica and can cause brief downtime during redeploys. Storage and
backups have usage charges. For another host, point `JEV_ANALYTICS_DIRECTORY`
at an existing, writable, persistent directory outside `site/dist`. It takes
precedence over the Railway volume. Without either directory the server
continues with logs only.

The dashboard, report and downloads use HTTP Basic authentication over HTTPS
and send `private, no-store`. Keep `/admin/` out of cache rules. Deploy behind
a trusted HTTPS proxy that sets the original host and protocol and prevents
direct access to the origin. A missing database, a missing or invalid password,
or a host or protocol mismatch returns 404. Local previews also return 404.
Use a private browser window on shared computers and close it after use.

### Reading the private dashboard

Pick a 7, 30 or 365 day window, or choose two inclusive UTC dates up to 366 days
apart counting both endpoints. Select a metric to change the daily chart.
Open **Daily counts** to see exact values. The recipe table ranks code copies or
selections. Gains and drops compare code copies with the preceding period of
equal length, once recorded history covers that period. Today is a partial day.

The search table counts the first selection and first code copy per result
list. Playback rates divide completions by starts. Missing events and actions
across date boundaries can skew both ratios. The site release table uses the
server's package version when the event arrives. To distinguish deployments of
the same package, set a short public release label in `JEV_SITE_VERSION`, such
as `0.10.0-preview.2`. This value also appears in logs. Model versions come
from completed Jev batches and can be unknown for failed requests.

Choose **CSV** or **JSON** to download the individual events in the selected
period. Both exports use the same access checks as the dashboard and stream
up to 500 events per page. Keep exported files private.

### Reading Railway logs

Look for `site_analytics` in [Railway logs](https://docs.railway.com/observability/logs).
Each line includes `timestamp`, `siteVersion`, `schemaVersion`, `source` and `event`. Try these
filters individually in Observability.

```text
logs{@event=code_copied @method=jev @firstCopy=true}
logs{@event=recipe_selected @recipe=tool-call-gate}
logs{@event=recipe_match_completed @outcome=timeout}
```

| Browser events                                      | What counts                                                                                                                                                                               |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search_completed`, `search_empty`                  | A result list with matches or no matches. Keyword searches settle after 700 ms of inactivity or an earlier selection or copy. Suggestions and successful Jev responses count immediately. |
| `collection_selected`, `recipe_matched`             | A collection chosen in the explorer, or the top result returned by Jev.                                                                                                                   |
| `recipe_selected`, `evidence_viewed`                | An explicit result, catalog or related recipe selection, or opening the evidence tab or link. Automatic previews never count as selections.                                               |
| `code_copied`, `install_copied`, `ai_prompt_copied` | A successful clipboard write for integration code, an install command or a build prompt.                                                                                                  |
| `evaluation_downloaded`, `github_opened`            | A click on a labeled case download or GitHub link. The destination may still fail to open.                                                                                                |
| `example_started`, `example_completed`              | Starting or replaying a simulation and reaching the end through playback. Resuming and skipping to the end do not count.                                                                  |
| `benchmark_compared`                                | A newly chosen model comparison loaded successfully.                                                                                                                                      |

To compare discovery methods, pick one time window and one `method` (`keyword`,
`suggestion` or `jev`). Divide `code_copied` events with `firstCopy=true` by
`search_completed` plus `search_empty` for that method. This estimates how often
someone copied a result on the same page. Use `recipe_selected` with
`firstSelection=true` for the selection rate. Each flag counts once per result
list. A visitor can copy a preview directly. Navigation ends attribution.
Bots and missed events can skew these estimates. A copy indicates interest.
It cannot establish whether someone installed the package.

The server emits one `recipe_match_completed` summary per `/api/find` request,
including failures and cancellations. Use `outcome`, HTTP `status`, `durationMs`,
`model`, attempted `batches`, `recipesEvaluated` in completed batches and
`results` to distinguish slow searches from searches with no relevant recipes.
Keep these server counts separate from browser searches.

### Extending analytics

Define the allowed event fields in [events.js](analytics/events.js). Mark a
link or copy control with `data-event` and handle it in
[reporter.js](analytics/reporter.js), or report a completed interaction where
it happens. [Search attribution](analytics/search.js) lives only in page memory.
The [collector](analytics/collector.mjs) validates incoming records. The
[recorder](analytics/recording.mjs) adds server metadata and sends the same
event to logs and the [storage worker](analytics/storage/history.mjs). The
worker keeps database work off the request thread. Writes are best effort.
Storage failures or a full queue can drop events from history while logging
continues. After a worker failure, check the volume and restart the service.
For a new field, append a [migration](analytics/storage/migrations.mjs), update
the export columns and adapt the [report queries](analytics/storage/queries.mjs).

## Railway deployment

Use the repository root as the service directory. The build needs Node.js
22.23.4 or newer, the root development dependencies and the `examples/` folder.
After changing page content, run `make docs` locally and include the refreshed
`site/updated.json` in the deployment. The build stops if generated files are stale.

1. **Build** with `npm run site:build`. This checks generated files, compiles
   the library into `dist/` and builds the Astro pages and downloads in `site/dist/`.
2. **Start** with `npm run site:preview`. The Node server listens on `0.0.0.0`
   using Railway's `PORT`. It serves the built pages, `/api/find` and `/api/events`.

Keep `--local` for local previews. Set `SITE_URL` to the public origin
(`https://jev-recipes.com`) at build time and runtime. Only live matching
needs the server-side `TYPESAFE_API_KEY`. The running server needs the compiled
library, site output and runtime dependencies. Astro runs only during the build.

## Delivery and Cloudflare

The deployed server redirects the alternate `www` host to the configured
public origin and preserves paths and queries. HTML, Markdown, JSON and other
public files have a one-minute browser lifetime and five-minute shared cache
lifetime. Astro assets under `/_astro/` use content-based filenames and can be
cached for a year. Local previews revalidate files on every request. An unchanged
file can return HTTP 304 when the browser supplies its ETag.

Cloudflare's [default cache behavior](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)
leaves HTML and JSON out of the cache. To enable edge caching, add a
[Cache Rule](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/)
for GET and HEAD requests on the canonical host. Limit it to the public paths
below. Select **Eligible for cache** and respect origin cache headers.

```text
(http.host eq "jev-recipes.com" and http.request.method in {"GET" "HEAD"} and (
  http.request.uri.path in {"/" "/catalog.json" "/llms.txt" "/llms-full.txt" "/robots.txt" "/sitemap.xml"}
  or starts_with(http.request.uri.path, "/recipes/")
  or starts_with(http.request.uri.path, "/reports/")
  or starts_with(http.request.uri.path, "/docs/")
  or starts_with(http.request.uri.path, "/typesafeai-examples/")
  or starts_with(http.request.uri.path, "/typesafeai-benchmark/")
))
```

Keep the rule away from `/api/` and `/admin/`. After a deploy, purge changed URLs if they
need to refresh immediately. To verify the rule, check repeated requests to
the same guide in Cloudflare Logs for a cache hit. The site build does not
change Cloudflare settings.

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
`node --test tests/tooling/site-*.test.mjs tests/tooling/catalog-site.test.mjs`.
The catalog test builds the site and checks its pages and navigation.

For offline UI review, run `JEV_FIND_ENABLED=false make site`. Verify the saved
routing threshold at 80% and 95%, both hero scenarios, keyword filters, matching failure
fallback, all four inspector tabs (including arrow keys), comparison, copy controls, and
mobile selection/back navigation. No live provider calls are needed for these checks.
