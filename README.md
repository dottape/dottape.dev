# <img src="apps/docs/public/brands/dottape.png" alt="" width="44" height="44" align="absmiddle"> DotTape

**One story. Two sides.** A `.tape` holds an ordered sequence of music, a point where the listener turns the cassette and, optionally, a sleeve and booklet. An artist can write an album around the turn. A curator can make a mixtape for one person.

[Create a tape](https://studio.dottape.dev/) · [Inspect an example](https://dottape.dev/playground/?example=illustrated) · [Listen](https://unstream.app/?tape=demo) · [Read the v0.2 draft](https://dottape.dev/spec/v0.2/) · [Join the discussion](https://dottape.dev/community/)

![C60 transport and mirrored scales. Turning at 10 minutes on side A puts the head at 20 minutes on side B.](docs/blueprint/tape-path.svg)

## Which profile should I use?

**v0.2 is the current working draft.** The [decision register](docs/decisions.md) records the core approved for prototypes, including exact timing at 48 kHz and separate identities for the edition, encoding and delivered file. Independent players still need to test compatibility. The [open questions](docs/open-questions.md) explain where community feedback can shape the draft.

| Profile | Inside the file | What works today |
| --- | --- | --- |
| [v0.2 portable](spec/v0.2/index.md) · working draft | Ogg Opus or FLAC | Studio creates only v0.2 tapes. Choose Ogg Opus for a compact file or FLAC for lossless audio. Both use `portable-alpha1` for audio alone and `portable-alpha2` for illustrated tapes. Playback depends on the decoder available to the reader. |
| [v0.1 archive](spec/v0.1/index.md) · superseded | PCM WAV in a ZIP32 STORE archive | Playground reads both self-contained and illustrated tapes and checks optional Ed25519 signatures. |

The [reference reader](apps/docs/src/tape/) and [v0.2 test cases](conformance/v0.2/) help implementers check their work. Code and documentation licenses are pending. See [governance](docs/governance.md) and [how to contribute](CONTRIBUTING.md).

## Build a player

[Unstream](https://unstream.app/) developed and maintains these libraries for DotTape. You can build your own player and listen to local files without signing in. See the [integration guide](https://dottape.dev/listen/#tapekit) for platform requirements.

[TapeKit Swift](https://github.com/dottape/tapekit-swift) · [TapeKit Kotlin](https://github.com/dottape/tapekit-kotlin) · [TapeKit Qt](https://github.com/dottape/tapekit-qt) · [TapeKit JS](https://github.com/dottape/tapekit-js) · [Account Kit](https://github.com/dottape/account-kit)

Each library has its own Apache-2.0 license. Account Kit adds optional OAuth sign-in with PKCE. The licensing decisions for this repository remain separate.

## From a local file to a public demo

```mermaid
flowchart LR
  Studio["Studio or another editor"] --> File["Local .tape"]
  File --> Inspector["Playground"]
  File --> Player["Compatible player"]
  Catalog["Public demo catalog"] --> Replica["Choose a verified replica"]
  Replica -->|Download| File
  Replica -->|Complete delivery| Nodes["Downloads by node"]
  Player -->|Public match and consent| Plays["Plays by player"]
```

[Studio](apps/studio/README.md) edits and exports locally. Add audio to both sides, arrange the tracks, design the sleeve and add booklet pages. Sign in with an optional .tape account to save private projects and creator profiles. [Connect an assistant](plugins/dottape/README.md) to plan a tape or create a new draft. Review original files and permissions in Studio. Exporting never adds a tape to the catalog. The demo network currently carries three approved v0.1 archives.

| Service | Purpose |
| --- | --- |
| [Catalog](https://registry.dottape.dev/) | Find editions, sides, credits and download sources. [Public JSON](https://api.dottape.dev/api/registry/v1/catalog) |
| [Network](https://network.dottape.dev/) | Check which replicas can serve each edition. Both pilot nodes use Cloudflare. |
| [Register a node](https://dottape.dev/nodes/) | Start with the [empty template](https://github.com/dottape/node-cloudflare#apply-to-the-dottape-registry). [Private review](scripts/federation/admission-proposal.md) is separate from permission to publish each replica. |
| [Open Analytics Live](https://stats.dottape.dev/) | Compare [plays by player](https://stats.dottape.dev/#players) and [downloads by node](https://stats.dottape.dev/#nodes) over six periods. |
| [Community](https://dottape.dev/community/) | Read proposals, post feedback and vote on ideas on [Openheard](https://community.dottape.dev/). |

Only public demos qualify for [analytics](docs/open-analytics.md). A complete eligible download counts from the first delivery. With consent, Unstream Web can report qualifying plays of an exact public copy, including one opened locally. Private files and Studio or Playground previews are excluded. [Privacy notice](docs/privacy.md) · [Operator guide](scripts/federation/production.md)

## Listen to a tape

[Unstream](https://unstream.app/?tape=demo) is the first official app for listening to `.tape` files. Play *On the way home* and turn the tape after twenty seconds to hear the reply. The [listening guide](docs/listen.md) explains how to open a local file and how the embedded player works. Anyone can build another compatible player, editor or validator from the [independent draft](spec/v0.2/index.md).

The website uses the hosted [Unstream Embed v1](https://unstream.app/developers/embed/) in a separate frame. The wordmark is a raster capture of the public Unstream masthead. The player implementation stays on unstream.app. The Playground can still validate a file, inspect it and preview its audio locally if the frame is blocked. Sending a validated tape to the player takes a separate click, followed by confirmation inside the frame. The Playground and player exchange no local paths or listening history.

[Open the illustrated example locally](http://localhost:4321/playground/?example=illustrated) to unfold the J-card, inspect both printed cassette faces and read the booklet. The [illustrated archive](examples/harbour-lights-illustrated/harbour-lights-illustrated.tape) carries its own images and text. The second illustrated edition declares both sides as `full` in `design.faceTypes`. It reuses the original art and audio with three fresh disposable test keys and a distinct edition ID. The base file remains unchanged.

[The website](https://dottape.dev/) is available in English, Italian, French and Spanish. See the [translation conventions](translations/README.md) and the [Blueprint design system](docs/discoverability/blueprint.md) for shared page layouts and technical illustrations.

## Read the draft

- Start with the [v0.2 working draft](spec/v0.2/index.md), its [manifest schema](spec/v0.2/manifest.schema.json) and the [Tidal Hours lab](examples/tidal-hours/README.md) to compare a full C90 in FLAC and Ogg Opus. Playground also reads illustrated Opus and FLAC using portable-alpha2.
- [Choose a review question](https://dottape.dev/community/) and read the discussion without an account. Sign in to comment or vote.
- [Discuss the RFCs](https://community.dottape.dev/?board=rfc) or inspect the [community integration](docs/community.md).
- Follow the [DotTape Network roadmap](docs/roadmap.md) from [peer delivery](docs/rfc/0013-peer-network.md) and [three storage slots](docs/rfc/0014-three-tape-storage.md) through [DotTracks](docs/rfc/0015-dottracks.md), [verification](docs/rfc/0016-peer-verification.md), [privacy](docs/rfc/0017-peer-privacy.md) and [governance](docs/rfc/0018-network-governance.md). The [pilot cases](conformance/federation/peer-pilot.json) use simulated transfers. No points are issued.

- Start with the [manifesto](docs/manifesto.md) and [design principles](docs/principles.md).
- Try the [local operator registry](scripts/federation/README.md) with synthetic data. The local simulation runs independently of the public network.
- Review [Open Finance](docs/open-finance.md) for projected sponsorship and the [historical expense ledger](apps/docs/public/open-finance.csv). Each language renders the same CSV into HTML and Markdown. Keep private receipts outside the repository. Leave undocumented amounts pending. See the [optional reporting service](docs/finance-sync.md) for automated Base fees and Cloudflare charges. The historical ledger and live figures can overlap. Never add them together.
- Read how [artists](https://dottape.dev/artists/) might fund a recording, how [curators](https://dottape.dev/curators/) can make a mixtape for one person and what [listeners](https://dottape.dev/listeners/) can discover by hearing a whole album.
- Follow one recording through the [domain model](docs/domain-model.md) and [glossary](docs/glossary.md).
- Compare [the v0.1 timing example](examples/minimal.json) with [two timing cases](conformance/v0.1/README.md).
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

`mise install` prepares Node and pnpm. `mise run install` installs the locked workspace with strict peer checks. The dev server normally opens at [localhost:4321](http://localhost:4321/). Use [the versioned page](http://localhost:4321/spec/v0.2/) to inspect the draft. Stop a foreground server with Ctrl+C. If Astro reports a background process, run `mise exec -- pnpm --dir apps/docs exec astro dev stop`.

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

Nx runs the `docs` application. The verification task also builds Studio and the three portals. The specification, examples and conformance cases remain ordinary files with no package or framework dependency. Future schemas and SDKs need their own review before adding projects.

1. Edit the current draft in `spec/v0.2/index.md`. Preserve `spec/v0.1/index.md` for existing files and references. Start each public Markdown document with one H1 and a blank line. Keep site-specific presentation in `apps/docs/`.
2. For a new public document, add its path to [the public page map](apps/docs/content.mjs) and its navigation entry to [the Astro configuration](apps/docs/astro.config.mjs). Restart the dev server after changing the map. The site derives the title from the H1. Never edit `src/content/docs/generated/`.
3. Update example data and expectations with the rule. The [MDX walkthrough](apps/docs/src/content/docs/examples.mdx) imports the original JSON and sample archive directly. Changes to the signed edition require fresh disposable keys, signatures and commitments. Keep private keys out of fixtures.
4. Run `mise run verify`. The examples use synthetic data. They cannot certify a live federation, authenticate an artist, verify a real token or enforce playback restrictions.

## Machine-readable documentation

Start with [llms.txt](https://dottape.dev/llms.txt) or the [English Markdown collection](https://dottape.dev/llms-full.txt). The [English draft](https://dottape.dev/markdown/spec/v0.2.md) is served directly from the canonical text. Translations are informative. HTML documentation pages advertise their Markdown counterpart through a `text/markdown` alternate link. Site-relative links and diagrams in the sources are resolved when the website is built.

Every public page also has a Markdown version in the same language. On Cloudflare, request the page URL with `Accept: text/markdown` or follow its alternate link on any static host. Browsers receive HTML by default. The [Content Signals](apps/docs/public/robots.txt) allow search indexing, AI training and use as AI input. These signals express preferences and do not enforce access restrictions.

For the source inventory, crawler registry, local Worker checks, preview isolation and post-release verification, see the [discoverability guide](docs/discoverability/README.md). The web endpoints for agents are experimental. A successful fetch does not establish search indexing or a citation.

## Website hosting

The main Worker serves documentation, community APIs and the registry. Preserve its bindings with the [community release configuration](docs/community.md#rfc-0006-pilot) and [registry instructions](scripts/federation/production.md). Studio and the three read-only portals have separate builds. [Studio](apps/studio/README.md) builds a standalone editor by default. The private Studio service pairs a hosted editor build with its own Worker and production configuration. The [portals Worker](apps/docs/portals/wrangler.jsonc) serves Network, Catalog and Analytics.

[Wrangler configuration](apps/docs/wrangler.jsonc) serves the built assets on `https://dottape.dev` with trailing slashes and a static 404 document. A small Worker selects the representation for page requests. Astro preview serves the static files directly. The documentation Worker runs on `dottape.dev`. Deployment is manual and separate from the build.

After building, test the Cloudflare routing locally without an account.

```sh
mise exec -- pnpm --dir apps/docs exec wrangler dev --local --ip 127.0.0.1 --port 8793
```

In another terminal, compare the HTML and Markdown representations of the draft and inspect the crawler preferences.

```sh
curl -i http://127.0.0.1:8793/spec/v0.2/
curl -i -H 'Accept: text/markdown' http://127.0.0.1:8793/spec/v0.2/
curl http://127.0.0.1:8793/robots.txt
```

Deployment, remote publication and DNS changes require separate authorization.

## Project boundaries

Unstream is maintained separately. The [contributors](https://dottape.dev/contributors/) welcome independent implementations. Format decisions stay independent of players, hosting services, payments and ledgers. Code and specification licenses are pending approval. This repository grants no music or artwork clearance.
