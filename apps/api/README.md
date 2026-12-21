# DotTape API

Hono handles the API on both the original site and `https://api.dottape.dev`. Keep the existing `/api/` prefix. For example, the public catalog lives at `https://api.dottape.dev/api/registry/v1/catalog`. Public paths cover registry reads, analytics, finance and anonymous community thread reads. Account operations remain on their initiating hosts. The site still accepts the original URLs for installed clients and same-origin submissions.

## OpenAPI contracts

Read [the public OpenAPI 3.1 document](https://api.dottape.dev/openapi.json) for the catalog, finance, analytics and anonymous discussions. The [Analytics document](https://stats.dottape.dev/api/analytics/v1/openapi.json) retains its own server and report subset. The document versions describe the HTTP interfaces independently of the cassette format.

Register each public operation with a Zod contract and a stable operation ID. Keep host-only operations hidden. Body handlers check the original request, enforce byte limits and then apply their Zod schema. The same handlers support direct calls from other Workers. Exercise response schemas with representative payloads in the contract tests. The public gateway accepts only GET and HEAD for the document.

## Deployment boundaries

- The backend runs in the existing **dottape-docs** deployment. Its private release configuration owns D1, identity secrets, rate limits, email, the analytics dataset and scheduled checks. Reuse that configuration with the existing site entry point. Never replace it with an asset-only deployment.
- **dottape-api** owns the public API domain and the same-origin `dottape.dev/api/site/*` route. Deploy it with `apps/api/wrangler.jsonc`. Its private BACKEND binding streams the original request to the Hono router without redirects, user-controlled upstreams or a second set of credentials. Unknown domains, HTML pages and account routes fail closed. Keep this boundary separate so static assets can never shadow API routes.
- Keep the exact `/openapi.json` path and both provider callback paths in the issuer’s `assets.run_worker_first` list. Verify an invalid Apple form POST and an invalid Google GET each return HTTP 400 with no redirect through the deployed binding. Publish and check the backend before enabling the public domain. Compare the catalog, preflight responses, metrics, and invalid paths on both hosts. Switch downstream clients only after the new endpoint works. Roll back clients first and keep both domains available while installed versions still use them.

### Browser requests

Deploy the API Worker before switching site assets. Verify that only the `dottape.dev/api/site/*` path is routed on the existing site hostname. The Worker accepts only fixed POST operations for code, verify, logout, GitHub, username, profile, node intake and consent-bound Meta events. GET is limited to username and node intake. It forwards the request through the private binding, preserving the original Origin, cookie scope and method. The public API hostname must reject these paths. Never use a wildcard credentialed CORS policy or a shared parent-domain cookie. On rollback restore the site assets first.

Optional anonymous web events use credentialless CORS on `api.dottape.dev`. Match the declared product to the exact production origin and keep the native ingestion contract separate.

Run `mise exec -- node --test scripts/api-*.test.mjs` for the HTTP contracts, followed by `mise run verify`. From apps/docs, check the public entry point with `mise exec -- pnpm exec wrangler deploy --dry-run --config ../api/wrangler.jsonc`.

## Identity

The private identity methods and Better Auth handlers live in `apps/api`. The two browser domains use `apps/auth` for their forms, assets and allowlisted gateway. The gateway calls the private issuer through its existing service binding. The production entry point re-exports the backend to keep the deployed Worker identity and session keys stable. Keep the existing database schema and migration history in `apps/docs/community`.

New authorization and account flows go directly to auth.dottape.dev/sign-in. Opening dottape.dev/sign-in explicitly can adopt an existing site session. Only the initiating host receives its cookie. OAuth authorization, token exchange and revocation keep their registered URLs on auth.dottape.dev. The public API accepts only Apple form POSTs and Google GETs on their exact callback routes. It discards cookies and authorization headers before relaying the response. The issuer consumes a short-lived return marker and verifies the state cookie on the initiating host. Never expose introspection, unrestricted callback forwarding or administrative methods on the public API domain.

## Apple and Google

The browser UI uses local assets from Apple and Google. Neither provider receives a request until the user chooses it. The account list keeps both icons visible after linking. Its Apple mark is the logo-only SVG rendered by Sign in with Apple JS using `AppleID.auth.renderButton()` on white. Publish the assets on dottape-auth before enabling the buttons on the issuer.

The DotTape primary App ID is `dev.dottape.app`. Its web Services ID is `dev.dottape.web`. Register the exact return URL `https://api.dottape.dev/auth/callback/apple`. Register the outbound login sender for Apple private relay and test delivery separately. Use the existing Google client with `https://api.dottape.dev/auth/callback/google`.

Add both callbacks in the provider consoles and deploy the public API ingress before updating the issuer. Keep the original `https://dottape.dev/api/community/auth/callback/{provider}` registrations for direct legacy clients and requests already in progress. Setting `APPLE_API_CALLBACK` or `GOOGLE_API_CALLBACK` to `false` on the issuer rolls back only that provider for new requests. The stored return marker selects the original redirect URI during token exchange.

Set the issuer secrets `COMMUNITY_APPLE_LOGIN=true`, `APPLE_CLIENT_ID=dev.dottape.web`, `APPLE_TEAM_ID`, `APPLE_KEY_ID` and the unmodified PKCS#8 PEM in `APPLE_PRIVATE_KEY`. Never store the key in the repository or browser Worker. Each exchange uses a new five-minute ES256 client credential. A pre-signed `APPLE_CLIENT_SECRET` takes precedence for legacy deployments and requires manual renewal. Google keeps its existing independent switch and credentials.

Login never creates an account. Signup is explicit. Linking requires a verified session less than ten minutes old. The provider subject binds the account, even when the relay email differs. An Apple signup starts with the public alias Listener. The callback validates the exchanged token against Apple's signing keys and the nonce derived from the browser-bound OAuth state.

## Handler ownership

Keep the Hono route table and its request handlers together in this workspace. The site imports the same catalog, billing, referral and scheduled collection modules for server rendering and scheduled work. Studio reuses the event collector while keeping its own same-origin check. Shared display helpers, the pinned demo list, SQL history and the isolated admission verifier keep their existing paths. Moving a handler must preserve its method, validation, conditional responses and binding requirements on both supported hosts.

## Registered applications

The public API sends only the three documented GET resources under /v1 to the AppResources binding. The gateway forwards the bearer credential and connecting IP and strips cookies. The service validates each server key against its registered hash for /v1/app and /v1/catalog. For /v1/me exactly one environment must validate the access token for this audience. The profile contains a pairwise subject and an alias only when granted. Clients use the same resource URL in both environments. Only /v1/me allows browser preflight. OAuth endpoints and discovery live on auth.dottape.dev. The developer portal hosts guides, app management and the consent screen.
