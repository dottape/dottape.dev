# Public demo registry

The read-only [catalog](https://dottape.dev/api/registry/v1/catalog) lives on the DotTape documentation Worker. Its `REGISTRY` binding connects only to the separate `dottape-registry` D1 database. Never run these statements against the community or finance database. The node Workers have no D1 binding. Each receives only its own R2 bucket.

| Node | Worker | Private R2 bucket | Public origin |
| --- | --- | --- | --- |
| dottape | dottape-demo-node | dottape-public-demos | https://tapes.dottape.dev |
| unstream | unstream-demo-node | unstream-public-demos | https://tapes.unstream.app |

The two origins share infrastructure and an account. They test replica routing, not independence from Cloudflare or a registry outage. There are no artist uploads, payments, personal copies, client relays or listening reports. This does not change player embed permissions. The registry returns approved download locations, not streaming licenses or proof of authorship.

## Query

Use GET or HEAD. Exact filters `node`, `archive`, `edition`, `author` and `recording` can be combined. Edition and archive are distinct lowercase SHA-256 digests. For example, request `?node=unstream` or `?author=Robin%20Vale`. A credit is an edition-local declaration. The two versions of Harbour Lights have different artwork and edition digests. An edition filter includes ordered tracks. For the pinned Unstream demo only, the score groups each movement into 40 segments. The catalog preserves all 720 original occurrences in 18 movements. No per-track attribution is inferred from free text.

## Initial admission

Use an isolated operator directory outside source control and the approved [node template](https://github.com/dottape/node-cloudflare) with its restricted demo modes. Check the three immutable archive pins in both projects. Confirm the new R2 buckets have no public R2 domain or custom bucket domain. The custom hostnames point to Workers, not to buckets.

1. Apply `scripts/federation/catalog.sql` once to the dedicated database. Confirm all tables are empty.
2. Run `mise exec -- node scripts/federation/admit.mjs issue "$DIR"`. Within 15 minutes, place each service's own challenge file (`dottape.txt` or `unstream.txt`) at `verification/domain.txt` in its assigned bucket. Use a single-part PUT with no trailing newline.
3. Run `mise exec -- node scripts/federation/admit.mjs verify "$DIR" "$UNSTREAM_DEMO"` using the public On the way home archive. The command checks each exact HTTPS origin, the node profile, availability and all three local hashes before preparing any releases. Remove both challenge objects. Keep the local admission database private.
4. For each of the three reviewed digests put the prepared ZIP into `public/<digest>.tape` on each node. Only after verifying the file, put the matching marker into `published/<digest>.json`. A marker for another file cannot extend the deployed allowlist.
5. Run `mise exec -- node scripts/federation/admit.mjs seed "$DIR"`. Inspect `seed.sql` in that directory. Import it only into the verified empty registry. Expect two services, three editions, six locations, five edition credits and 724 occurrences. Do not commit generated SQL. Use the [release configuration](../../docs/community.md) with both distinct database bindings.
6. Run `mise exec -- node scripts/federation/smoke.mjs` after release. Verify fresh health and probe times on the published catalog. Download each advertised URL without credentials or redirects, check the exact length and SHA-256, then check a 206 range response. A scheduled check must update both node observations. Never force an outage on the live service for a test.

## Operation

Every five minutes the existing cron checks `/healthz`, `/readyz`, `/metrics` and each approved archive's tail range. The full digest is checked hourly and after a failed range or digest. Monitoring requests use only fixed deployment pins. It cannot grant permissions or discover new objects. Suppress stale observations at 15 minutes, stale full-file proofs at two hours, and expired authorizations immediately. Check storage operation and Worker usage as traffic changes.

Origin checks and explicit demo permissions last up to 30 days. Before expiry reconfirm clearance and repeat the challenge and verification steps in a fresh directory. Recheck all six files with the `seed` command, then inspect and apply only `renew.sql` before expiry. The renewal statements update existing approved rows only. Never replay the initial import to restore missing grants. Review the current `verified_until` and `grant_until` in UTC. If an operator or domain changes, suspend discovery pending a new review.

To withdraw a demo, remove its release markers from both buckets and delete only the matching registry grants. Confirm both endpoints return 404 and the catalog no longer advertises it. Removing a registry listing alone does not disable direct downloads. For a service incident, revoke its grants, expire the service and check the other location. Roll back a faulty Worker version separately, preserving the database and unrelated mail and login bindings.
