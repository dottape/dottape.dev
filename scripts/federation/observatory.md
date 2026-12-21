# Open Analytics · Observatory operations

## M0 · Assessment before changes

The five reference pages (Stats, Network, Open Analytics in Italian, DotTape and Unstream) all responded with HTTP 200 on 15 December 2026. The docs Worker owns the registry D1 binding, aggregate reporting, the community and finance routes. A separate read-only Worker renders the three portal hosts. The existing five-minute trigger refreshes domain proofs, health, byte ranges and hourly archive digests against pinned nodes. R2 holds the demo archives. Both nodes use Cloudflare. The initial GitHub Traffic allowlist covers three repositories (dottape/dottape.dev, dottape/node-cloudflare and dottape/.github). Exclude the private player repository. The four TapeKits (Swift, Kotlin, Qt and JavaScript) and Account Kit, developed and maintained by [Unstream](https://unstream.app/) for DotTape, use anonymous GitHub snapshots only. Collect at most one anonymous repository per tick. Do not extend the installation or infer views and clones from missing traffic readings.

The live and weekly publications have different eligibility and retention rules. Keep consent, authorizations, UTC counters, source attribution and weekly suppression in the existing modules. Never copy their data into a permanent observatory history. Network is the current registry view. Stats owns historical analysis. The format, RFCs and independent player contract need no change.

The release config derives from apps/docs/wrangler.jsonc and binds separate community and registry databases. No dedicated analytics secrets were present. The community App and interactive CLI sessions are outside the collector trust boundary. Read-only schema checks found adaptive HTTP groups on both zones and adaptive invocations at account level. A dataset visible to the operator still needs a scoped Worker credential.

## Incremental plan

1. M1 adds a typed catalogue, a private normalization boundary, isolated scheduling and additive storage on REGISTRY.
2. M2 and M3 add independent Cloudflare, public repository and privileged traffic adapters. Never block public sections on optional configuration.
3. M4 carries existing observations into history and compares timing with two providers' public status feeds.
4. M5 adds versioned read-only exports and multilingual technical plates alongside Music.
5. M6 exercises fixtures, local migrations, real Worker routes, accessibility and privacy before the approved release. Apply SQL first, deploy the producer before its reader, then verify both independently.

## Data flow

```mermaid
flowchart LR
  A[Five minute trigger] --> B[Registry probes]
  B --> C[Network samples]
  A --> D[Collector leases]
  D --> E[Cloudflare, GitHub and status pages]
  C --> F[Validate and suppress]
  E --> F
  F --> G[(Registry D1)]
  G --> H[UTC rollups]
  H --> I[Public read API]
  J[Eligible music counters] --> I
  I --> K[Stats and exports]
  B --> L[Current Network view]
```

The versioned registry in `apps/docs/observatory/properties.mjs` defines source, category, display name and private provider binding. The registry and metric definitions live in version control. D1 stores their stable identifiers. An adapter receives a pinned property, a bounded transport, UTC time and a recovery cursor. Register new adapters in `model.mjs`, add unit and aggregation semantics and update all four dictionaries. A package adapter can follow this interface when a public package exists.

| Source | Schedule | Measurement and limits |
| --- | --- | --- |
| Registry | 5 min | The same pinned health sequence used for discovery. Durations measure elapsed time through liveness, readiness and metrics. The p95 is the first histogram boundary reaching ceil(0.95 × observed count). The histogram has fixed upper bounds from 1 ms to 120 s. |
| Statuspage | 5 min | GitHub and Cloudflare summaries, incident history and scheduled maintenance. Keep current events and upsert revisions by provider and event ID. The initial import covers the provider's published window only. |
| Cloudflare HTTP | 15 min | One completed quarter-hour of additional lag. Adaptive groups per public host, up to four intervals per recovery. Requests use the eyeball filter. Health, analytics, registry, observatory and well-known paths are excluded. Other automation, including some replica checks, can remain. |
| Worker | 15 min | Adaptive invocations per service. Success means a successful runtime outcome. The three portals share one script. Timing quantiles are the last provider quantiles in a bucket. Shares use the arithmetic mean of sampled interval shares. |
| GitHub | 6 h | Snapshots, cumulative asset counters and a rolling 24-hour commit count. Recent releases are bounded to 100. On truncation omit release totals. Community requests use metadata, contributors, pulls, commits, releases and optionally Discussions. |
| GitHub Traffic | 6 h | Re-read completed UTC days within the rolling 14-day API window. Correct by day and retain sibling metrics on partial failure. Unique counters use the last observed daily value at coarser resolution. Publish rankings only once per fortnight. |
| Music | At read time | Read eligible counters through the same snapshot used by Live. The versioned overview returns the period summary. Use the existing Live route for time series, editions, tracks, credits, players and delivery nodes. |

On 15 December 2026 both Website Free zones reported 31 days of HTTP history, 30 days per query. Worker invocations reported 90 days of history and 32 days per query. Both datasets listed a 10,000 row limit. Cap each alias at 256 rows, except 1,024 for routes. Saturated aliases are omitted. The adaptive hostname dataset denied page views and both referrer fields. A separate [zone rollup](https://developers.cloudflare.com/analytics/graphql-api/migration-guides/zone-analytics/) supplies daily HTML responses and distinct IP counts. On 20 December existing RUM observations were readable with separate zone site tags and shared subdomain tags. See the [v4 evidence and activation conditions](../../docs/analytics/operations.md). Avoid duplicate injection and check sensitive routes at the provider.

### Audience and placement

The two zone reports cover their subdomains automatically. Register each public host and its optional Worker explicitly in `properties.mjs`. For `community.dottape.dev`, omit both path dimensions from GraphQL, including retries, and exclude the analytics endpoint. The board snapshot uses the separate `community` property. The Web comparison shows all hosts with observations.

- The Web and GitHub dashboards start with seven days. The API still defaults to 24 hours. Summary links keep the period and narrow to one property. Expand the series, filters or source panel for data, definitions and freshness. A daily series needs a closed UTC day within the selected window.
- Query `httpRequests1dGroups` every six hours for up to 14 completed UTC days. Keep each zone separate from the nine hosts. The latest daily [unique IP address count](https://developers.cloudflare.com/analytics/faq/about-analytics/) includes all subdomains and automation. Never add it across domains or days. Successful HTML responses are additive only across disjoint days in one zone. [Visits](https://developers.cloudflare.com/analytics/graphql-api/migration-guides/graphql-api-analytics/) are entry page views on individual hosts.
- Map only released country rows. Geometry is derived from [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) and pinned in `scripts/federation/world-geometry.mjs`. Smaller territories remain in the table. The separate top-page ranking takes only approved canonical HTML GET paths with 2xx responses and at least ten hits per path per quarter hour. Unreleased intervals contribute nothing to the ranking.
- `http_embed_requests` counts those successful HTML GETs to the exact player path `/embed/v1/`, including bots and direct requests. This subset overlaps both host traffic and the page ranking. Three loads and one eligible play mean three document requests and one play, never four visits. The existing iframe omits the referrer. Future attribution would require a separately agreed public placement identifier and a distinct aggregate. No page URL, fingerprint or join with listening events is needed.
- The docs Worker counts only full HTML navigations (GET 200, document destination, excluding indicated prefetch) from allowed external domains. A missing, forged or rate-limited header makes the result incomplete. Discard paths, queries and all other domains at the edge. Cap increments at 120 per minute per location. Read yesterday hourly and release only domains with at least ten hits, without a residual or denominator. Delete older counters on the same job, normally within 48 hours. A stopped schedule delays cleanup. Check job health after outages.

### Publication and storage

All instants are UTC epoch milliseconds. The API reports sample interval, collection and publication times separately. Observation source and property are fixed at dispatch. Never persist provider bodies, identifiers of visitors, raw URLs, request headers, query strings or upstream exceptions. Use one controlled dimension per slice. Under the default threshold of ten, suppress the entire provider country, route or GitHub referrer breakdown for that metric and interval. Unknown referrer hosts are suppressed. Unknown HTTP routes collapse to a fixed residual. Use only a predefined set of component and outcome labels. Do not join slices or infer individual behavior. This reduces disclosure risk but cannot eliminate inference across independent public datasets.

A job lease expires after two minutes. Transport uses fixed HTTPS origins, manual redirects, ten-second timeouts and at most twelve calls per job. Retry on later ticks with exponential backoff and jitter, honoring longer provider cooldowns. After three source intervals mark data stale. Disconnected probes produce no samples. Availability divides completed ready checks by completed checks. The numerator and denominator accompany period availability. One sample is insufficient for a trend. A failed check opens an observed interval until a successful check closes it. This brackets possible disruption, including intervening gaps. A provider overlap is a temporal comparison only. Independent verifiers would require a separate registered source.

The additive migration creates `obs_jobs`, `obs_buckets`, `obs_incidents` and three indexes. Immutable metric IDs, per-source bucket keys and upserts prevent duplicate samples. A bounded repair sweep runs every quarter hour and again five minutes into each hour, propagating dirty children through closed hours, days and months. Readers combine completed parents with pending tails. Preserve unrolled children. Prune clean sub-hourly buckets after seven days, hours after 90 days and days after 731 days. Retain GitHub Traffic days, months and incidents. No outside call can trigger repair. Replaying a missing Cloudflare window requires the source interval and a bounded cursor within provider retention. Never synthesize missing node probes.

### Serving

Read `https://stats.dottape.dev/api/analytics/v1/openapi.json` for the HTTP contract. The same resources exist on dottape.dev. GET and HEAD are public. The verticals are overview, music, web, github, infrastructure, network and community. Discover properties, metrics, sources, incidents and methodology separately. JSON includes health, completeness, quality and timestamps. CSV quotes fields and guards spreadsheet formulas. OpenMetrics publishes source health and only the latest scalar per property and metric as a gauge. No incident or dimension strings become metric labels. Exporters under `/api/analytics/live`, `weekly` and `metrics` retain their contracts.

The community resource is a current snapshot and accepts only the format filter. The production docs Worker reads the public aggregate endpoint at `https://community.dottape.dev/api/dottape/analytics` on cache misses, with no credentials, redirects or visitor headers. It retains only the fixed board, status, RFC and total counters. RFC counts overlap totals. A failed, inconsistent or older-than-15-minute result yields unavailable health and no readings. Local and preview hosts always return unavailable health. No historical buckets, account identifiers, content or D1 bindings are needed. Test with `node --test scripts/observatory-community.test.mjs` and check `?section=community` after release.

For historical reports use 24h, 7d, 30d, 90d, 1y or all. Hourly charts support up to seven days, daily up to 90 days, monthly longer. UTC intervals include the current bucket. Narrow by property or metric if the response hits 1,500 buckets or 1,800 output rows. At most 100 incident records are returned. The cache uses normalized keys, validators and a 60-second edge lifetime. Browsers revalidate, including when a CDN weakens the ETag for compression. The separate OBS_LIMIT namespace allows 120 cache misses per resource per minute per location without a visitor key. A shared limit can affect unrelated clients during a spike.

## Release checklist

1. Confirm the authenticated account, the exact Worker and REGISTRY binding, the existing five-minute trigger and the three public repositories. Use the private config generated by `scripts/community-release.mjs`. Leave the separate DB binding and proof keys intact.
2. Run `mise run verify`. Apply `scripts/federation/observatory.sql` and `scripts/federation/referrals.sql` to a local registry twice. Preview the docs and portal Workers, run `scripts/observatory-browser.mjs` and `scripts/blueprint-select-browser.mjs` with PLAYWRIGHT_MODULE, then run the portal and Blueprint suites. Dry-run Wrangler against each selected configuration.
3. Apply the same additive SQL to dottape-registry before deploying the Worker. Never replay demo admissions or music counters. Set secrets via Worker Secrets on dottape-docs only. Keep values out of the config, output, shell history and Git.
4. Set `OBS_CF_TOKEN`, `OBS_CF_ACCOUNT_ID`, `OBS_ZONE_DOTTAPE` and `OBS_ZONE_UNSTREAM`. Use [Account Analytics Read](https://developers.cloudflare.com/analytics/graphql-api/getting-started/authentication/api-token-auth/) on the hosting account and Analytics Read for the two named zones. The service reads only the scripts and public hosts in properties.mjs. Rotate the first account-owned credential before 15 December 2027. Verify a replacement before retiring its predecessor.
5. Install a private, webhook-free GitHub App on the three named public repositories. Set `OBS_GITHUB_APP_ID`, `OBS_GITHUB_INSTALLATION_ID`, and `OBS_GITHUB_PRIVATE_KEY` (PKCS#8 PEM). Request [Administration read](https://docs.github.com/en/rest/metrics/traffic) for traffic only. The other grant requests Contents and Pull requests read plus Discussions read on the standard. Metadata read is automatic. Do not select all repositories. An optional fine-grained `OBS_GITHUB_TOKEN` can replace the app when it is absent. Never use the community bot's write token.
6. Deploy the docs Worker with `--keep-vars --config .env.community.wrangler.json` from apps/docs, then the read-only portals with `--config portals/wrangler.jsonc`. Studio needs its own build and release only for shared UI changes. No DNS, paid add-on, external player release or new trigger is required.
7. Verify the public sources and a new successful job timestamp for each collector. Check conditional GET, exports, scope, expired and absent credentials, all locales and old music links. The browser scripts accept `--live`. For rollback restore the previous Worker versions in reverse order. Leave D1 intact.

If a source has no observations check the job state and last success separately. Empty datasets, expired grants, a revoked installation or a 403 quota response are different from zero traffic. Check permissions before retrying. A new credential may use the next cron slot after a previous backoff. Do not publish error details. A stuck lease expires without operator intervention.

## Capacity model

30 days, three archives per node, one five-minute trigger shared with existing services. The account already uses Workers Paid. These are engineering estimates, not measured billing or guaranteed capacity. See [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [pricing](https://developers.cloudflare.com/workers/platform/pricing/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [GraphQL limits](https://developers.cloudflare.com/analytics/graphql-api/limits/) and [GitHub REST limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).

- 8,640 existing cron invocations. Two status providers use up to 51,840 requests. Nine hosts and seven scripts use 46,080 GraphQL requests plus 240 zone queries. Six jobs per tick allow up to 30 GraphQL requests with all fallbacks versus the default 300 per five minutes. Three repositories at four runs a day use up to 4,680 calls including token exchanges, normally at most 39 per reporting hour. The default installation limit is 5,000 per hour. Anonymous requests share an IP quota of 60 per hour.
- Allow 6 existing range/health requests per node per tick and 3 full checks hourly. These are already in the monitor. Add no new probe round. The cron CPU ceiling for this interval on Paid is five minutes with a 30-second default. Model 50 ms incremental CPU per run (432,000 ms/month) and 10 ms per uncached read. Measure actual CPU and subrequests under load before expansion.
- Assume 25,920 fixed aggregate samples from shared network and status sources plus 46,080 Cloudflare windows and about 5,400 GitHub snapshots and daily replacements. Allow 8 D1 row writes including indexes and rollup repair, 20 reads and 2 KiB per sample before pruning. The table rounds up. Values represent monthly churn, not steady-state disk. With 7 days of raw data, 90 days of hours and two years of days, 2 KiB per retained bucket suggests roughly 200 MiB for today's properties before indexes and indefinite history. Measure actual file size regularly.

| Nodes | Existing probe calls | Samples | D1 writes | D1 reads before public traffic | Unpruned volume |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 108,000 | 94,680 | 0.76 M | 1.90 M | 185 MiB |
| 10 | 540,000 | 163,800 | 1.32 M | 3.28 M | 320 MiB |
| 100 | 5,400,000 | 941,400 | 7.54 M | 18.83 M | 1.80 GiB |
| 1,000 | 54,000,000 | 8,717,400 | 69.74 M | 174.35 M | 16.63 GiB |

The estimates below the table also need an allowance for 720 hourly referral jobs, up to 3,360 daily zone replacements and a single counter upsert per eligible document (at most 100,000 such statements for 100,000 document requests before throttling). Count indexes and job leases separately when measuring D1 usage.

At 100,000 page renders/month allow up to 300,000 Worker requests across the two services including a registry read for node health alongside each report. Count live refreshes as additional renders. With a hypothetical 80% edge hit rate and 500 rows per miss, allow 10 M extra reads. These assumptions need field measurement. The current model fits the included Paid quotas of 10 M requests, 30 M CPU ms, 25 billion D1 reads and 50 M writes per month if the account has room. Expected incremental spend is then USD 0. At full request and CPU overage the example adds about USD 0.073 excluding storage and unrelated account usage. Existing storage and operations are shared. Do not infer free capacity from plan names alone.

The last two rows are projections only. The two-node deployment pins are intentional. Shard scheduling, compact storage, budget per-origin concurrency and model the account's existing consumption before expansion. A thousand nodes would exceed the included write allowance on this assumption, exceed one D1 database's size if left unpruned and approach the Paid per-invocation subrequest limit on digest ticks. A change to that architecture needs separate review.
