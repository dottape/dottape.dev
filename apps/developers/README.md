# DotTape Developers

Astro and Fumadocs load only the reviewed MDX guides. The static build exports each translation to HTML and Markdown. It requests OpenAPI from the same local Hono router that serves api.dottape.dev. No network access or production credentials are required for the build.

Run `mise exec -- pnpm verify:developers` from the repository root. Add guides to all four language directories and the ordered slug list in src/site.ts. Keep the .tape format independent of developer accounts. Local playback and public documentation require no login.

The playground serves the contract at /openapi.json. Live requests use a same-origin relay for the exact documented GET and HEAD paths. It drops cookies, authorization and upstream response headers, rejects unknown query parameters and never follows redirects. Writes are examples only.

## Identity and activation

Portal sign-in uses the registered developers-web client. The private DevelopersIdentity binding exchanges its single-use PKCE code and checks the exact grant on each protected request. The portal stores an opaque session digest for one day. Better Auth organization membership links the verified owner to the existing clients through oauthClient.referenceId. The web player is a product URL in the Unstream organization. Tablet builds share the native clients. Ownership grants visibility only. These registrations keep their existing callbacks and credentials.

Third-party credentials live outside the first-party identity database. The sandbox and production each have their own Cloudflare OAuth provider, KV namespace, public clients, exact redirects and server-key hashes. Sandbox profiles use a synthetic name. Production requires a decision for a specific revision through the private backoffice Gateway binding to DevelopersAdmin. A previously rejected request needs a new revision. Decisions are recorded in D1. The developer can issue a key after approval. Revocation of the underlying account grant invalidates profile reads. KV updates can take time to propagate. D1 disables clients immediately.

## Data and permissions

The application sends authorization, exchange and revocation requests to auth.dottape.dev. The shared issuer routes the seven fixed account clients to the original identity service. A registered app uses the AppAuthorization binding and its client ID selects the environment. The browser visits the portal for account sign-in and consent. The client must validate the exact issuer, state and callback and use S256 PKCE.

A production submission declares the data, read permissions, purpose and recipients for a single revision. Reviewers cannot widen that request. Each user may deny it, grant the requested read scopes or withhold the optional alias. The profile scope returns a stable subject per client and environment. The alias scope adds a display name. Neither grants write access or reveals an email address. Sandbox aliases are synthetic. New consent replaces the previous grant for the same account and client. Both the user and client can revoke access. Exchange and profile reads recheck the grant, approved scope ceiling, client, sandbox membership and underlying account access.

## Account organizations

An artist or creator can start an organization with one owner, add collaborators later and choose several categories for the same identity. A group can represent both an artist and a label. Categories describe the public identity and grant no permissions. Private account interests, existing credits and Studio projects remain separate. Creating a group does not reassign any of them.

An owner can save a draft with categories, a bio, an HTTPS website, a public email and a PNG or JPEG logo (128 KiB and 2048 × 2048 pixels maximum). A username is optional until publication. Saving one reserves it across both accounts and organizations for the lifetime of the organization. Publication is opt-in. The page at `https://dottape.dev/@{username}/` becomes unavailable when unpublished. Members, invitations, account emails and evidence links stay off the public page.

An owner can submit an HTTPS evidence link for a published profile. A separate operator reviews the claim in the private backoffice. Changing identity fields or ownership, or withdrawing the profile, clears the review. Verification confers no app privileges.

The **Organizations** link in the account opens `/organizations` on the account host. A verified account can create a group. Owners can change roles and delete the organization with explicit confirmation. Owners and admins can rename it, invite members, cancel invitations and remove ordinary members. A sole owner must appoint a second owner before leaving. Transfer ownership before manually deleting a sole owner's identity.

Invitations appear in the recipient's account when the verified address matches. They expire after seven days. The account sends no email. Acceptance creates a new member with the `member` role. A scheduled job removes expired invitations in bounded batches. Account groups are marked in `account_organizations`. A group name does not prove brand ownership. The existing organizations that own OAuth clients stay outside this feature.

