# DotTape discoverability

The localized `/ph/` pages link to the public DotTape product page on Product Hunt.
Keep the link in HTML and Markdown. Render the badge locally without a vote count,
third-party scripts or remote images. Never use an editor or maker invitation URL.

The Community footer links to the same discussion outside `/ph/`. During the
16 December 2026 launch day (Pacific time), the home page shows a small badge
below the main actions and Playground offers feedback after playback starts.
Each replaces the footer link while visible. Studio offers feedback after a
successful export. The temporary invitations expire at 08:00 UTC on 17 December.
Keep playback and exports uninterrupted and do not request votes or load trackers.

Engineering notes for [DotTape](../../README.md). These files stay outside the published site and its public Markdown collection. Do not include private configuration or identifying event details here.

The crawler checks target the main documentation site. For the other origins, use the [Studio checks](../../apps/studio/README.md), [portal checks](../../scripts/federation/production.md#open-analytics-live-and-public-portals) and [Blueprint layout checks](blueprint.md).

## Work log · 14 December 2026

| Stage | Record |
| --- | --- |
| M0 | [Initial inventory and production baseline](assessment.md) before edits at 5e24de2 |
| M1 | [Crawler decisions and operator registry](crawler-policy.md), [read-only edge investigation](cloudflare.md). One confirmed selective crawler challenge remains. |
| M2–M5 | [Site ADR](architecture.md) covers rendering, identity, stable citations, crawler choices and machine access. Implemented in four languages. |
| M6–M8 | Hosted build passed. Production browser checks passed. Cloudflare challenged the GitHub-hosted live probe. See the runbook below. |
| M9–M10 | Real provider tests, edge events, search-console access and monitoring limits recorded in [verification](verification.md). |
| M11–M12 | Governance and regression checks updated. [Acceptance matrix and owner checklist](verification.md#acceptance-matrix) distinguish the candidate from live production. |

## Run the checks

Use the repository root, pinned Node and pnpm, and a frozen install. No new runtime package or Cloudflare credentials are needed for local verification.

```sh
mise run install
mise run verify
mise exec -- pnpm --dir apps/docs exec wrangler dev --local --ip 127.0.0.1 --port 8793 --inspector-port 0
```

With the local worker running, in another shell run the following.

```sh
mise exec -- node scripts/discoverability/index.ts --mode local --output output/discoverability/local
mise exec -- node scripts/discoverability-browser.mjs
```

The optional browser check uses an existing Playwright installation with Chromium, Firefox and WebKit. When installed outside the workspace set `PLAYWRIGHT_MODULE` to its absolute index.mjs. Browser checks block third-party traffic, inspect HTML without JavaScript and collect separate Chromium lab measurements. They cannot validate third-party embeds or certify WCAG conformance.

Preview is optional. Build an isolated artifact with `DOTTAPE_PREVIEW=1` in a separate output directory. It must include noindex for HTML and static resources. Never deploy that output to the apex. A private environment needs authentication. The checker sends no credentials.

```sh
mise exec -- node scripts/discoverability/index.ts --mode preview --base-url https://preview.example.org --output output/discoverability/preview
mise exec -- node scripts/discoverability/index.ts --mode production --output output/discoverability/production
```

Replace the example preview origin with an authorized HTTPS deployment. Local mode accepts a loopback origin via --base-url. Production is pinned to https://dottape.dev. The production command is also the immediate post-release check. Do not wait for the weekly schedule to verify a release.

## What runs

- `pnpm verify` runs offline Node tests, the toolkit typecheck, Astro diagnostics, the Nx build, `scripts/check-site.mjs`, Studio diagnostics and builds for Studio and the three portals. Build gates compare the routing inventory, all translations, sitemap, public Markdown, canonical version, article IDs, term anchors, link targets, social assets and indexing policy. The project has no standalone ESLint command.
- `scripts/discoverability/` separates configuration, transport, DNS and TLS, policy parsing, HTML and link inspection, the audit and reports. The robots parser covers public ASCII paths. The sitemap parser intentionally accepts only the generated XML profile. The HTML checks inspect known static markup. These checks do not replace general standards validators or secret scanning.
- One request runs at a time with an eight-second per-attempt timeout, at most one retry for temporary network or selected gateway errors, a redirect limit and a 2 MiB response cap. Remote probes start at least 500 ms apart. They sample seven HTML pages and evaluate crawler rules for every listed path. Local probes cover all pages. Reserve --all on a remote target for a justified full audit. The client rejects cross-origin redirects, query-bearing destinations and inputs containing credentials. No IP spoofing, session reuse or challenge solving.
- The CLI and GitHub step summary provide an overview. report.json records UTC times, requested and final URLs, attempts, user agent, status, safe headers, duration, decoded bytes, SHA-256, challenge indicators and available Ray IDs. report.md summarizes findings. Browser output is in output/discoverability/browser.json. Keep these local artifacts out of version control.
- FAIL and BLOCKED exit nonzero. An invocation error exits 2. Treat transport failures as an investigation trigger and check another vantage point before diagnosing a site outage. WARNING, PARTIAL, NOT RUN and NOT APPLICABLE qualify the evidence. A simulated name cannot establish a verified visit, indexing, retrieval or citation.

## Regression policy

[GitHub Actions](../../.github/workflows/discoverability.yml) runs a clean build and local Wrangler probes on pull requests and pushes to main. It has read-only repository permission and no deployment step. A separate mode checks the live domain Tuesdays at 06:27 UTC, on workflow dispatch and on successful production deployment events. A manual Wrangler deploy does not itself create a GitHub deployment event. Trigger the production check manually after one. Consult Actions → Discoverability → run summary and the seven-day report artifact. A job that fails before the toolkit starts has only its step logs.

Block publication on failed tests, non-indexable production content, blanket crawler denial, failing homepage, missing main text, critical canonical or redirect errors, broken internal links, invalid sitemap, unexpected private material or inconsistent generated resources. Once a representation or structured field is part of the build, keep its local contract under test. Inspect live warnings for partial coverage, simulation differences, metadata improvements and optional experimental features. Field performance, editorial opportunities, index inclusion and model citations are separate observations. Do not relax gates to improve a report.
