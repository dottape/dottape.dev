# ADR 0001 · Publish from canonical Markdown

**Accepted for M0 · 14 December 2026 · project owner**

## Context

A reader should be able to review the format in a plain text editor. A contributor should be able to change a rule once and see the same wording in the documentation site. Maintaining a second version inside a web framework would allow the two to diverge.

## Decision

Store each draft in its own version directory. The current draft is `spec/v0.2/index.md`. Keep `spec/v0.1/index.md` for compatibility. Keep explanatory documents in `docs/` and sample data in `examples/` and `conformance/`. The site selects its public inputs explicitly. It converts the first heading into page metadata and passes the Markdown body through unchanged. MDX can explain an example and import its actual data on the website.

Use mise for the local toolchain, pnpm for the workspace and Nx for tasks. The Astro and Starlight application lives in `apps/docs/`. Build a static site for Cloudflare Workers Static Assets. A server runtime, credentials and a network connection to a music service are unnecessary to read the built pages locally.

The site builds both HTML and Markdown. A small Cloudflare Worker selects the static representation for each page from the HTTP `Accept` header. Browsers receive HTML by default. Direct Markdown links also work on a plain static host.

## Consequences

The website can be replaced without editing the specification. Build inputs include the standalone documents and fixture files. New public pages need an explicit route, navigation entry and a build check. Generated Markdown and static assets are disposable.

This decision covers the local build and hosting configuration only. It grants no authority to deploy to dottape.dev, publish packages or change DNS.
