# DotTape v0.2 — Working draft

**Current draft.** DotTape v0.2 supersedes v0.1. The project owner [approved the core of `portable-alpha1`](https://dottape.dev/decisions/) for prototypes on 15 December 2026. It uses ZIP32 STORE, FLAC or Ogg Opus and exact frame counts at 48 kHz. The `portable-alpha2` prototype adds the full illustrated design.

**Community review.** Can independent players verify that the FLAC and Opus files represent the same edition and agree on the exact end of each side? [Review the six proposals](https://dottape.dev/open-questions/) and share test results. There has been no release vote or external consensus.

**Interoperability tests.** This profile is intentionally narrow. The published schema and the test harness are for this experimental profile only. The [Playground](https://dottape.dev/playground/) opens local [v0.1](https://dottape.dev/spec/v0.1/) WAV and v0.2 Opus or FLAC archives up to 256 MiB. It checks structure, encoded hashes, timing declarations and embedded signatures. Playback requires local permission and native codec support. A full decode and source comparison remain separate lab checks. A v0.1 reader must report an unsupported version when it encounters a v0.2 manifest. It may reject a larger archive at its size boundary first.

## Local export from Studio

[Studio](https://studio.dottape.dev/) exports only v0.2 tapes. It selects Ogg Opus at a target of 160 kbit/s when supported and FLAC otherwise. You can also choose FLAC to preserve the normalized PCM samples exactly. For a sample-exact source, use 48 kHz stereo 16-bit PCM WAV with the [v0.1 header](https://dottape.dev/spec/v0.1/). For other inputs the digest covers the normalized PCM produced by the browser. Rounding can vary by decoder. A temporary publisher key signs the edition and representation. Each track has one publisher credit with only `local-play` for testing. There are no author attestations, so authorship remains **incomplete**. The signatures check integrity without establishing anyone’s identity or rights. Studio neither distributes the recording nor issues tokens.

## Read the file

The [JSON Schema](https://dottape.dev/schemas/v0.2/manifest.schema.json) defines the manifest shape. Apply the following cross-checks too. This experiment uses `version` **0.2** and `profile` **portable-alpha1** or **portable-alpha2**. Report other versions, profiles and essential codecs as unsupported. Reject an invalid declaration. Never retry a failed signature as unsigned.

1. Read one ZIP32 STORE file of at most 2,147,483,648 bytes. Require 1–256 regular entries on one disk, no encryption, duplicate names, descriptors, comments, extra fields, symlinks or overlapping entries. Verify the central directory, local headers, lengths and CRCs. Use only the exact ASCII paths specified below. Stream media in bounded chunks.
2. Require `manifest.json` and `proofs.json` at the root, each at most 1 MiB. Use UTF-8 [JCS](https://www.rfc-editor.org/rfc/rfc8785) without BOM or trailing newline. Reject duplicate keys, lone surrogates and numbers outside the safe integer range. Stored SHA-256 digests are lowercase hexadecimal.
3. Read sides A and B in order. A track has a recording ID, title, source PCM digest, frame count, sample rate and credits. The source is signed 16-bit little-endian interleaved stereo PCM at 48 kHz. Durations are positive. Each side may use up to 900, 1,800 or 2,700 seconds according to the single capacity selected. Check the exact frame sum before rounding. Fill unused time with silence. At a turn subtract the current frame position from the capacity in frames.
4. Flatten both sides in playback order. Require one mapping per occurrence, matching recording ID, audible frames and rate. Reuse an ID only for the same recording and mapping. Resolve each unique recording at `audio/{recordingId}.flac` or `audio/{recordingId}.opus` according to the single codec. Verify the encoded bytes, channel count, rate and decoded length. For [FLAC](https://www.rfc-editor.org/rfc/rfc9639), also verify the decoded PCM digest. For [Ogg Opus](https://www.rfc-editor.org/rfc/rfc7845), exclude pre-skip and end padding. The publisher attests the source mapping for lossy audio.
5. **portable-alpha1** · The optional design lists unique roles, accessible descriptions and digests for static PNGs under `art/{role}.png`. Use the [v0.1 image limits](https://dottape.dev/spec/v0.1/). Reject extra entries and missing assets.
6. For Opus and FLAC, `portable-alpha2` requires the entire [v0.1 illustrated design](https://dottape.dev/spec/v0.1/) in `editorial.design`. The same validation and display rules apply to the cover, back, spine, labels, full faces, spindle openings and ordered booklet pages. Include every referenced PNG under `artwork/`. Allow 1–32 images. A page may link to a zero-based track occurrence in the specified side’s `tracks`. Preserve line breaks and descriptions. For example, `{"side":"B","index":0}` links to the first track on B. The edition signature covers the design and image hashes. Reject extra files, dangling references and profile mismatches. Studio uses alpha2 for illustrated tapes and alpha1 for audio alone with either codec. Older players may reject alpha2.

## Verify the edition

Hash the canonical `editorial` object to obtain `editionDigest`. Hash the canonical `representation` object, including that digest, to obtain `representationDigest`. The identifiers exclude signatures and delivery data. Use the same verified edition and listener for resume. Changing the master requires a new edition.

The [proof schema](https://dottape.dev/schemas/v0.2/proofs.schema.json) defines the envelope. Each Ed25519 signature covers the UTF-8 string `DotTape/{purpose}/v0.2`, one LF and 32 raw digest bytes. Use standard padded Base64 for raw public keys and signatures.

- For `edition` and `representation`, use the corresponding digest and the publisher key. The publisher key must match a separately trusted key before attributing the edition to that publisher.
- For `authorship`, hash the canonical object containing `editionDigest`, `partyId` and `contributionIds`. Include all and only that party’s unique contribution IDs sorted in ASCII order. Match the key committed in the edition. Report missing attestations as incomplete. Reject duplicated, unknown or invalid ones.
- An optional detached `delivery` proof signs the digest of a canonical record containing `archiveDigest` of the exact ZIP bytes, `bytes` and `representationDigest`. Its absence leaves delivery unverified. A copy certificate, wallet, dedication and playback history stay outside the file.

## Use and review

Permissions in these local tests are illustrative. Each credit has a unique ID, a party, role, work and permitted uses. Check every credit for each intended use. An empty or incomplete permission blocks that use for the entire download. A complete inventory, image rights, scope and evidence still require independent review under [RFC 0006](https://dottape.dev/rfc/0006/). Embedded keys alone cannot establish identity or legal authority.

**Tidal Hours** has three 15-minute movements on each side. The two archives share one edition and five illustrations. Compare the reconstructed hashes and verify both representations. Swapping the final tracks, truncating a frame or changing the cover must fail. A one-frame overrun fails even when the display reads 45:00.

This experiment leaves multi-rate conversion, extensions, access services and certificate issuance to the [six proposals](https://dottape.dev/open-questions/). [Report a compatibility case](https://community.dottape.dev/p/12).
