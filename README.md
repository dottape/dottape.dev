# <img src="apps/docs/public/brands/dottape.png" alt="" width="44" height="44" align="absmiddle"> DotTape

**One story. Two sides.** DotTape is an independent project defining `.tape`, a portable music format inspired by the audio cassette. An artist can compose a concept album around the turn from Side A to Side B. A curator can tell a story through the choices and omissions of a mixtape. Both have two finite sides.

[Website](https://dottape.dev/) · [Manifesto](https://dottape.dev/manifesto/) · [Draft v0.1](spec/v0.1/index.md) · [Try the illustrated tape](https://dottape.dev/playground/?example=illustrated) · [Contributors](https://dottape.dev/contributors/)

**Public review.** Code and documentation licenses are pending. See [governance](docs/governance.md) and [how to contribute](CONTRIBUTING.md).

**M1–M2 · Experimental v0.1 · 14 December 2026.** The [specification](spec/v0.1/index.md) defines a self-contained profile and an experimental illustrated profile. The [browser implementation](apps/docs/src/tape/) reads ZIP32 STORE packages, validates the manifest and PCM WAV assets, checks optional Ed25519 signatures and provides an optional audio preview. Independent interoperability testing is still needed.

[Open the illustrated example locally](http://localhost:4321/playground/?example=illustrated) to unfold the J-card, inspect both printed cassette faces and read the booklet. The [illustrated archive](examples/harbour-lights-illustrated/harbour-lights-illustrated.tape) carries its own images and text. The second illustrated edition declares both sides as `full` in `design.faceTypes`. It reuses the original art and audio with three fresh disposable test keys and a distinct edition ID. The base file remains unchanged.

The public site is available in English, Italian, French and Spanish. The language selector follows the [translation and routing conventions](translations/README.md). Light, dark and automatic themes share one preference across the site.

## Listen to a tape

[DotTape Studio](https://studio.dottape.dev/) creates unsigned v0.1 files locally and offers an experimental [v0.2 Opus](spec/v0.2/index.md) export on supported browsers. Add audio to both sides, preview and reorder the tracks, then save the file. [Studio development and release notes](apps/studio/README.md).

[Unstream](https://unstream.app/?tape=demo) is the first official app for listening to `.tape` files. Play *On the way home* and turn the tape after twenty seconds to hear the reply. The [listening guide](docs/listen.md) explains how to open a local file and how the embedded player works. Anyone can build another compatible player, editor or validator from the [independent draft](spec/v0.1/index.md).

The website uses the hosted [Unstream Embed v1](https://unstream.app/developers/embed/) in a separate frame. The wordmark is a raster capture of the public Unstream masthead. The player implementation stays on unstream.app. The Playground can still validate a file, inspect it and preview its audio locally if the frame is blocked. Sending a validated tape to the player takes a separate click, followed by confirmation inside the frame. The Playground and player exchange no local paths or listening history.

## Read the draft

- Start with the [portable v0.2 experiment](spec/v0.2/index.md), its [manifest schema](spec/v0.2/manifest.schema.json) and the [Tidal Hours lab](examples/tidal-hours/README.md) to compare a full C90 in FLAC and Ogg Opus. The current Playground still targets v0.1.
- [Choose a review question](https://dottape.dev/community/) and prepare a reply locally, with or without GitHub.
- [Review RFCs 0007–0012](https://github.com/dottape/dottape.dev/issues/1) or inspect the [per-RFC discussion and voting prototype](docs/community.md).
- Follow the [DotTape Network roadmap](docs/roadmap.md) from [peer delivery](docs/rfc/0013-peer-network.md) and [three storage slots](docs/rfc/0014-three-tape-storage.md) through [DotTracks](docs/rfc/0015-dottracks.md), [verification](docs/rfc/0016-peer-verification.md), [privacy](docs/rfc/0017-peer-privacy.md) and [governance](docs/rfc/0018-network-governance.md). The [pilot cases](conformance/federation/peer-pilot.json) use simulated transfers. No points are issued.

- Start with the [manifesto](docs/manifesto.md) and [design principles](docs/principles.md).
- Inspect the [public demo catalog](https://dottape.dev/api/registry/v1/catalog), try the [local operator registry](scripts/federation/README.md) and review [Open Analytics](docs/open-analytics.md). The trial verifies public replicas and uses synthetic listening totals. Reporting is disabled.
- Review [Open Finance](docs/open-finance.md) for projected sponsorship and the [historical expense ledger](apps/docs/public/open-finance.csv). Each language renders the same CSV into HTML and Markdown. Keep private receipts outside the repository. Leave undocumented amounts pending. See the [optional reporting service](docs/finance-sync.md) for automated Base fees and Cloudflare charges. The historical ledger and live figures can overlap. Never add them together.
- Read how [artists](https://dottape.dev/artists/) might fund a recording, how [curators](https://dottape.dev/curators/) can make a mixtape for one person and what [listeners](https://dottape.dev/listeners/) can discover by hearing a whole album.
- Follow one recording through the [domain model](docs/domain-model.md) and [glossary](docs/glossary.md).
- Compare [the timing example](examples/minimal.json) with [two timing cases](conformance/v0.1/README.md).
- Check the [decision register](docs/decisions.md), [governance proposal](docs/governance.md), [open questions](docs/open-questions.md) and [roadmap](docs/roadmap.md).
- Review the [documentation decision](docs/adr/0001-documentation.md), [packaging decision](docs/adr/0002-packaging.md) and [timing RFC](docs/rfc/0001-timing.md).
- Review [RFC 0005](docs/rfc/0005-portable-audio.md) for lossless and portable audio across Android, Apple devices, desktop and the WebAssembly player.
- Discuss [RFC 0006](docs/rfc/0006-track-rights.md) on track credits, publication permissions and the transfer of a certified copy. See the [review cases](conformance/rights/review.json) and [local discussion setup](docs/community.md).
- Explore the [federation RFC](docs/rfc/0002-federation.md) and [node loss fixture](conformance/federation/single-node-loss.json). DotTape keeps the registry. Federated editions must remain retrievable after one node fails. The persistent demo registry at `GET /api/registry/v1/catalog` on `dottape.dev` covers three v0.1 files. Both nodes depend on Cloudflare, so this pilot cannot establish independent federation.
- Review the [authorship, ownership and playback RFC](docs/rfc/0003-ownership.md) and [copy 17 fixture](conformance/ownership/copy-17.json). NFT-backed ownership applies to certified copies. The example separates artist attestations, current holder evidence and permission to play.
- Inspect the [experimental package and proposed NFT profile](docs/rfc/0004-package-and-certificate.md), [network comparison](docs/adr/0003-certificate-network.md) and [Harbour Lights example](examples/harbour-lights/). The experimental ZIP contains two synthetic WAV tones and author test signatures. Its metadata and simulated contract state are separate. No token exists.

## Cassette formats

C30, C60 and C90 provide 15, 30 and 45 minutes on each side. The creator chooses the sequence and the turn. On a C60, flipping at A 10:00 lands at B 20:00. Only fast rewind and fast forward move the head without listening. Reverse audio plays the same side backwards. Auto-reverse turns the tape once at the end of normal forward playback.

## Run locally

Install [mise](https://mise.jdx.dev/getting-started.html). Review the project’s [mise.toml](mise.toml) before trusting it. From the repository root, run the following commands.

```sh
mise trust ./mise.toml
mise install
mise run install
mise run verify
mise run dev
```

`mise install` prepares Node and pnpm. `mise run install` installs the locked workspace with strict peer checks. The dev server normally opens at [localhost:4321](http://localhost:4321/). Use [the versioned page](http://localhost:4321/spec/v0.1/) to inspect the draft. Stop a foreground server with Ctrl+C. If Astro reports a background process, run `mise exec -- pnpm --dir apps/docs exec astro dev stop`.

Open the [local Playground](http://localhost:4321/playground/). Expand **Audio preview**. Play the one-second tone at the start of Side A of *Harbour Lights*. Pause and flip to Side B, then rewind to zero to hear its answer. The preview remembers position and direction by edition digest in browser storage. Clearing site data removes these positions. With storage blocked, progress survives only in memory on this page. Inspect the credits, policy and signature results. Drop a local `.tape` file to repeat the checks without uploading it. A damaged archive should produce an error and disable playback. Use a secure browser context such as localhost with Web Crypto support for Ed25519.

| Command | Purpose |
| --- | --- |
| `mise exec -- pnpm test` | Check Markdown, archive parsing, manifest validation, timing, playback, signatures, node loss and simulated ownership |
| `mise exec -- pnpm check` | Run Astro diagnostics, including TypeScript checks |
| `mise exec -- pnpm build` | Run the Nx static build into `apps/docs/dist/` |
| `mise exec -- pnpm preview` | Serve the last build with Astro |
| `mise run verify` | Run tests, diagnostics, build and local link and output checks in sequence |

See the [toolchain notes](docs/toolchain.md) for verified versions, sources and the MDX compatibility pin. The archive inspection test uses Info-ZIP `unzip` when available. It reports a skip if the executable is missing. Key and metadata tests run directly in Node.

### Check the listening experience

The production player accepts DotTape only at `https://dottape.dev`. For paired development, run the Unstream development server on `http://127.0.0.1:4321` and DotTape with `mise exec -- pnpm --dir apps/docs exec astro dev --host 127.0.0.1 --port 4322`. Open the exact IPv4 address on port 4322. The illustrated example uses a dedicated development URL to keep filesystem paths out of the frame. Other preview origins can use the fallback links.

To test a release build, run local Wrangler as described below, then run `mise exec -- node scripts/unstream-browser.mjs` with `PLAYWRIGHT_MODULE` pointing to an external Playwright installation’s `index.mjs` and its Chromium, Firefox and WebKit binaries installed. The test serves local assets to each browser under the authorized DotTape origin and loads the real Unstream iframe. Use `--live` after deployment to check the published assets instead. Screenshots go to `output/playwright/`. Set `PORTABLE_FIXTURES` to a directory of synthetic `tidal-hours-opus.tape` and `tidal-hours-flac.tape` lab builds to check v0.2 consent, cancellation and playback as well. Use `LOCAL_DOCS` to override the local Wrangler origin.

## Edit once

The pnpm workspace has one Nx application, `docs`. The specification, examples and conformance cases remain ordinary files with no package or framework dependency. Future schemas and SDKs need their own review before adding projects.

1. Edit normative prose in `spec/v0.1/index.md`. Start each public Markdown document with one H1 and a blank line. Keep site-specific presentation in `apps/docs/`.
2. For a new public document, add its path to [the public page map](apps/docs/content.mjs) and its navigation entry to [the Astro configuration](apps/docs/astro.config.mjs). Restart the dev server after changing the map. The site derives the title from the H1. Never edit `src/content/docs/generated/`.
3. Update example data and expectations with the rule. The [MDX walkthrough](apps/docs/src/content/docs/examples.mdx) imports the original JSON and sample archive directly. Changes to the signed edition require fresh disposable keys, signatures and commitments. Keep private keys out of fixtures.
4. Run `mise run verify`. The examples use synthetic data. They cannot certify a live federation, authenticate an artist, verify a real token or enforce playback restrictions.

## Machine-readable documentation

Start with [llms.txt](https://dottape.dev/llms.txt) or the [English Markdown collection](https://dottape.dev/llms-full.txt). The [English draft](https://dottape.dev/markdown/spec/v0.1.md) is served directly from the canonical text. Translations are informative. HTML documentation pages advertise their Markdown counterpart through a `text/markdown` alternate link. Site-relative links and diagrams in the sources are resolved when the website is built.

Every public page also has a Markdown version in the same language. On Cloudflare, request the page URL with `Accept: text/markdown` or follow its alternate link on any static host. Browsers receive HTML by default. The [Content Signals](apps/docs/public/robots.txt) allow search indexing, AI training and use as AI input. These signals express preferences and do not enforce access restrictions.

For the source inventory, crawler registry, local Worker checks, preview isolation and post-release verification, see the [discoverability guide](docs/discoverability/README.md). The web endpoints for agents are experimental. A successful fetch does not establish search indexing or a citation.

## Website hosting

For the RFC 0006 account pilot, use the [community release configuration](docs/community.md#rfc-0006-pilot) to preserve its bindings. The [privacy notice](docs/privacy.md) covers local playback, accounts and public discussions.

[Wrangler configuration](apps/docs/wrangler.jsonc) serves the built assets on `https://dottape.dev` with trailing slashes and a static 404 document. A small Worker selects the representation for page requests. Astro preview serves the static files directly. The custom domain is the only public route. Deployment is manual and separate from the build.

After building, test the Cloudflare routing locally without an account.

```sh
mise exec -- pnpm --dir apps/docs exec wrangler dev --local --ip 127.0.0.1 --port 8793
```

In another terminal, compare both versions of the draft and inspect the crawler preferences.

```sh
curl -i http://127.0.0.1:8793/spec/v0.1/
curl -i -H 'Accept: text/markdown' http://127.0.0.1:8793/spec/v0.1/
curl http://127.0.0.1:8793/robots.txt
```

Deployment, remote publication and DNS changes require separate authorization.

## Project boundaries

Downstream apps, including Unstream, have no implementation here. Format decisions stay independent of players, hosting services, payments and ledgers. Code and specification licenses are pending approval. This repository grants no music or artwork clearance.
