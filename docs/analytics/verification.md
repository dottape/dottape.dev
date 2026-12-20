# Open Analytics v4 · delivery and verification

Release record, 20 December 2026. **Implemented** means working in this repository. The production record below identifies deployed features. No plan change, data migration, paid activation, cross-site identifier or legal approval. See [discovery and ADRs](README.md), [operations, evidence and costs](operations.md) and [repository handoffs](handoffs.md).

## Collector status and publication

The source table reports successful checks separately from availability. A completed check may yield no publishable cells. The dashboard never discloses whether a withheld count was zero or below the threshold. For browser data the reporting day is the previous complete UTC day at the last successful check. Accounts use the snapshot day. Optional telemetry leaves a full day for reporting, so the first eligible read of 20 December is on 22 December UTC. Eligibility is not a promise of publication. A failed retry can coexist with older data.

## Delivery matrix

| # | Deliverable | Status and scope |
| ---: | --- | --- |
| 1 | Existing implementation | Implemented · inventory and historical correction report |
| 2 | Cross-repository map | Implemented · owners, shared transport and trust boundaries |
| 3 | Provider matrix | Implemented · [Apple, Google and GitHub](store-providers.md) and [Cloudflare](operations.md). App access unverified |
| 4 | Roadmap | Implemented · staged decisions and remaining work below |
| 5 | Architecture decisions | Implemented · ADRs 01–07 |
| 6 | Metric registry | Implemented · model, provenance and localized labels. Current Openheard gauges have their own snapshot definitions |
| 7 | Telemetry | Implemented · [schema, receiver, sampled estimates](telemetry.md). Persistence and first real publication require live eligible events |
| 8 | Cross-platform specification | Implemented · [observer contract](listening.md) and portable JSON vectors |
| 9 | Native adapters | Implemented in Unstream for iPhone and Android. Private iPhone beta available. Production distribution and physical device testing pending |
| 10 | Apple provider | Blocked · no authorized reports, app scope or matched reporting window |
| 11 | Google provider | Blocked · no verified reporting account, Play channel or exports |
| 12 | Accounts | Implemented · [coarse stocks](stocks.md), enabled on the production issuer. Flows and unsupported roles unavailable |
| 13 | Community | Implemented · rounded daily membership where eligible, public reply coverage and contribution gauges |
| 14 | Creator and catalog architecture | Implemented · deduplicated ready catalog stock and publication policy. Creator roles and per-work reporting unavailable |
| 15 | Intentional listening | Implemented · independent reference observer and fixtures |
| 16 | Web and native playback integration | Implemented · Web, Swift and Kotlin, opt-in and local delivery logs. No store release |
| 17 | Completion methodology | Implemented · policy 1, distinct coverage, elapsed time and natural ends |
| 18 | Dashboard | Implemented · 14 localized views. Unsupported store and creator reports hidden |
| 19 | Public API | Implemented · 18 v1 resources with OpenAPI 1.3.0 including listening. Existing paths preserved |
| 20 | Machine-readable methodology | Implemented · v4 definition metadata, provider capabilities, scope and synchronization. Per-report last observation can be null |
| 21 | Privacy documentation | Implemented · public pages in four languages, risk register and rollout conditions. Legal determination pending |
| 22 | Publication policy | Implemented · public, internal and restricted boundaries. No new raw-data endpoint |
| 23 | Cost assessment | Implemented · four scenarios, quota assumptions and variable rates. No measured production bill |
| 24 | Tests | Implemented · real SQLite migrations and local Workers, provider fixtures, privacy controls, listening and browser tests |
| 25 | Deployment | Implemented · production Docs and Portals verified |
| 26 | Rollback | Implemented · guide only. No production rollback rehearsal |
| 27 | Historical corrections | Implemented · labels and semantics. No rewrite, interpolation or retroactive events |
| 28 | Owner handoffs | Implemented · [standalone prompts](handoffs.md) |
| 29 | Verification report | Implemented · this file |

## Roadmap and limits

