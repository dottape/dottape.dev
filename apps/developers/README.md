# DotTape Developers

Astro and Fumadocs load only the reviewed MDX guides. The static build exports each translation to HTML and Markdown. It requests OpenAPI from the same local Hono router that serves api.dottape.dev. No network access or production credentials are required for the build.

Run `mise exec -- pnpm verify:developers` from the repository root. Add guides to all four language directories and the ordered slug list in src/site.ts. Keep the .tape format independent of developer accounts. Local playback and public documentation require no login.

The playground serves the contract at /openapi.json. Live requests use a same-origin relay for the exact documented GET and HEAD paths. It drops cookies, authorization and upstream response headers, rejects unknown query parameters and never follows redirects. Writes are examples only.
