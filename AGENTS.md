# DotTape — agent instructions
Read README.md, docs/decisions.md and the local PROJECT_CONTEXT.md when present before working. Treat proposals as provisional. Keep the specification independent of Unstream, any backend, blockchain or payment provider. Work documentation-first, with normative requirements, examples, validation and conformance fixtures. Record architecture decisions and unresolved questions. Do not publish repositories, deploy services, change DNS, spend money or choose irreversible licenses without approval. Use English for project documentation and update the Italian, French and Spanish translations of public pages.

The current working draft lives in spec/v0.2/index.md. Distinguish the core approved for prototypes from proposals awaiting community review. Preserve spec/v0.1/index.md as the superseded draft for compatibility. The website and its Markdown endpoints derive from public sources listed in apps/docs/content.mjs. Never edit generated pages or include private notes in the site. Run mise run verify before submitting changes.

Priority update (2026-12-14): DotTape first. AstroJS documentation website, deployable to Cloudflare, is an explicit requirement. Starlight and static-only Workers assets are recommended implementation choices; keep normative content independent of the web framework. Validate the build locally. Do not deploy or begin implementing Unstream.

## Discoverability

For changes to public content, routing or infrastructure, follow [the site decision and verification guide](docs/discoverability/README.md). Preserve accessible semantic HTML without scripting, performance, localized metadata, canonical paths, indexability, sitemap coverage, structured identities, public Markdown parity and the documented crawler and training policy. Keep operations, private drafts and agent instructions out of public exports. DotTape must build, validate and remain readable independently of any external player.

Run `mise run verify` and the relevant local Worker and browser checks before reporting completion. For authorized releases verify the deployed domain separately. Report untested coverage, and distinguish simulated names from verified traffic, indexing, retrieval and citations.