- **0–1** Discovery and core corrections released. Keep investigating provider drift. Bot series begin with new observations. Selected [bot paths](bot-pages.md) and [browser entries](rum.md) have suppression rules. Named bots, AI training intent, campaign attribution and an annotation editor remain unimplemented. Public referrer channels are coarse, independent signals.
- **2** Ingestion and delayed SQL aggregation configured. Studio and Playground use [per-page choices](tools.md). No persistent queue or trust in client claims. Only aggregated estimates are eligible for release.
- **3** Community snapshot remains current-only. The implementation uses the Openheard service on cache miss, separate from scheduled external provider synchronization. Account checks run daily. No inferred role counts, registration flows or DAU.
- **4–5** Native observation has fixture, build and emulator coverage. Physical device power tests, real distribution and store report permissions remain open. No desktop or hardware SDK is applicable here.
- **6–7** Aggregate API and evidence-backed directory are online. Third-party certification, public licensing, creator comparison and commercial analytics are outside this release. No automated compensation. The open format, current draft, old draft and all existing playback requirements are unchanged.

## Initial release evidence (before player integration)

- `mise run verify` passed with 460 tests, zero failures or skips, toolkit typecheck, Astro diagnostics, documentation, Studio and portal builds. Output checks covered 185 HTML files, 182 agent resources and 18,718 local references. Studio still reports one existing deprecation hint for returnValue. No separate lint task is defined.
- Local Wrangler on ports 8816 and 8818 used isolated registry state and synthetic aggregates. Reapplied the observatory and referral migrations. Exercised JSON, CSV, API schema, monthly overview and invalid filters. The unconfigured receiver returned 404. The mixed source query initially exceeded the D1 bind limit. It now uses bounded JSON lists. A failed filter combination returned 400 without Retry-After.
- Regression tests reproduce and fix the 24-hour zone selection, an incorrect collection date on a withheld gauge after monthly rollup, and a 503 caused by incompatible UI filters.
- Live read-only evidence is recorded in [operations](operations.md). No private account rows were accessed. Provider probes alone establish neither Worker permissions nor complete ecosystem coverage. See the production evidence below.
- `scripts/observatory-browser.mjs` passed 104 local no-JavaScript checks across 13 sections × 4 locales × Chromium desktop/light and WebKit mobile/dark. The test checks layout, accessible table navigation, cookie absence, missing beacons and English HTML/API parity. Six additional JS-enabled mobile Chromium smoke checks passed for Italian overview and the five new sections, including keyboard filter expansion, no page errors, no off-origin requests and no cookies. These checks do not certify WCAG conformance.
- `git diff --check` passed. No dependencies were added. Localized methodology and privacy notes use the original public source paths. Engineering reports remain outside apps/docs/content.mjs.

## Production evidence · UTC

- Commit `673ff79` reached origin/main. README and Discoverability checks passed. Docs and Portals were deployed in that order using the generated production configuration and the portal Worker configuration. Preflight and postflight matched entry points, custom domains, assets, D1 and service targets, rate limits, flags, expected secret names and the five-minute trigger. Account aggregates were enabled and two existing site tags were configured as secrets. No new browser script was installed.
- The 19 December 23:55:51 check advanced both nodes, returned three public editions and completed the Accounts and dottape.dev browser checks with insufficient publishable data. The 20 December 00:00:52 check reached Studio. Empty values were withheld. Direct remote D1 command access was denied (7403). This verifies the scheduled path and public response, without an independent comparison against the identity database.
- Live browser checks covered 104 observatory views, 42 portal checks and 14 select controls. The control test now accepts the visible Studio quality selector and still checks the dropdown behavior.
- The follow-up fixes a midnight gap in rolling stock views. `sourceWindows` records provider-specific bounds in mixed JSON reports. Browser observations use whole UTC days consistently across overview, audience and acquisition. Calendar milestones are editorial metadata, excluded from measurements. Live GraphQL reads accepted both new entry dimensions on all seven hosts and the selected verified-bot page query on dottape.dev without fallback. No eligible fine-grained breakdown is implied by a successful query.

### Follow-up release and cross-checks

