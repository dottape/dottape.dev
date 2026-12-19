# Open Analytics v4 · delivery and verification

Local candidate, 20 December 2026. **Implemented** means working in this repository. No production release, plan change, data migration, paid activation, external repository edit, new tracker or legal approval. See [discovery and ADRs](README.md), [operations, evidence and costs](operations.md) and [repository handoffs](handoffs.md).

## Delivery matrix

| # | Deliverable | Status and scope |
| ---: | --- | --- |
| 1 | Existing implementation | Implemented · inventory and historical correction report |
| 2 | Cross-repository map | Implemented · owners, shared transport and trust boundaries |
| 3 | Provider matrix | Implemented · [Apple, Google and GitHub](store-providers.md) and [Cloudflare](operations.md). App access unverified |
| 4 | Roadmap | Implemented · staged decisions and remaining work below |
| 5 | Architecture decisions | Implemented · ADRs 01–07 |
| 6 | Metric registry | Implemented · model, provenance and localized labels. Current Openheard gauges have their own snapshot definitions |
| 7 | Telemetry | Implemented locally · [JSON Schema, validator, sender and disabled receiver](telemetry.md). Analytics Engine writes tested with a fake binding only. Production ingestion and scheduled SQL publication blocked pending approval |
| 8 | Cross-platform specification | Implemented · [observer contract](listening.md) and portable JSON vectors |
| 9 | Native adapters | Blocked · separate Unstream repository authorization and device verification |
| 10 | Apple provider | Blocked · no authorized reports, app scope or matched reporting window |
| 11 | Google provider | Blocked · no verified reporting account, Play channel or exports |
| 12 | Accounts | Implemented locally · [coarse stocks](stocks.md), off by default. Flows and unsupported roles unavailable |
| 13 | Community | Implemented · existing credential-free current aggregate feed and enriched provenance. Membership and health extensions planned with Openheard |
| 14 | Creator and catalog architecture | Implemented · deduplicated ready catalog stock and publication policy. Creator roles and per-work reporting unavailable |
| 15 | Intentional listening | Implemented · independent reference observer and fixtures |
| 16 | Web and native playback integration | Blocked · requires owner review, new player builds and native test evidence. No completed tapes reported |
| 17 | Completion methodology | Implemented · policy 1, distinct coverage, elapsed time and natural ends |
| 18 | Dashboard | Implemented · 13 localized views, existing entry URLs preserved. Unsupported store, creator and listening reports hidden |
| 19 | Public API | Implemented · 17 v1 resources with OpenAPI. Additive release. A separate v2 is unnecessary for these changes |
| 20 | Machine-readable methodology | Implemented · v4 definition metadata, provider capabilities, scope and synchronization. Per-report last observation can be null |
| 21 | Privacy documentation | Implemented · public pages in four languages, risk register and rollout conditions. Legal determination pending |
| 22 | Publication policy | Implemented · public, internal and restricted boundaries. No new raw-data endpoint |
| 23 | Cost assessment | Implemented · four scenarios, quota assumptions and variable rates. No measured production bill |
| 24 | Tests | Implemented · real SQLite migrations and local Workers, provider fixtures, privacy controls, listening and browser tests |
| 25 | Deployment | Implemented · guide only. Execution blocked pending separate approval |
| 26 | Rollback | Implemented · guide only. No production rollback rehearsal |
| 27 | Historical corrections | Implemented · labels and semantics. No rewrite, interpolation or retroactive events |
| 28 | Owner handoffs | Implemented · [standalone prompts](handoffs.md) |
| 29 | Verification report | Implemented · this file |

## Roadmap and limits

- **0–1** Discovery and core corrections complete locally. Keep investigating provider drift. Bot series begin with new observations. Named bots, AI training intent, crawled-path breakdown, landing attribution, campaign attribution and an annotation editor remain unimplemented. Public referrer channels are coarse, independent signals.
- **2** Contract and ingress available for controlled tests. No production dataset, persistent queue, attestation, query service or live product instrumentation. No platform or distribution filters until publishable data exists.
- **3** Community snapshot remains current-only. The implementation uses the Openheard service on cache miss, separate from scheduled external provider synchronization. Account stocks require explicit activation. No inferred role counts, registration flows or DAU.
- **4–5** Playback reference verified in Node only. Web, iOS, Android, watchOS and store synchronization require owner work. Cold starts, casting, lock screen, interruptions, upgrades, battery, consent UI and regressions on physical devices remain untested. No native desktop or hardware SDK is applicable here.
- **6–7** Aggregate API and evidence-backed directory are local. Third-party certification, public licensing, creator comparison and commercial analytics are outside this release. No automated compensation. The open format, current draft, old draft and all existing playback requirements are unchanged.

## Verification evidence

- `mise run verify` passed with 442 tests, zero failures or skips, toolkit typecheck, Astro diagnostics, documentation, Studio and portal builds. Output checks covered 185 HTML files, 182 agent resources and 18,718 local references. Studio still reports one existing deprecation hint for returnValue. No separate lint task is defined.
- Local Wrangler on ports 8816 and 8818 used isolated registry state and synthetic aggregates. Reapplied the observatory and referral migrations. Exercised JSON, CSV, API schema, monthly overview and invalid filters. The unconfigured receiver returned 404. The mixed source query initially exceeded the D1 bind limit. It now uses bounded JSON lists. A failed filter combination returned 400 without Retry-After.
- Regression tests reproduce and fix the 24-hour zone selection, an incorrect collection date on a withheld gauge after monthly rollup, and a 503 caused by incompatible UI filters.
- Live read-only evidence is recorded in [operations](operations.md). No private account rows were accessed. Real provider checks did not test the deployed candidate, secret permissions, cron operation, app store access, hardware or collection coverage of the entire ecosystem.
- `scripts/observatory-browser.mjs` passed 104 local no-JavaScript checks across 13 sections × 4 locales × Chromium desktop/light and WebKit mobile/dark. The test checks layout, accessible table navigation, cookie absence, missing beacons and English HTML/API parity. Six additional JS-enabled mobile Chromium smoke checks passed for Italian overview and the five new sections, including keyboard filter expansion, no page errors, no off-origin requests and no cookies. These checks do not certify WCAG conformance.
- `git diff --check` passed. No dependencies were added. Localized methodology and privacy notes use the original public source paths. Engineering reports remain outside apps/docs/content.mjs.
