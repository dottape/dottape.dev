# Registering a public replica node

The [Registry](https://registry.dottape.dev/) and [Network](https://network.dottape.dev/) link to [Register a node](https://dottape.dev/nodes/). Authentication and private applications stay on dottape.dev. The [managed pilot](production.md) renews its two pinned origins separately. A new operator must use a different origin.

## Operator checklist

1. Deploy the default [node template](https://github.com/dottape/node-cloudflare) on a dedicated public HTTPS hostname with a private R2 bucket. Declare your operator name, pricing model and terms revision. Restricted catalog modes serve only approved archives and cannot serve this test.
2. Use the template’s [offline helper](https://github.com/dottape/node-cloudflare#apply-to-the-dottape-registry) after obtaining your proof in step 3, or prepare the files manually. Download the [silent fixture](https://dottape.dev/node-check.tape). Verify its length of 427 bytes and SHA-256 digest `a85830d668be3f176107a77978b31df30c695c9df88f0cb465e5b6fb97c4e375`. Upload it as a single part to `public/<sha256>.tape`, then write the following marker to `published/<sha256>.json` using the same digest in both paths.

```json
{"sha256":"a85830d668be3f176107a77978b31df30c695c9df88f0cb465e5b6fb97c4e375","bytes":427,"etag":"4cf9c2891af3ca72191596daa0666efd"}
```

3. Sign in with a verified DotTape account. Submit the exact origin and operator name and consent to the checks. The account email is the private contact. One active application is allowed per origin.
4. Within 15 minutes write the one-time token to `verification/domain.txt` as exactly 64 lowercase hexadecimal characters without a newline. Check that `/.well-known/dottape-verification.txt` returns the exact bytes. Keep tokens out of logs, command arguments, screenshots and commits.
5. Start verification in the console. After the attempt remove the proof. A failed check needs a fresh proof and may be retried while pending. Reissue invalidates the previous proof. After success remove the marker and then the silent fixture. The file is for this check only.
6. A separate reviewer has seven days to assess the operator, origin, capabilities, shared infrastructure and terms. Approval registers a private service for 30 days. This trial requires fresh registration after expiry. Operators can withdraw and reviewers can reject or revoke. Changes to operator, origin or terms require fresh review.

## Authorization boundary

There is no automatic public listing, replica, upload, streaming, embedding, private delivery or analytics grant. A publisher must separately authorize the node, edition, exact archive, indexing, hosting, download, terms revision and expiry. Require separate analytics permission and verify full and partial delivery before listing. Confirm independent recovery before claiming redundancy. The current public monitor stays limited to the two managed origins.

## Verification and lifecycle

The isolated [verifier](../../apps/docs/registry/verifier.mjs) receives only the canonical HTTPS origin and proof digest. It uses [public routing](https://developers.cloudflare.com/workers/configuration/compatibility-flags/#global-fetch-strictly-public), fixed paths, deadlines and bounded response sizes without redirects or credentials. The proof must pass before any further check. The verifier then reads the public profile and pricing, health, readiness and metrics. The full digest and final 32 bytes must match the pinned fixture. Probe requests are marked to exclude them from download reports.

The registry limits new applications to five per account and ten per origin in a rolling day. A pending application allows six proof issues at least a minute apart. Four checks can be in flight. Pausing intake with `NODE_INTAKE=paused` stops new applications, challenges, verification and approvals while keeping reads, withdrawal, rejection, revocation and cleanup available. The five-minute schedule closes expired applications and removes closed records after 30 days. Withdrawal or revocation invalidates the corresponding service. Operators remain responsible for direct removal of any hosted files.

Run `mise run verify` and `node scripts/admission-browser.mjs` with Playwright available. Local browser tests use simulated email and verifier responses. Use `--live` for anonymous checks without submitting applications.
