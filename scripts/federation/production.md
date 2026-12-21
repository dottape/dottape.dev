# Public demo registry

The read-only [catalog](https://api.dottape.dev/api/registry/v1/catalog) is exposed by the DotTape API Worker. The private backend’s `REGISTRY` binding connects only to the separate `dottape-registry` D1 database. Never run these statements against the community or finance database. The node Workers have no D1 binding. Each receives its own R2 bucket and a separate origin proof secret.

| Node | Worker | Private R2 bucket | Public origin |
| --- | --- | --- | --- |
| dottape | dottape-demo-node | dottape-public-demos | https://tapes.dottape.dev |
| unstream | unstream-demo-node | unstream-public-demos | https://tapes.unstream.app |

The two origins share infrastructure and an account. They test replica routing, not independence from Cloudflare or a registry outage. There are no artist uploads, payments, personal copies or client relays. Public demo listening is opt-in. This does not change player embed permissions. The registry returns approved download locations, not streaming licenses or proof of authorship.

## Query

Use GET or HEAD. Exact filters `node`, `archive`, `edition`, `author` and `recording` can be combined. Edition and archive are distinct lowercase SHA-256 digests. For example, request `?node=unstream` or `?author=Robin%20Vale`. A credit is an edition-local declaration. The two versions of Harbour Lights have different artwork and edition digests. An edition filter includes ordered tracks. For the pinned Unstream demo only, the score groups each movement into 40 segments. The catalog preserves all 720 original occurrences in 18 movements. No per-track attribution is inferred from free text.

## Initial admission

Independent operators can use [self-service registration](admission-proposal.md). Only the two pinned origins above have managed public demo grants. Do not apply again for either origin.

Deploy registration in this order.

1. Check that the REGISTRY database is `dottape-registry` and apply [applications.sql](applications.sql) there after [catalog.sql](catalog.sql). Check the new table, four named indexes and both triggers. Leave existing replica rows untouched.
2. Deploy `apps/docs/registry/wrangler.verifier.jsonc` as a private Worker with public-only outbound requests. No public routes or credentials are required.
3. Regenerate the docs configuration with `scripts/community-release.mjs`, preserving the existing database IDs, login email service and secrets. Confirm NODE_VERIFIER, NODE_LIMIT, NODE_INTAKE and the verified moderator contact. Deploy the tested site and Worker with the generated configuration and `--keep-vars`, followed by the portals Worker.
4. Check the anonymous application endpoint and all four localized entry pages. Verify the pinned catalog and replica counts separately. See the [operator guide](admission-proposal.md) for shutdown and retention.

Use an isolated operator directory outside source control and the approved [node template](https://github.com/dottape/node-cloudflare) with its restricted demo modes. Check the three immutable archive pins in both projects. Confirm the new R2 buckets have no public R2 domain or custom bucket domain. The custom hostnames point to Workers, not to buckets.

1. Apply `scripts/federation/catalog.sql` once to the dedicated database. Confirm all tables are empty.
2. Run `mise exec -- node scripts/federation/admit.mjs issue "$DIR"`. Within 15 minutes, place each service's own challenge file (`dottape.txt` or `unstream.txt`) at `verification/domain.txt` in its assigned bucket. Use a single-part PUT with no trailing newline.
3. Run `mise exec -- node scripts/federation/admit.mjs verify "$DIR" "$UNSTREAM_DEMO"` using the public On the way home archive. The command checks each exact HTTPS origin, the node profile, availability and all three local hashes before preparing any releases. Remove both challenge objects. Keep the local admission database private.
4. For each of the three reviewed digests put the prepared ZIP into `public/<digest>.tape` on each node. Only after verifying the file, put the matching marker into `published/<digest>.json`. A marker for another file cannot extend the deployed allowlist.
5. Run `mise exec -- node scripts/federation/admit.mjs seed "$DIR"`. Inspect `seed.sql` in that directory. Import it only into the verified empty registry. Expect two services, three editions, six locations, five edition credits and 724 occurrences. Do not commit generated SQL. Use the [release configuration](../../docs/community.md) with both distinct database bindings.
6. Apply `scripts/federation/managed.sql` once after approving the two origins, the six existing demo grants, and reporting for all six. This step activates collection. Do not replay the activation after a withdrawal. Deploy the registry with both bindings before the nodes. Provision separate 32-byte random secrets encoded as lowercase hexadecimal for each operator. Map the corresponding registry secrets `DOTTAPE_PROOF_KEY` and `UNSTREAM_PROOF_KEY` to each node’s own `DOMAIN_PROOF_KEY`. Never commit the values.
7. Run `mise exec -- node scripts/federation/smoke.mjs` after release. Verify fresh health and probe times on the published catalog. Download each advertised URL without credentials or redirects, check the exact length and SHA-256, then check a 206 range response. A scheduled check must update both node observations. Never force an outage on the live service for a test.

## Operation

Every five minutes the existing cron checks `/healthz`, `/readyz`, `/metrics` and each approved archive's tail range. The full digest is checked hourly and after a failed range or digest. Monitoring requests use only fixed deployment pins. It cannot grant permissions or discover new objects. Suppress stale observations at 15 minutes, stale full-file proofs at two hours, and expired authorizations immediately. Check storage operation and Worker usage as traffic changes.

At activation and within seven days of expiry, a fresh nonce and per-origin HMAC confirm the enrolled HTTPS service. The monitor repeats all full hashes before extending a managed 30-day lease. Only matching unexpired grants and revisions can renew. A changed operator or domain requires a new admission review. Disable automation by removing the corresponding managed rows. A failed check leaves the original deadline in force. After expiry, repeat admission and review permissions manually. Never replay the initial import to restore missing grants.

## Open Analytics Live and public portals

Apply `scripts/federation/live.sql` after `managed.sql` in the dedicated registry database before deploying the live Worker. For the 15 December 2026 transition only, verify after deployment that every earlier count belongs to that same UTC day before applying `scripts/federation/live-backfill.sql`. Reconcile daily and monthly totals against the existing weekly counts. Never create hourly observations for those earlier counts. Do not run that backfill for a new installation.

Check `/api/analytics/live` for current JSON and `?period=today`, `7d`, `30d`, `12m` and `all` for the other periods. The default `live` covers the current UTC hour and the previous 23 hours. The dashboard refreshes visible totals every 30 seconds and details every minute. Trending compares the last seven calendar days including today with the preceding seven. The network monitor runs separately every five minutes.

Live JSON has two independent breakdowns. Sum `players[].listens` and `deliveries[].downloads` separately and check them against the matching totals for every period. Do not join the groups or infer a download source from playback. Weekly JSON and OpenMetrics keep their existing dimensions.

The pilot uses one eligibility grant for all plays. For a play, the legacy `live_counts.node` column holds a stable player counter. The existing `unstream` counter belongs to `unstream-web`. For a delivery the same column holds the serving node. Never repurpose a historical counter. No migration or backfill is required for these breakdowns.

Before adding a web player, review consent, eligibility and attribution. Give each accepted origin its own ID and counter in `apps/docs/registry/pins.mjs`, test independent reporting and totals, and update the public notices. Origin is a routing hint and can be forged. Two clients sharing an origin cannot be distinguished this way. Desktop clients need separate registration and reporting rules before activation. Do not trust a caller-provided player ID or accept a generic null origin.

The registry collects only the pinned public demos. Set `analytics_from` to NULL to stop reporting for a grant. Node deliveries are HMAC-authenticated and use separate domain prefixes from challenges. A random replay nonce expires after two minutes and is purged by the next five-minute cron. Label every full technical probe with `X-DotTape-Probe: 1`. The two example download buttons use a ready replica while previews keep their static URLs. Direct access to a bundled asset does not enter the counters.

Browser plays are best-effort, self-reported and limited by a shared per-track rate cap. Neither metric is fraud-resistant or suitable for settlement. Exact counts are public from one qualifying event. During low traffic, changes may reveal activity even without listener identifiers. Retain hourly aggregates for 32 days, daily aggregates for 13 months and monthly totals while eligible. Keep the current week plus 52 closed weeks. Check `/api/analytics/weekly` for closed weeks and `/api/analytics/metrics` for all-time OpenMetrics counts. Verify with isolated local fixtures and avoid adding simulated events to public counters. A grant must still be valid for its reports to appear. No author attribution is inferred from an edition credit.

Run `mise exec -- pnpm build:portals` before previewing the separate read-only Worker in `apps/docs/portals/wrangler.jsonc`. With a local routes-free config on port 8818 and the registry Worker on 8816, run `scripts/portal-browser.mjs` via Node with PLAYWRIGHT_MODULE set. For approved releases use the portals configuration, then check with `--live`. The three custom domains read only public endpoints and require no account or database bindings.

To withdraw a demo, remove its release markers from both buckets and delete only the matching registry grants. Confirm both endpoints return 404 and the catalog no longer advertises it. Removing a registry listing alone does not disable direct downloads. For a service incident, revoke its grants, expire the service and check the other location. Roll back a faulty Worker version separately, preserving the database and unrelated mail and login bindings.

## Public demo artwork

The portals use the same front shell, label positions and spindle geometry as the Playground. Measurements and profile views stay in the specification. Only the two approved illustrated demos supply original PNGs. The audio-only edition uses the unprinted front shell. Browsing a gallery never downloads the archive or records a play.

To reproduce the artwork from the two local illustrated originals, run `mise exec -- node scripts/federation/portal-art.mjs examples/harbour-lights-illustrated/harbour-lights-illustrated.tape /path/to/on-the-way-home.tape`. The importer checks pinned archive and edition digests, validates the manifest and verifies each front cover and side label before copying it. Review `apps/docs/portals/artwork.json` and the content-addressed PNGs in `apps/docs/portals/public/art/` together. Run `mise run verify` and the browser checks above. Recheck publication rights before including any other edition.
