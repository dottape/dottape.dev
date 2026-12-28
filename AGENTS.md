# DotTape — agent instructions
Read README.md, docs/decisions.md and the local PROJECT_CONTEXT.md when present before working. Treat proposals as provisional. Keep the specification independent of Unstream, any backend, blockchain or payment provider. Work documentation-first, with normative requirements, examples, validation and conformance fixtures. Record architecture decisions and unresolved questions. Do not publish repositories, deploy services, change DNS, spend money or choose irreversible licenses without approval. Use English for project documentation and update the Italian, French and Spanish translations of public pages.

The current working draft lives in spec/v0.2/index.md. Distinguish the core approved for prototypes from proposals awaiting community review. Preserve spec/v0.1/index.md as the superseded draft for compatibility. The website and its Markdown endpoints derive from public sources listed in apps/docs/content.mjs. Never edit generated pages or include private notes in the site. Run mise run verify before submitting changes.

Priority update (2026-12-14): DotTape first. AstroJS documentation website, deployable to Cloudflare, is an explicit requirement. Starlight and static assets are recommended for documentation pages. Keep normative content independent of the web framework. Validate the build locally. Do not deploy or begin implementing Unstream.

## Cloudflare Worker releases

Before any approved deployment, identify the exact Worker, environment and owning configuration. Never replace a Worker that runs server code, uses runtime bindings or handles scheduled events with a static build. This applies to new Workers and content-only changes too. Run Wrangler's dry run and deploy with the same explicit configuration. Compare the entry point, routes, bindings, variables, secret names and triggers with the last known working release. Resolve unexpected differences before deploying. If the production configuration is missing, recover it instead of falling back to a bare `wrangler deploy` or uploading only `dist/`.

| Worker | Required configuration and behavior |
| --- | --- |
| `dottape-docs` | Use the generated production configuration below. The public site also serves APIs and runs scheduled jobs. |
| `dottape-portals` | Use `apps/docs/portals/wrangler.jsonc`. Keep `worker.mjs`, `ASSETS`, `run_worker_first` and all three domains. Statistics, Registry and Network render live data and proxy API requests even though they have no direct database binding. |
| `dottape-admission-verifier` | Use `apps/docs/registry/wrangler.verifier.jsonc`. Keep node verification private through `NODE_VERIFIER`, with `global_fetch_strictly_public` and no public route. |
| `dottape-studio` | The public `apps/studio/wrangler.jsonc` is a local editor preview only. Production is owned by the private Studio backend repository. Use its paired editor build and private release configuration. Never deploy the public preview over the production Worker. |

Separately managed Workers require their own release procedure and approval. Preserve identity, D1, KV and R2 for [Openheard](docs/community.md#embedded-board), the private login mail service for code delivery, and each [demo node's](scripts/federation/production.md) own R2 bucket, verification and delivery reporting. Never deploy those services from a site build.

### dottape-docs production

Never deploy `apps/docs/wrangler.jsonc` directly to `dottape.dev`, even for a footer change. Use it for local checks and as input to the release generator. The homepage can stay online while Statistics, Registry and Network return 503 and data collection stops.

1. Follow the [community release instructions](docs/community.md#rfc-0006-pilot). After building, run `mise exec -- node scripts/community-release.mjs` from the repository root with the production database IDs and login mail service configured. Keep the generated configuration private.
2. From `apps/docs`, use `--keep-vars --config .env.community.wrangler.json` for both the dry run and deployment. Check production variables (including `MAIL_FROM` and `GITHUB_DISCUSSION_ID_0006`), rate limits, `DB`, `REGISTRY`, `LOGIN_MAIL`, `COMMUNITY_STATS`, `NODE_VERIFIER` and the five-minute cron. Restore any missing variables explicitly from the last working release. `--keep-vars` cannot recover deleted values.
3. Verify the active bindings and schedule, the [overview](https://stats.dottape.dev/?section=overview), [catalog API](https://dottape.dev/api/registry/v1/catalog), [Registry](https://registry.dottape.dev/) and [Network](https://network.dottape.dev/). Confirm that node timestamps advance after the next scheduled check.

## Discoverability

For changes to public content, routing or infrastructure, follow [the site decision and verification guide](docs/discoverability/README.md). Preserve accessible semantic HTML without scripting, performance, localized metadata, canonical paths, indexability, sitemap coverage, structured identities, public Markdown parity and the documented crawler and training policy. Keep operations, private drafts and agent instructions out of public exports. DotTape must build, validate and remain readable independently of any external player.

Run `mise run verify` and the relevant local Worker and browser checks before reporting completion. For authorized releases verify the deployed domain separately. Report untested coverage, and distinguish simulated names from verified traffic, indexing, retrieval and citations.