- `635f01a` and `e429ca9` reached origin/main. Both CI checks passed. The second release used the same explicit Wrangler configurations for dry runs and deployments. The approved target versions are Docs `985e7b2c-b2a6-448d-bb34-35eeb5a8242c` and Portals `0473a235-8c0d-411a-bc4a-51167ef58d3a`. No Studio or other service release. Bindings and routes matched after deployment. The on-demand 24-hour catalog returned three editions across midnight.
- All seven RUM host checks succeeded by 20 December 00:05:54 UTC. Independent GraphQL replays matched suppression for the same reporting days (18 December for the documentation host and 19 December for the others). No historical import. The live registry listed 74 definitions. Eight localized browser and account views showed successful checks with no invented zero. Both node checks advanced. The 104 + 42 + 14 browser checks passed on the second release.
- The seven home pages responded in Chromium. No RUM script was seen from this vantage point. Documentation and Studio reported inline script CSP warnings. The browser check cannot establish injection in other regions or full client coverage. Site management access remains unavailable. Cloudflare [documents regional exclusion and automatic setup](https://developers.cloudflare.com/web-analytics/get-started/). No additional beacon was installed or CSP weakened.
- Analytics Engine SQL returned zero datasets for the approved account. The internal reader is outside the deployed import graph. The provider accepted its aggregate query against a constant subquery and correctly suppressed a single synthetic row. The provider rejected a ten-row UNION ALL test input. The reader does not use UNION ALL. Numeric weighting, multiple samples and malformed responses were verified locally with SQLite and fixtures only. No live event was written or read.
- All 17 resources in the deployed OpenAPI 1.2.0 document responded with methodology 4. CSV and OpenMetrics exports were checked separately.

### Optional analytics release · 20 December 2026 UTC

DotTape shipped `ece3d0c` and `27d2043`, Unstream Web shipped `9b4e223` and Openheard shipped `15542bf`. The iPhone and Android changes at `a61592c` and `a7bf8d2` reached Unstream main before the separate TestFlight release below. No app was published to a store. No paid service or plan change was requested from Cloudflare.

| Production Worker | Active version after release |
| --- | --- |
| dottape-docs | 14be045d-29da-42cf-b380-4a2817a3c2ee |
| dottape-portals | b2016073-45a5-4cc1-bfc5-fea722739b49 |
| dottape-studio | 8a5766e6-51eb-414b-bdff-566166bf87a0 |
| unstream-web | 89cde735-a5e5-4925-9fdf-a531a47db170 |
| dottape-openheard | 5dcc5a9a-e63b-4a1c-9e25-a7e904fe2eb5 |

**Production checks**

- Compared dry runs, versions, domains, bindings, secret names and schedules against the previous configurations. No pre-existing binding was lost. Both registry node probes advanced at 07:00 UTC. The catalog still served three editions. The Openheard membership check at 07:00:10 UTC reached the Community API. Accounts and browser snapshots returned insufficient data, so no totals were inferred.
- OpenAPI 1.3.0 listed 18 paths. Listening returned unavailable with no rows and Completed Tapes first. Adoption included the Studio export metric. The three first-party receivers returned 405 for GET, 400 for an empty JSON object and 403 with GPC.
- Docs, Studio and Unstream Web have the same production Analytics Engine binding. The operator SQL call succeeded. At verification the table was absent from SHOW TABLES. No valid synthetic event was submitted to production. Real ingestion, the scheduled reader's credentials and publication remain unverified. The first possible daily read is 22 December UTC, subject to consented traffic, provider availability and minimum sample counts.
- Chromium and WebKit exercised 112 no-script observatory cases, 14 picker checks and the public portal views. WebKit intermittently logged Cloudflare Script Monitor report-only warnings. The live test separates known same-origin monitor diagnostics from enforced CSP violations. The [RUM check](rum-coverage.md) again found no beacon on the seven roots in either browser from this location.
- Fresh mobile-width contexts on the deployed pages verified default-off consent, log visibility, clearing and withdrawal for Playground, Studio and Unstream. Validation, playback start and J-card requests were intercepted locally and answered with a simulated 204. No Studio export was sent. Acknowledgement only means that a receiver accepted the request. Clearing the local log cannot retract an earlier request.

**Build and device evidence**

- DotTape verification passed 465 tests and checked 185 HTML files, 182 agent resources and 18,750 local references. Unstream verification and production page checks passed. Openheard passed 12 analytics tests with local SQLite.
- Swift tests, shared policy vectors, an unsigned iPhone release build and static analysis ran locally. Android compilation, lint and emulator instrumentation covered playback and consent. Physical devices, remote audio routes, battery measurements, real production distribution and store reporting remain outstanding. This release excluded testing channels. See [release and rollback](operations.md#opt-in-release--20-december-2026).

### Roadmap and external iPhone beta · 20 December 2026 UTC

The localized DotTape roadmap at `cf7d657` shipped on Docs version `c8db0cc8-d575-4166-992b-d50660b0db7d`. All 46 bindings, the route and schedule matched the preceding deployment. Verified four public roadmap pages and the DotTape and Unstream boards on Openheard.

Apple approved Unstream 0.1.0 (16) from `6d92185` for private external testing. App Store Connect returned `IN_BETA_TESTING` at 07:14 UTC. Build 16 could not contribute listening observations. See the [build 17 exception](telemetry.md#adr-08--consented-testflight-listening). No public store release or installation on a tester device was verified.

### TestFlight listening · 20 December 2026 UTC

- DotTape `313c49f` deployed to dottape-docs as `1ea5fb59-fa8a-443b-b3ca-ec141827030d`. The 46 bindings, entry point, schedule and domain matched the previous release. Revert to `c8db0cc8-d575-4166-992b-d50660b0db7d` to exclude TestFlight again. Both node probes advanced at 07:35 UTC. All eight localized notice and methodology pages returned 200. Production rejected a TestFlight import with 403.
- DotTape passed 466 tests. Unstream `0250be5` passed the 14 Swift tests, onboarding and consent checks, simulator onboarding UI tests, release build, signing and static analysis. Apple approved 0.1.0 (17) for both private groups. App Store Connect confirmed both groups in beta testing at 07:37 UTC.
- No simulated listen entered the production dataset. Installation, StoreKit verification on physical phones, live admission, persistence and eligible daily totals are separate checks still requiring authorized real use. See [the distribution exception](telemetry.md#adr-08--consented-testflight-listening).

### Collector status release · 20 December 2026 UTC

- Production Docs version `e9ba5d8a-c69c-4772-8077-16033b059961` and Portals version `01970d75-0dac-4ece-a5d9-e840db44fab2` came from `18a2c0e` and `0c4ef33` respectively. Entrypoints, routes, bindings, variables, secret names and schedules matched the original deployments. No plan, schema, beacon, consent or threshold changes. For rollback, restore Portals `b2016073-45a5-4cc1-bfc5-fea722739b49` then Docs `1ea5fb59-fa8a-443b-b3ca-ec141827030d`.
- 469 automated tests passed. Chromium and WebKit passed 112 live no-script dashboard checks, 42 live portal checks and 14 live picker checks. WebKit logged report-only Script Monitor warnings on Registry. The catalog retained three editions. Both node samples advanced at 17:55 and 18:00.
- The API reported 7/7 successful browser checks, 1/1 Accounts, 9/9 HTTP and 7/7 Workers. Checking a provider does not establish client delivery. Read-only GraphQL replays passed the public filters for four dottape.dev cells on 16 December and none across seven sites on 18–20 December as of the check. The 20th was incomplete. No backfill. Neither browser saw a standard beacon on the seven roots from this location. RUM configuration access returned 403. Injection coverage remains unverified.
- The production event dataset existed and had web observations. No TestFlight channel appeared at the pre-release check. The API rejected an empty envelope with 400. No synthetic listens were submitted. First eligible read for 20 December is 22 December UTC, with suppression still applied. A real opted-in device submission and subsequent eligible public totals remain separate verification steps.