An app may request `organizations:read` for names and app-specific IDs. People select up to 20 organizations at consent, with none preselected. Add `memberships:read` for the current user's role. With both, an owner or admin can also grant `members:read` for member IDs and roles. The roster omits names, handles and email addresses. The sandbox uses synthetic groups. A production grant binds the selection to each current membership. The issuer rechecks at exchange and on every profile read. An invalid selection requires fresh consent, even after rejoining. A demotion immediately removes roster access. Disconnection revokes the whole grant.

Each registered app needs its own approved callback and disclosure. Start with `profile organizations:read memberships:read` for a workspace picker. Never join accounts across apps by alias or organization name. The existing first-party `studio-web` registration remains profile-only. To use the shared Account Kit endpoint, register an independent client for the organization flow. An organization grant alone does not give access to anyone's projects, messages or publishing tools.

Request `profile organizations:read organization-profiles:read` to offer public profile links. This independent permission can reveal the same organization across apps. When the user grants it, a selected, published organization includes `publicProfile` with `username`, `types` and `verified`. A private profile, a withdrawn profile or a declined permission yields no such field. Use the app-specific ID for access checks. Keep the public handle for display and links.

## Sandbox access

The owner can add a verified .tape handle to one app. The issuer resolves that exact handle through a private, grant-bound method. D1 binds the entry to the stable account subject. A tester can authorize the app but cannot manage its keys. Check membership at authorization, consent, token exchange and profile reads. A new membership gets a fresh identifier to keep earlier codes and tokens revoked. Server keys are independent of end-user OAuth and must never ship in mobile clients. Prefer claimed HTTPS redirects and check domain ownership for native schemes during production review.

## Database upgrade

An approved one-time Studio import also needs [studio-creator-organizations.sql](../docs/community/studio-creator-organizations.sql) after [oauth-studio.sql](../docs/community/oauth-studio.sql) and the account organization schema. The private Studio operator command includes the two additive organization migrations in its issuer batch. Its mapping is internal and never returned through Account Kit. Studio projects, creator IDs and account permissions remain unchanged.

For an approved upgrade, apply [account-organizations.sql](../docs/community/account-organizations.sql) to the issuer database after the original ownership bootstrap. Reapply this idempotent file to add profiles on installations with the initial account tables. Do not replay the bootstrap. Apply [organization-scopes.sql](organization-scopes.sql) as one atomic batch on the existing Developers database to widen the disclosure constraint while preserving earlier decisions. Use [schema.sql](schema.sql) directly on a fresh Developers database. Install the private issuer method and the updated review screens before enabling the new consent UI. Check existing sign-ins and grants, selective consent, profile withdrawal, removal and revocation before enabling new production clients.

## Release order

1. Run `mise run verify`. On a fresh issuer database with the prerequisite clients and verified owner, apply apps/docs/community/oauth-developers.sql then oauth-organizations.sql in an atomic batch on dottape-community. Verify the seven first-party client references and both owner memberships. Apply account-organizations.sql before enabling the account pages and scheduled cleanup. Deploy the issuer using the documented dottape-docs production generator, binding checks and cron verification.
2. Apply schema.sql to the separate dottape-developers database. Copy wrangler.jsonc to an ignored .env.production.json with real database and KV IDs. Check the domain is unused on first release. Keep both rate limits, ASSETS, ISSUER, the two distinct KV namespaces and the server entrypoint. Run Wrangler deploy with --dry-run --keep-vars --config .env.production.json, then repeat without --dry-run.
3. Deploy apps/auth and apps/api using each explicit wrangler.jsonc after checking the new AppAuthorization and AppResources bindings. Run the same dry run and binding checks as above. Verify the issuer metadata and all original login clients.
4. Connect the private backoffice service binding using its private identity configuration. Verify the public guides, playground, login handoff, denial of anonymous mutations, authorization discovery, and the private inventory. No default, preview or public route may expose the review method.
