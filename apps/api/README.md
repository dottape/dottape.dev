# DotTape API

Hono handles the API on both the original site and `https://api.dottape.dev`. Keep the existing `/api/` prefix. For example, the public catalog lives at `https://api.dottape.dev/api/registry/v1/catalog`. Public paths cover registry reads, analytics, finance and anonymous community thread reads. Account operations remain on their initiating hosts. The site still accepts the original URLs for installed clients and same-origin submissions.

## Deployment boundaries

- The backend runs in the existing **dottape-docs** deployment. Its private release configuration owns D1, identity secrets, rate limits, email, the analytics dataset and scheduled checks. Reuse that configuration with the existing site entry point. Never replace it with an asset-only deployment.
- **dottape-api** owns only the new public domain. Deploy it with `apps/api/wrangler.jsonc`. Its private BACKEND binding streams the original request to the Hono router without redirects, user-controlled upstreams or a second set of credentials. Unknown domains, HTML pages and account routes fail closed. Keep this boundary separate so static assets can never shadow API routes.
- Publish and check the backend before enabling the public domain. Compare the catalog, preflight responses, metrics, and invalid paths on both hosts. Switch downstream clients only after the new endpoint works. Roll back clients first and keep both domains available while installed versions still use them.

Run `mise exec -- node --test scripts/api-*.test.mjs` for the HTTP contracts, followed by `mise run verify`. From apps/docs, check the public entry point with `mise exec -- pnpm exec wrangler deploy --dry-run --config ../api/wrangler.jsonc`.

## Identity

The private identity methods and Better Auth handlers live in `apps/api`. The two browser domains use `apps/auth` for their forms, assets and allowlisted gateway. The gateway calls the private issuer through its existing service binding. The production entry point re-exports the backend to keep the deployed Worker identity and session keys stable. Keep the existing database schema and migration history in `apps/docs/community`.

Only the initiating host receives its cookie. OAuth authorization, token exchange and revocation keep their registered URLs on auth.dottape.dev. The existing Apple and Google return URLs use the compatible /api/community/auth/callback/ path on dottape.dev. The issuer consumes a short-lived return marker and verifies the state cookie on the initiating host. Never expose introspection, unrestricted callback forwarding or administrative methods on the public API domain.
