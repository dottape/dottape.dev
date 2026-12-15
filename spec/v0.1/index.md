# DotTape specification v0.1 — Superseded draft

**Draft of 14 December 2026.** [The v0.2 working draft](https://dottape.dev/spec/v0.2/) supersedes this draft. Keep v0.1 as a reference for existing WAV tapes and the design rules that v0.2 reuses.

A tape is a finite listening sequence in two parts, inspired by the audio cassette. An artist can compose a concept album around the turn between sides. A curator can arrange recordings into a mixtape. Both use the same model, with no requirement to declare a narrative or a genre. This draft describes what survives when a tape moves between independent tools.

## Scope and status

MUST and MUST NOT express requirements. The self-contained and illustrated profiles define the bytes for local v0.1 experiments. Both carry their own media. Treat incompatible changes as a new profile or version. Both profiles cover DT-01 through DT-06. Publication, rights and provenance obligations cannot all be tested from a single file.

## Draft requirements

- **DT-01 · Sequence.** An edition author MUST define exactly two ordered sides, A then B. A reader presenting the authored sequence MUST preserve side boundaries and entry order, including spoken introductions and intentional silence. A side boundary remains meaningful even if the player advances automatically.
- **DT-02 · Capacity.** A creator MUST choose C30, C60 or C90 for the whole edition. Each track, introduction and pause MUST fit entirely on the side the creator chose. A validator MUST reject any other capacity or overrun. An exact fit is valid. Time cannot be borrowed from the other side.
- **DT-03 · Edition identity.** A publisher revising the authored contents of a published edition MUST assign the revision a new edition identity and preserve provenance and attribution. A copy identifier MUST NOT replace the edition identity. Making another copy alone does not revise an edition.
- **DT-04 · Independence.** A reader MUST NOT require an account with a particular application, a payment service, a wallet or a ledger lookup to interpret the core sequence. Interpreting a sequence does not guarantee access to its recordings.
- **DT-05 · Privacy.** A writer or exporter MUST NOT include a private dedication or its recipient in public edition metadata, logs or public certificates. Public export MUST omit private material when its visibility cannot be established.
- **DT-06 · Rights.** A tool MUST NOT infer permission to copy, adapt or redistribute media from a valid manifest, a signature, possession of a copy or a transfer of that copy.
- **DT-07 · Federated availability.** A federation admitting an edition for publication MUST ensure that an authorized reader holding its edition identifier can still retrieve the same manifest and every required asset when any one participating node becomes unavailable, including the original publisher’s node. A listing or a playable excerpt alone MUST NOT count as successful retrieval. This rule applies to federated publication only.
- **DT-08 · Certified copies.** A verifier claiming NFT-backed ownership MUST verify the authorized issuer’s binding between a unique token, one copy, the immutable edition and its authorship and playback terms. It MUST establish the recorded holder at a stated ledger state and verify control of that account before accepting a claimant as the holder. A past receipt alone MUST NOT establish current ownership.
- **DT-09 · Authorship.** A verifier of a certified edition MUST check the identities, roles, contribution scopes and signed attestations of all declared authors against the same edition. It MUST NOT report complete verification when evidence for a declared author is missing or invalid. Transferring a copy MUST NOT change authorship.
- **DT-10 · Playback permission.** A player using the certified profile MUST verify that an authorized grant covers the requesting listener, target material, requested playback mode and applicable conditions. It MUST NOT authorize restricted playback from ownership alone or when required evidence is missing, expired or revoked. Each serving node MUST enforce the same conditions.
- **DT-11 · Tape position.** A player MUST preserve one tape position across pauses, turns and reopening the same edition. A manual turn MUST map the position to the same point on the physical tape. File validation alone cannot establish player conformance.

## File profile · self-contained v0.1

The following rules define the base profile. The illustrated profile below inherits them with three explicit additions. A writer MUST produce the structure below. A reader claiming validation MUST check it before playback. The extension is `.tape`. Inspect the bytes even when the filename looks right. The file contains clear audio. No external resource, script, account, registry or network operation is part of reading it.

### Container

Use one single-disk ZIP32 archive of at most 256 MiB (268,435,456 bytes), with 1–256 regular files. Use method 0 (STORE) and general-purpose flags zero or 0x0800. Compressed and original lengths MUST match. Exclude directories, links, special files, encryption, data descriptors, extra fields, comments, prefixes, gaps and trailing data. The high file-type nibble of external attributes is zero or 8, with neither DOS directory nor volume bit set.

Local records and their data exactly partition the bytes before the central directory. The directory immediately precedes a single 22-byte end record. Validate bounds, counts, offsets and CRC-32 of every file. Local and central headers MUST agree on version needed, flags, method, modification time and date, CRC, lengths and name. Directory order and physical order need not match.

Names contain 1–200 ASCII bytes. Join nonempty segments matching `[A-Za-z0-9._-]+` with a forward slash. Reject the segments `.` and `..`, duplicate names and file versus directory collisions, including after ASCII case folding. Resolve references by exact name. The complete inventory is as follows.

- One root `manifest.json`.
- One file for each listed audio asset, with no other media.
- One `proofs/authors.json` for a signed edition, absent otherwise.

### JSON and manifest

Each JSON file is a single UTF-8 object of at most 1 MiB, without a byte order mark. Reject duplicate member names after unescaping, unpaired surrogates, unknown members and more than 16 nested containers counting the root. Numbers use integer notation without fractions or exponents. A positive integer is in the range 1–9,007,199,254,740,991 unless a narrower limit is stated. Text means a string with at least one character remaining after ECMAScript whitespace trimming. Preserve the original characters for hashing.

| Required member | Value |
| --- | --- |
| `version` | String `"0.1"`. Report other versions as unsupported |
| `profile` | String `"self-contained"` |
| `editionId`, `publisher`, `title` | Text identifying the edition, its publisher and its display title, respectively |
| `sideCapacityMs` | `900000` (C30), `1800000` (C60), `2700000` (C90) |
| `sides` | Array of two objects, each containing `label` and `items`. Labels are `"A"` then `"B"` |
| `assets` | Object mapping asset IDs to audio records |

Each side contains 1–4,096 items in playback order. Each item has a `kind` and a positive integer `durationMs`. A `track` or `intro` also requires a text `title` and an `asset` equal to an asset ID. A `silence` has only `kind` and `durationMs`. Silence may fill an entire side. There are no overlaps, implicit gaps or partial clips.

Sum **all** item durations independently per side without overflow. For example, with 900,000 ms available, a 899,500 ms recording followed by 500 ms of silence fits exactly. One additional millisecond fails DT-02 even if Side B is almost empty.

### Choosing the format and the turn

| Format | Total | Per side | `sideCapacityMs` |
| --- | ---: | ---: | ---: |
| C30 | 30 min | 15 min | `900000` |
| C60 | 60 min | 30 min | `1800000` |
| C90 | 90 min | 45 min | `2700000` |

The creator sets the format once through `sideCapacityMs`. The name follows from this field. Do not write an extra format field. The creator decides which song closes A and which opens B. A writer MUST NOT cut or move an entry automatically to make it fit. Earlier experimental files with custom limits fail the current draft. Do not round their capacity or silently rewrite a signed edition.

### Playback controls and resume

Let `C` be the capacity of one side and `p` the elapsed time on the active side, from zero through `C` inclusive. A manual turn pauses playback, changes sides and sets `p = C − p`. A C60 at A 10:00 turns to B 20:00. Turning again restores A 10:00. At A 30:00 the turn reaches B 00:00. The unused tail runs silently to the physical end. It is distinct from authored silence and requires no extra item.

- **Fast rewind and fast forward** are the only positioning controls. Move continuously within the current side and stop at either end. A player MUST NOT offer direct seeking, track skips, shuffle or an instant return to the start.
- **Reverse audio** runs from the current point toward zero on the same side, reversing the sequence and the PCM frames within each recording while keeping the channels together. It stops at zero.
- **Auto-reverse** is a separate, optional setting. At the physical end of forward playback, turn once and play the opposite side normally from zero. It MUST NOT trigger at the last recorded note, during winding or during reverse audio. The default is to stop.

On first use, start at A 00:00 facing forward. Save side, position and direction privately for each listener and edition digest. Reopen paused and require an explicit play action. A player MUST NOT change the signed file or publish listening progress.

### Audio records

Each asset ID matches `[A-Za-z0-9_-]{1,64}` in full. An asset may be reused and MUST appear in at least one item. The empty map is valid only when both sides consist entirely of silence. Each record contains exactly four members.

- `path` matches `audio/[A-Za-z0-9._-]+\.wav` in full. Paths are unique even after ASCII case folding.
- `mediaType` is `"audio/wav"`.
- `byteLength` is the positive integer size of the complete file.
- `sha256` is the SHA-256 digest of those exact bytes as 64 lowercase hexadecimal digits.

Use little-endian RIFF/WAVE PCM with a 44-byte header. Require `RIFF`, file size minus 8, `WAVE`, a single `fmt ` chunk of length 16 with format code 1, then a single `data` chunk containing the remaining bytes. Use 1 or 2 channels, 16 bits per sample and an integer sample rate from 8,000 to 48,000 Hz inclusive. Block alignment equals twice the channel count. Byte rate equals sample rate times block alignment. Require a positive integral number of complete frames and exact chunk sizes. Reject other chunks. The declared duration of each use MUST equal `1000 × frames / sampleRate` rounded to the nearest millisecond, with ties rounded up. Reject zero after rounding.

### Optional manifest members

- `credits` is an array of at most 256 contributions with unique text `id`, text `role` and text `scope`. In a signed edition every contribution also has a distinct `publicKey`. Unsigned editions omit keys.
- `policy` contains text `authority`, arrays `holderModes` and `guestModes` of unique text values per array, and boolean `publicPerformance`. These are publisher declarations. A mode name never issues a grant.
- `certification` contains a positive integer `maxCopies` of at most 4,294,967,295. This declares an intended ceiling. There is no copy record in this file.

### Digest and signatures

Compute `editionDigest = SHA-256(UTF-8(JCS(manifest)))` using [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785). Preserve array order. An edition digest covers the sequence and all declared asset hashes, credits and terms. ZIP ordering and JSON whitespace are immaterial.

A signed edition requires at least one credit. Its proof object contains `editionDigest` as 64 lowercase hexadecimal digits and `signatures` as an array with one object per credit in the same order. Each object contains `author` equal to the corresponding credit ID and `signature`. Use canonical unpadded base64url for 32-byte public keys and 64-byte signatures. Each author signs the following bytes with [Ed25519](https://www.rfc-editor.org/rfc/rfc8032), without prehashing the concatenation.

```text
UTF-8("DotTape/edition/v0.1") || 0x0A || raw 32-byte edition digest
```

Check the digest and **every** signature. Reject partial evidence, unexpected proofs, missing proofs for keyed credits and invalid signatures. If cryptographic verification is unavailable, report that limitation and withhold verified playback. Never fall back to unsigned playback after a failed check. An unsigned file can be internally consistent even after replacement of all its contents. A valid signature binds the included key to this edition. Establishing who controls that key requires independent evidence.

## File profile · illustrated v0.1

**Experimental.** An artist can make the cover, the labels and the pages inside the case part of the same edition as the music. A listener can open the booklet without starting playback. A page can answer a song, identify the people behind it or give the listener words to read in the pause between sides.

The `illustrated` profile inherits the complete `self-contained` profile with exactly three changes. The manifest uses `"profile": "illustrated"`, it requires a `design` object, and the archive also contains every image listed in that object. The version stays `"0.1"`. A base file MUST NOT contain `design` or image entries. Readers that only support the base profile MUST report the illustrated profile as unsupported. They MUST NOT silently discard the design or claim successful validation.

### The design object

Each image reference is an ID in the design’s own `images` map. Audio IDs are resolved separately. Reject unknown members, dangling references and unused images. Reuse of the same image is allowed.

| Member | Required | Meaning |
| --- | --- | --- |
| `images` | Yes | One to 32 image records keyed by IDs matching `[A-Za-z0-9_-]{1,64}` in full |
| `cover` | Yes | Front cover image ID |
| `back`, `spine` | No | Separate image IDs for the back and spine of the case insert, also called a J-card |
| `labels` | No | Object containing both `A` and `B`, each an image ID for the corresponding face of the cassette |
| `faceTypes` | No | Optional type for each image in `labels`. Requires `labels` and exactly two keys, `A` and `B` |
| `spindles` | No | Circular spindle openings for `A`, `B` or both. Each listed side requires the `full` type |
| `pages` | No | Array of one to 32 booklet pages in the creator’s reading order |

Each side accepts only `label` or `full`. A `label` image occupies the upper label area, leaving room for the reels and window. A `full` image supplies the entire cassette face, including any reels and window. A reader depicting a cassette MUST fit the full image across the face without cropping, stretching or overlaying a second mechanism. The J-card cover remains separate. When `faceTypes` is absent, both sides default to `label`. Apply this default only for display. Never insert it into the manifest when checking the edition digest.

This design fragment uses a complete Side A and an upper label on Side B.

```text
{
  "labels": { "A": "face-a", "B": "label-b" },
  "faceTypes": { "A": "full", "B": "label" },
  "spindles": {
    "A": { "leftX": 242, "rightX": 1022, "y": 344, "radius": 66 }
  }
}
```

Each entry in `spindles` contains exactly four positive integers in pixels of the original PNG referenced by that side. Measure from its top left, with x increasing rightwards and y downwards. The centers are `(leftX, y)` and `(rightX, y)`. Both circles have the same `radius`. The left circle MUST precede the right one without touching or overlapping it. Both circles MUST fit entirely inside that PNG. Reject an empty map or any key other than `A` and `B`.

Only when displaying a mounted cassette, expose the underlying spindles through the declared circles. Scale and position the openings with the image. Never infer openings for an undeclared side. Standalone artwork MUST remain intact.

Each image record contains exactly `path`, `mediaType`, `byteLength`, `sha256` and `alt`. The path matches `artwork/[A-Za-z0-9._-]+\.png` in full and is unique under ASCII case folding. Use `image/png`. Check the positive byte count and lowercase SHA-256 digest of the original bytes as for audio. Require nonblank alternative text describing the image’s role in the story, including meaningful words printed on it.

Keep images static and local. Use non-interlaced 8-bit RGB or RGBA PNG. Validate the PNG signature, chunk boundaries, checksums and end marker. Reject animated, truncated or undecodable images. Before decoding, bound each image to 8 MiB, 1–4,096 pixels on each axis and at most 8,000,000 pixels in total. The combined encoded images MUST fit within 32 MiB. All original ZIP limits, including the 256 MiB total, still apply.

### The booklet

Each page contains a `kind` chosen from `notes`, `lyrics`, `credits`, `thanks` and `artwork`, plus nonblank `title` and `text`. It may also contain an `image` ID and a `track` object. The latter has a `side` of `A` or `B` and a zero-based integer `index` into that side’s items. Count pauses when computing the index. The target MUST be a track or introduction. An unlinked page belongs to the whole edition.

Readers MUST preserve page order, line breaks and the association between each label and its side. Present images without cropping or stretching, and make the text and image descriptions accessible independently of playback. A narrow display may show the panels separately. Treat all text as plain text. Never interpret it as HTML, scripts or instructions to fetch external resources.

A printed credit can tell the story of a contribution. The structured `credits` array remains the source for author signatures. No additional signing key is implied by a name on a page. An artist who signs the edition signs the entire manifest, including the design, page order, words and image digests. Replacing the cover of a published edition creates a revision under DT-03. The original signature cannot be carried over. Keep private dedications out of the edition, including its images. A signature supplies no permission to reproduce lyrics or illustrations.

The reference file `examples/harbour-lights-illustrated/harbour-lights-illustrated.tape` uses the same two test tones as the base example with a distinct edition identity. It pairs the view from the ferry with the view from the pier. The words are original demonstration text. No commercial recording or NFT is included.

## Conformance examples

The reference archive `examples/harbour-lights/harbour-lights.tape` contains one second of synthesized audio on each side and two test signatures. Its edition digest is `de553fd19ade4f89d593ad7f5540f0df98803fccdd47533467686b2c60bcb73d`. A bad ZIP checksum, a mismatched audio digest, an altered duration or an invalid signature each prevents successful validation. The separate `examples/minimal.json` timing fragment exercises DT-02 only.

A second example is the complete manifest of an unsigned, silent edition. Put this single entry in a STORE archive as `manifest.json`. Both sides fit, with 899,500 ms unused on B.

```json
{
  "version": "0.1",
  "profile": "self-contained",
  "editionId": "example:rest-1",
  "publisher": "example:artist",
  "title": "Rest",
  "sideCapacityMs": 900000,
  "sides": [
    {"label": "A", "items": [{"kind": "silence", "durationMs": 1000}]},
    {"label": "B", "items": [{"kind": "silence", "durationMs": 500}]}
  ],
  "assets": {}
}
```

## Beyond the local file

DT-07 applies to federated publication. DT-08 through DT-10 apply to certified copies. These draft requirements describe additional responsibilities. Passing the local file checks makes no claim about availability, authorship identity, token ownership or authorization. An authorized listener must still be able to recover the full edition during a node outage. A preview grant never expands during failover.

DotTape is the designated custodian of the shared federation registry. RFC 0002 proposes independent replicas and redundant registry access. RFC 0003 considers grants, revocation and offline use. RFC 0004 proposes a separate NFT binding for certified copies. Their network protocols, ledger choices and enforcement mechanisms remain open. No user identity, private dedication, grant or mutable holder state belongs in the public file.
