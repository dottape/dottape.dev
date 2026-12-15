# Applying to operate a public replica

**Internal proposal for [RFC 0002](../../docs/rfc/0002-federation.md).** No registration endpoint is live. This work has a separate release decision from Open Analytics.

## Current boundary

The [pilot](production.md) admits only [two pinned origins](../../apps/docs/registry/pins.mjs), `tapes.dottape.dev` and `tapes.unstream.app`. They share infrastructure. The public registry portal is read-only. The monitor can renew matching, unexpired managed grants for 30 days after a fresh per-origin challenge and full archive checks. It cannot admit an operator or add a release.

## Proposed operator journey

1. **Apply.** An authenticated operator submits one exact HTTPS origin at `registry.dottape.dev`, a private contact and a proposed public operator name. Return an opaque application ID and private status. Enforce one active application per origin. A duplicate request from the same operator returns the existing application.
2. **Prove control.** Issue a random, single-use challenge bound to the application, operator, origin and node purpose. Fetch the exact bytes at `/.well-known/dottape-verification.txt` within 15 minutes. Consume the proof atomically and ask the operator to remove it. Reissue invalidates earlier challenges.
3. **Check capabilities.** Validate `/.well-known/dottape-node.json` against the [pilot profile](probe.mjs), including byte ranges, public-only delivery and fixed telemetry paths. Record declared pricing and revision for review. Check `/healthz`, `/readyz` and the supported public metrics at `/metrics`. An unsupported profile stays private with an actionable reason.
4. **Test delivery.** Supply a small public demo explicitly cleared for redistribution on candidate nodes. Keep its expected SHA-256 and length in the verifier. Check `/tapes/{sha256}.tape` with a full anonymous download and a 206 tail range matching the downloaded bytes. Exclude probes from download counts. Never accept a candidate-provided URL or digest as the reference.
5. **Review.** A reviewer confirms the operator, origin, capabilities, terms and shared infrastructure risks. Record the decision, reviewer, timestamp and revision. Approval enrolls the service with no releases. Neither proof nor review grants upload, streaming, player embedding, private delivery or analytics rights.
6. **Authorize each replica.** Require publisher approval for the specific node, edition, archive digest, index, hosting, download, terms revision and expiry. Record analytics permission separately. Recheck the file and range before listing. Confirm independent recovery before claiming redundancy. A changed archive needs a new grant.

## Isolation and lifecycle

Keep pending, declined and withdrawn applications outside the catalog, search, monitoring and public metrics. Restrict access to the applicant and reviewers. Store challenge digests, bounded result codes and timestamps. Discard response bodies and redact secrets and contact data from logs. Set a retention deadline for inactive applications before accepting submissions.

Use an isolated verifier with rate limits per operator and origin, bounded concurrency, byte limits and deadlines. Allow only public HTTPS hosts on port 443 and fixed paths. Reject credentials, IP literals, redirects and private or reserved destinations. Enforce address policy at connection time, including DNS changes. Send no cookies or operator credentials. Keep probes manual against reviewed pins until these controls are verified.

Failed checks allow a bounded retry. Rejection or withdrawal closes the application. An operator or origin change requires fresh review. For enrolled nodes, suppress stale or failed replicas, retain the original deadline on renewal failure and require new admission after expiry. Revocation stops renewal and listing immediately. Verify direct removal with the operator separately.

## Delivery gates and fixtures

| Stage | Evidence before proceeding |
| --- | --- |
| Local only | Simulate duplicate applications, concurrent proof consumption, expiry, replay, redirects, address changes and oversized responses. Assert zero public records. |
| Private trial | Invite one operator. Test malformed metadata, unavailable health, bad digest and wrong range. Review reasons must be visible only to authorized accounts. |
| Reviewed release | Approve a service without grants and verify no listing. Grant one demo, verify only that archive, then revoke and check listing, direct delivery and renewal independently. Roll back by disabling intake and disabling only the trial grants. |
