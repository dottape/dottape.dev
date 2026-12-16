# DotTape Studio

After each successful export, **Play in Unstream** opens the optional player in a new tab. Choose **Open .tape**, select the downloaded file, then press **Insert tape** and **Play**. Studio passes neither the file nor its name to the player. Editing the tape hides these instructions until the next export.

On DotTape’s Product Hunt launch day, the first successful export on a page offers a feedback link beside the download confirmation. Editing again clears it. Studio sends no tape data or tracking events to Product Hunt.

[Create a tape](https://studio.dottape.dev/) in a separate static Astro app. Audio stays in the browser. The editor uses no account, API, persistent draft storage, blockchain or cloud encoder. Download before leaving the page. Artist names and titles are part of the exported file. Check permissions before sharing.

![A C30 with three minutes left on Side A and six on Side B](side-plan.svg)

A C30 gives each side fifteen minutes. In this example a four-minute track fits on B only. Time left on one side cannot extend the other.

```mermaid
flowchart LR
  A["01 · Name the edition"] --> B["02 · Arrange sides A and B"]
  B --> E["03 · Artwork and booklet (optional)"]
  E --> C["Check both clocks and file size"]
  C -->|Fits| D["04 · Download .tape"]
  C -->|Over limit| B
```

Open the saved file in [Playground](https://dottape.dev/playground/) to inspect it. Studio does not publish to the catalog. Studio and Playground previews never count as public plays. See the [DotTape overview](../../README.md) and [listening privacy](../../docs/privacy.md).

## Artwork and booklet

For example, enter *Estate* and *Mira*, choose an ink colour and generate a cover, spine and two labels. Generate again after renaming the edition to refresh the printed words. Uploaded panels take precedence. You can also start with your own PNGs. Describe each picture, including any printed words. The file includes the images and their descriptions. Check the original files for private metadata before sharing.

Studio uses `portable-alpha1` for audio alone and `portable-alpha2` for [illustrated tapes](../../spec/v0.2/index.md). Include a cover and either both labels or neither. The back and spine are optional. Write up to 32 ordered pages of notes, lyrics, credits, thanks or artwork with a title and body. Each page can include a picture and follow a recording when you move it. Switching between Opus and FLAC preserves the booklet, track links, images and descriptions. Players supporting only alpha1 cannot read alpha2.

Use static, non-interlaced, 8-bit RGB or RGBA PNGs up to 4,096 pixels per axis and 8 megapixels. Each image must fit within 8 MiB, all images within 32 MiB. An illustrated tape holds at most 32 images including page illustrations. Each image takes one archive entry and shares the 256 MiB budget with audio and metadata.

## Blueprint interface

Studio follows the [Blueprint layout guide](../../docs/discoverability/blueprint.md). The theme selector stores only the display choice on this origin. The numbered sections keep edition details, track order and export in reading order. Studio serves the official cassette drawing on its own origin and references only the front shell and mechanism. The preview updates the label, capacity and elapsed duration of each side. The preview is not embedded as artwork in the exported tape.

## Formats

Drop WAV, MP3 or other browser-decodable recordings on either side. Studio exports tapes using the [v0.2 working draft](../../spec/v0.2/index.md). It converts every recording locally to 48 kHz stereo PCM and uses one codec for the whole tape. The archive contains only encoded tracks, metadata and any artwork. Switching codecs starts from the original files and keeps the previous draft if conversion fails.

- **Ogg Opus** is the compact default where the browser supports encoding and preview. The encoder targets 160 kbit/s.
- **FLAC** preserves the normalized PCM samples exactly. Choose it for lossless audio or use it when the browser lacks Opus support. Longer recordings may exceed the size limit. Converting a lossy source cannot restore missing detail.

A new temporary Ed25519 key signs the edition and representation on each export. No private key leaves the browser. Each track has one self-declared publisher credit for local test playback only. There are no verified artist or author attestations or external delivery proofs. Open exports locally in Playground. Older v0.1-only readers cannot open these files.

Canonical PCM WAV with a 44-byte header at 48 kHz, stereo, 16 bits supplies the exact source samples for v0.2. Other inputs pass through the browser decoder. The digest covers the normalized PCM, which may differ across decoders even for FLAC.

The browser decodes one input file at a time in memory. Long recordings may exceed device memory. Studio caps each input and the complete archive at 256 MiB for either codec. This is a product limit below the v0.2 laboratory ceiling. The two metadata records leave room for up to 254 recordings, minus one per image.

## Local verification and release

Run from the repository root with the pinned workspace tools.

```sh
mise run verify
mise exec -- pnpm --dir apps/studio exec wrangler dev --local --ip 127.0.0.1 --port 8795 --inspector-port 0
```

With the local docs Worker running on port 8793 and the Playwright module configured as in the [site guide](../../docs/discoverability/README.md), run the browser checks. Set `BROWSER=webkit` to repeat on WebKit.

```sh
mkdir -p output/c90
STUDIO_MP3=1 STUDIO_EXPORT=output/c90/studio.tape mise exec -- node scripts/studio-browser.mjs
NODE_PATH="$PWD/node_modules/.pnpm/node_modules" mise exec -- node scripts/v02/tape.mjs verify output/c90/studio.tape
mise exec -- pnpm --dir apps/studio exec wrangler deploy --dry-run
```

After rendering the six full-size synthetic lab tracks, run `NODE_PATH="$PWD/node_modules/.pnpm/node_modules" mise exec -- node scripts/studio-c90.mjs` to check a complete C90 in Chromium against the source hashes and an independent decode.

The independent decoder needs the [lab prerequisites](../../examples/tidal-hours/README.md). Use only synthetic inputs in automation. The browser test checks four languages, reordering, audio previews, downloads, the absence of network requests during editing, v0.2 archives and their embedded proofs. Browser support and memory availability can differ on mobile devices.

Studio uses its own static Worker and domain. Release only the built assets under `apps/studio/dist` using its Wrangler configuration. Do not copy the community bindings or credentials.
