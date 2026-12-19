# Open Analytics v4 · discovery and decisions

Assessment baseline 2026-12-20, DotTape df32c44. Engineering notes, excluded from public exports. The [public methodology](../open-analytics.md) governs existing releases. See the [provider matrix](store-providers.md) and [operating procedures](../../scripts/federation/observatory.md).

[Delivery status and verification](verification.md) · [Historical corrections, costs and release](operations.md) · [Repository handoffs](handoffs.md)

## Inventory before implementation

| Owner and evidence | Observation and responsibility |
| --- | --- |
| DotTape README, manifesto, decision register and spec/v0.2 | A finite independent edition includes both sides, ordered audio, intentional silence and editorial material. Portable alpha uses 48 kHz frames. v0.1 public demos remain supported. Authentication, callbacks, statistics and connectivity have no place in conformance. Studio and Playground run locally. A request to a spec path cannot prove download, validation or adoption. |
| apps/docs/worker.mjs, observatory, registry, scripts/community-release.mjs | dottape-docs owns APIs, D1 REGISTRY, five-minute cron, service bindings and separate DB. dottape-portals renders Stats, Registry and Network on one Worker. Keep host and script series separate. dottape-studio serves static assets. Node verifier has no public route. |
| apps/auth, apps/docs/identity-worker.mjs and community/auth.sql | dottape-auth fronts auth and account via ISSUER. Better Auth user records, OTP, GitHub, linking, passkeys and wallet flows. OAuth code with S256 PKCE, profile, community read/write and optional preferences. Linked providers are many-to-one. No dependable lifecycle log, disabled flag or creator role. Email verification says nothing about a person's identity. |
| openheard b3d8ea1, dottape/analytics.mjs, packages/db/src/schema/feedback.ts | Separate Community Worker. Default workspace membership includes administrators, independent of registration. Public snapshot counts visible posts, public comments, votes and changelog, excluding hidden or merged posts. Boards/status and RFC subsets overlap. Membership, moderation and report details are absent from this feed. |
| unstream c00e574, README, PROJECT_CONTEXT, apps/web/src/story.ts | The published position is “Music is not a feed”. No separate manifesto file found. Static Astro/TypeScript with C/Wasm, one transport for deck and mini-player. Existing listening.ts reports consented public demo track plays after min(30s,90%) with archive, side and position. Never reinterpret as completions. Embed defaults off. Check DNT/GPC independently of the stored consent flag. |
| unstream apps/ios, apps/android, docs/ios-watch.md, docs/player-preferences.md | SwiftUI AVPlayer/AVAudioSession, AirPlay and independent WatchConnectivity copies. Kotlin Compose AudioTrack, focus, Bluetooth and remote Cast. Preference grant covers UI. Never join library, head, remote commands or watch transfers. TestFlight feedback is selective. No confirmed public store, desktop, hardware or Dart build. |
| node-cloudflare eb30c32, dottape-github 737925d | Independent demo delivery code and organization profile. Count eligible complete deliveries once at the node. Catalog editions can have multiple replicas. Credits are neither accounts nor verified creators. |
| dottape-backoffice aba792e, emailflare-prep/upstream and sibling folders | Private Gateway administration, mail and sign-in operations are excluded. No additional product checkout found in json-render-shadcn or lter. No external checkout changed. |

Read-only probes returned 200 for Stats v1 overview and web (partial), Community and GitHub (available). Public HTML retrieved from docs, player, Stats and Community showed no Cloudflare Insights script. This does not establish dashboard configuration, SPA coverage or absence on other routes. GitHub CLI read the public repo and both traffic endpoints. Wrangler has an interactive login. Unsigned GraphQL returned 400. Apple apps and Google reporting apps returned 401 without authorization. No analytics connector for these private reports was available. Never borrow interactive operator tokens for jobs.

Legacy /ph/ Meta opt-in uses a separate cookie, event ID, IP and user agent in meta-events.mjs. Exclude it from this pipeline and review separately before any global privacy claim. The legacy public demo Live endpoint publishes small exact counts, unlike thresholded weekly reports. Preserve compatibility and never join it with new listening events, private assets or identities. Avoid presenting exact live values as anonymous by construction.

## Decisions and staged plan

1. **ADR 01 · Correct in place.** Retain v1 paths, keys and observations. Distinguish edge estimates, RUM and player signals. Use last daily distinct counts. Separate overlapping domains, hosts and workers. Publish supported bot groups only. No inferred human remainder.
2. **ADR 02 · Optional instrumentation.** Separate closed event contract and disabled-by-default first-party receiver. No extra SDK, auth, storage queue or per-device rate key. Review infrastructure logs, lawful basis, origin, cost and abuse before enabling any binding. Fail closed on missing controls.
3. **ADR 03 · Aggregate at source.** Only release coarse approved account stocks from DB. Community provides public state. Count available catalog editions once. Never infer roles or gross flows from snapshots. No active accounts without a new decision.
4. **ADR 04 · Listening policy 1.** Build a portable reference observer and shared vectors here. Use measured intervals and natural ends. App integration belongs to the separate player owner. No playback changes here.
5. **ADR 05 · Store boundaries.** Require approved reports, calendar, definitions, completeness and privacy checks per store. Never infer installs from traffic. Keep native and test channels distinct. See store matrix.
6. **ADR 06 · Open aggregate data.** Extend the existing registry, HTML and versioned API over D1. Reuse leases, backoff, UTC rollups, validators and read limits. Avoid a duplicate v2 surface until a breaking change. Keep raw events out of D1. No redistribution licence selected.
7. **ADR 07 · Expansion.** Maintain implementations separately from adoption. Require evidence, consent and non-reconstructable cohorts before any per-work report. No artist rankings or payments from analytics. Keep financial reconciliation in a separate audited system.

Each step requires contract or source tests before release. Validate localized rendering, local Workers and full builds. Follow each owner's deployment rules separately. Open decisions include publication thresholds, series corrections, provider rights, legal review and device coverage.
