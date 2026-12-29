# DotTape Studio

After each successful export, **Play in Unstream** opens the optional player in a new tab. Choose **Open .tape**, select the downloaded file, then press **Insert tape** and **Play**. Studio passes neither the file nor its name to the player. Editing the tape hides these instructions until the next export.

On DotTape’s Product Hunt launch day, the first successful export on a page offers a feedback link beside the download confirmation. Editing again clears it. Studio sends no tape data or tracking events to Product Hunt.

[Create a tape](https://studio.dottape.dev/) without an account. Studio encodes audio and exports files in the browser. The optional [private workspace](#hosted-workspace) requires sign-in and an explicit save before uploading project data. Download the tape or save the draft before leaving the page. Artist names and titles are part of the exported file. Check permissions before sharing.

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

Open exports locally in Playground. Older v0.1-only readers cannot open these files.

## Project drafts

Open **Projects** to import a local JSON plan without signing in. The file contains a title, publisher, cassette format and two arrays of tracks. The plan must fit both sides and contain no file references. Choose each original recording in the preview and open the plan to check its actual duration. This example uses a C30.

```json
{
  "title": "Field notes",
  "publisher": "Mira",
  "format": "C30",
  "sides": {
    "A": [{ "title": "Morning", "seconds": 126 }],
    "B": [{ "title": "Evening", "seconds": 165 }]
  }
}
```

## Hosted workspace

The optional workspace at [studio.dottape.dev](https://studio.dottape.dev/) uses a separately maintained private service. The default editor build works without this service, credentials or a second checkout. Its JSON plan importer and local cassette export use the same public [project schema](src/project.ts).

The private workspace loads only when requested. Sign in in a new tab, then load projects again in the original tab. Select an artist or creator profile to associate it with the next save. Applying the profile name to the publisher credit is a separate action. Confirm a new save to upload all attached originals, including PNGs. Updates reuse unchanged files from that revision even after reopening or moving a track. A separate copy gets fresh uploads. Updating a stale revision must fail without overwriting the editor or another save. Reopen the latest version or save a separate copy.

After loading the workspace, open [Profile links](https://account.dottape.dev/links) to choose which websites, streaming profiles and social accounts to show on your personal .tape profile or on profiles of organizations you own. Manage the organizations themselves under [Organizations](https://account.dottape.dev/organizations). Both links open account settings in a new tab. Studio sends no project details and keeps these links out of private creator profiles, credits and exports.

In an imported JSON preview, choose **Save just the plan** to create a private project before matching any recordings. This stores the plan text, including optional Suno IDs and booklet pages. The recording pickers remain local. Later, preview the project, match the files, open it in the editor and confirm an update to store the originals.

For a plan based on Suno tracks, connect the [DotTape plugin](../../plugins/dottape/) and Suno separately in Codex or Claude Code. Review each access request in the assistant. Choose which track titles, durations and optional clip IDs to include in the plan. Studio uses those IDs as private references. It never signs in to Suno or fetches recordings from it. In **Projects**, preview the saved plan and select a local file for each missing recording.

The tab holds the current workspace session marker in memory. All private reads and writes after loading the workspace carry this marker. Studio checks the session again before uploading files. A session change discards the active cloud project, profile selection and saved file references. The local editor remains available.

To prepare a plan in an MCP client such as Codex, Claude or ChatGPT, use `https://api.dottape.dev/mcp` and review the requested access. The client can work with private plans. It cannot retrieve your audio files or approve distribution. Review connected clients from the Projects panel.

The editor can hand a workspace the title, publisher, cassette format, ordered track list, original audio files, PNG artwork, descriptions and booklet pages. A track link follows the recording when it moves. A removed track must be relinked or unlinked before saving. Incomplete drafts can be saved without an exportable tape.

Opening a project checks its assets and decodes each source for the current browser before replacing the draft. A missing file, failed decode or invalid image leaves the current draft intact. Opening a project always starts in private mode. Projects carry neither publication permissions nor signing keys.

## DotTape Publishing · prepare a release

Studio downloads a file to this device. It never uploads the tape or lists it in a catalog. Each recording has one self-declared publisher credit. Temporary Ed25519 signatures protect the edition and representation. They establish neither artist identity nor legal authority. Author attestations and delivery proofs are absent.

1. **Private listening** is the default. Each export uses a fresh key and declares only `local-play`.
2. **Prepare for distribution** requires you to confirm permission to offer every work, recording, image and text for download. Each credit then declares `local-play` and `download`. Confirm streaming separately to add `stream`. Both checkboxes start clear. The resulting filename includes `-publishing-`.
3. For two versions of one edition, download the first file, change only the audio codec and download again in the same tab. Studio reuses the temporary key while the approved content and permissions stay the same. The edition digest must match and the representation digests must differ. Changing the content or returning to private mode clears both confirmations. Changing streaming permission starts a new edition. Closing the page discards the key.
4. Before distribution, independently review credits, permissions and evidence for the entire edition, including the booklet. Approve each archive and replica separately. Studio never issues a node grant.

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
mise exec -- pnpm --dir apps/studio exec wrangler deploy --dry-run --config wrangler.jsonc
```

After rendering the six full-size synthetic lab tracks, run `NODE_PATH="$PWD/node_modules/.pnpm/node_modules" mise exec -- node scripts/studio-c90.mjs` to check a complete C90 in Chromium against the source hashes and an independent decode.

The independent decoder needs the [lab prerequisites](../../examples/tidal-hours/README.md). Use only synthetic inputs in automation. The browser test checks four languages, reordering, audio previews, downloads, the absence of application requests during editing, v0.2 archives and their embedded proofs. The workspace test mocks account and storage endpoints and exercises the local editor on a loopback origin. Set `STUDIO_LARGE=1` to check a recording larger than one 32 MiB part. Browser support and memory availability can differ on mobile devices.

To exercise the hosted interface on loopback, build it explicitly, restart the local preview and run the workspace suite with mock endpoints. Rebuild without the flag to return to the standalone editor.

```sh
PUBLIC_STUDIO_CLOUD=1 mise exec -- pnpm --dir apps/studio build
STUDIO_LARGE=1 mise exec -- node scripts/studio-workspace-browser.mjs
mise exec -- pnpm --dir apps/studio build
```

The public Wrangler configuration targets a local preview only. The hosted build flag enables browser controls and grants no access to private services. The private backend repository owns production assembly, the Worker, its bindings, migrations and deployment. Never publish this preview over the hosted service.
