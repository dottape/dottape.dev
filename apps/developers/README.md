# DotTape Developers

Astro and Fumadocs load only the reviewed MDX guides. The static build exports each translation to HTML and Markdown. It requests OpenAPI from the same local Hono router that serves api.dottape.dev. No network access or production credentials are required for the build.

Run `mise exec -- pnpm verify:developers` from the repository root. Add guides to all four language directories and the ordered slug list in src/site.ts. Keep the .tape format independent of developer accounts. Local playback and public documentation require no login.

The playground serves the contract at /openapi.json. Live requests use a same-origin relay for the exact documented GET and HEAD paths. It drops cookies, authorization and upstream response headers, rejects unknown query parameters and never follows redirects. Writes are examples only.

## Identity and activation

The account issuer accepts only the registered developers-web client. The private DevelopersIdentity binding exchanges its single-use PKCE code and checks the exact grant on each protected request. The portal stores an opaque session digest for one day. Better Auth organization membership links the verified owner to the existing clients through oauthClient.referenceId. The web player is a product URL in the Unstream organization. Tablet builds share the native clients. Ownership grants visibility only. These registrations keep their existing callbacks and credentials.

Third-party credentials live outside the first-party identity database. The sandbox and production each have their own Cloudflare OAuth provider, KV namespace, public clients, exact redirects and server-key hashes. Sandbox profiles use a synthetic name. Production requires a decision for a specific revision through the private backoffice Gateway binding to DevelopersAdmin. A previously rejected request needs a new revision. Decisions are recorded in D1. The developer can issue a key after approval. Revocation of the underlying account grant invalidates profile reads. KV updates can take time to propagate. D1 disables clients immediately.

## Sandbox access

The owner can add a verified .tape handle to one app. The issuer resolves that exact handle through a private, grant-bound method. D1 binds the entry to the stable account subject. A tester can authorize the app but cannot manage its keys. Check membership at authorization, consent, token exchange and profile reads. A new membership gets a fresh identifier to keep earlier codes and tokens revoked. Server keys are independent of end-user OAuth and must never ship in mobile clients. Prefer claimed HTTPS redirects and check domain ownership for native schemes during production review.

For existing installations, reapply the additive schema.sql before switching the portal version and deploy the issuer method first.

## Release order

1. Run `mise run verify`. Deploy the issuer using the documented dottape-docs production generator, binding checks and cron verification. Apply apps/docs/community/oauth-developers.sql then oauth-organizations.sql in an atomic batch on dottape-community. Verify the seven first-party client references and both owner memberships.
2. Apply schema.sql to the separate dottape-developers database. Copy wrangler.jsonc to an ignored .env.production.json with real database and KV IDs. Check the domain is unused on first release. Keep both rate limits, ASSETS, ISSUER, the two distinct KV namespaces and the server entrypoint. Run Wrangler deploy with --dry-run --keep-vars --config .env.production.json, then repeat without --dry-run.
3. Connect the private backoffice service binding using its private identity configuration. Verify the public guides, playground, login handoff, denial of anonymous mutations, authorization discovery, and the private inventory. No default, preview or public route may expose the review method.
