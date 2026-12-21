# Documentation toolchain verification

Checked on 21 December 2026. The version pins below describe the documentation workspace only. The official guides establish the integration pattern. The linked release metadata records the actual package requirements. The lockfile and local checks establish which combination was exercised.

| Component | Selected version | Evidence and reason |
| --- | --- | --- |
| Node.js | [26.15.1](https://nodejs.org/dist/v26.15.1/) | Available locally through [mise](https://mise.jdx.dev/configuration.html) and above the Astro engine floor |
| pnpm | [12.30.1](https://registry.npmjs.org/pnpm/12.30.1) | Available through mise and pinned in both mise.toml and packageManager. See the [installation guide](https://pnpm.io/installation) |
| Nx | [24.1.1](https://registry.npmjs.org/nx/24.1.1) | [Nx releases](https://nx.dev/docs/reference/releases) and [Node compatibility](https://nx.dev/docs/technologies/node/introduction). The compatibility table lagged the release page, so the local task results matter |
| Astro | [7.5.2](https://registry.npmjs.org/astro/7.5.2) | Requires Node 22.23.4 or newer. See the [Astro installation guide](https://docs.astro.build/en/install-and-setup/) |
| Starlight | [0.43.4](https://registry.npmjs.org/@astrojs/starlight/0.43.4) | Accepts Astro ^7.2.10. Uses the [manual setup](https://starlight.astro.build/manual-setup/) and supplies its own MDX integration |
| Markdown Remark | [7.4.0](https://registry.npmjs.org/@astrojs/markdown-remark/7.4.0) | Satisfies the ^7.3.0 Markdown peer range of Astro and Starlight |
| Beautiful Mermaid | [1.1.3](https://registry.npmjs.org/beautiful-mermaid/1.1.3) | Uses the [synchronous SVG renderer](https://github.com/lukilabs/beautiful-mermaid) at build time for flowcharts and sequence diagrams |
| MDX | [8.1.6](https://registry.npmjs.org/@astrojs/mdx/8.1.6) | Constrained for Starlight only. See the peer check below |
| Astro Check | [0.9.12](https://registry.npmjs.org/@astrojs/check/0.9.12) | Supports TypeScript 5 and 6 |
| TypeScript for Astro | [6.0.3](https://registry.npmjs.org/typescript/6.0.3) | Within the shared checker and Nx peer ranges |
| TypeScript CLI | [7.1.2](https://registry.npmjs.org/typescript/7.1.2) | The root `typescript-native` alias supplies `tsc` for the discoverability toolkit while Astro Check and Nx use their supported compiler API |
| Wrangler | [4.176.2](https://registry.npmjs.org/wrangler/4.176.2) | Local validation of [Workers Static Assets for Astro](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/) and [HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) |

## Workspace catalogs

Edit exact versions in the [named pnpm catalogs](../pnpm-workspace.yaml). Reference each package with `catalog:<name>` in the consuming manifest. Group dependencies by use in `api`, `identity`, `astro`, `cloudflare` and `tooling`. Keep `typescript6` for the Astro compiler API and `typescript7` for the native CLI until the supported versions converge. Node and pnpm remain pinned in the runtime and package manager settings.

Run `mise exec -- pnpm install --strict-peer-dependencies` to update the lockfile. Inspect changes to shared versions across all consumers, then run `mise run install` and `mise run verify`.

## Technical drawings

Write diagrams in fenced `mermaid` blocks in the source Markdown. The first comment gives the figure number and caption, as in `%% Fig. 04 · One work, two recordings`. The next comment describes the relationships in plain English for screen readers. Use the node ID `focus` to highlight the starting point of a flowchart. See the [domain model](domain-model.md) and [outage sequence](rfc/0002-federation.md).

For illustrations, reference a local SVG from `docs/figures/` with Markdown alt text and a numbered image title. Keep numbers unique across the site. The build renders both kinds of drawings into `apps/docs/public/drawings/`, strips the renderer’s external font import and links each plate to its standalone SVG. Edit the sources only. The site uses the supported subset of [Mermaid syntax](https://mermaid.js.org/intro/syntax-reference.html) and ships no browser diagram runtime.

## Peer check

The first resolution selected [MDX 8.2.0](https://registry.npmjs.org/@astrojs/mdx/8.2.0), which expects Markdown Satteri ^0.5.0. Starlight supplies ^0.4.3 to that dependency. The scoped override in pnpm-workspace.yaml keeps MDX on 8.1.6, which accepts ^0.4.0 and falls within Starlight’s supported MDX range. Astro can use its own 0.5.x dependency.

When upgrading, inspect the published manifests again with `npm view <package>@<version> engines dependencies peerDependencies --json`. Revisit the override when both packages accept the same peer. Regenerate the lockfile, check `mise exec -- pnpm peers check`, then repeat the frozen installation and full verification.

## Hosting review

The static target requires no SSR adapter. Review [Cloudflare limits and billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) against the final asset set before any separately approved publication. Local routing tests cannot verify a remote account, quota or domain.
