# RFC 0007 · One edition, two encodings

**v0.2 proposal for discussion.** A listener pauses copy 17 in Opus and reopens it in FLAC. Resume at the same point only after verifying the link between the two recordings. [v0.1](/rfc/0004/) still hashes the entire manifest.

## What stays the same?

| Identifier | Input |
| --- | --- |
| `editionDigest` | SHA-256(JCS(editorial)) |
| `representationDigest` | SHA-256(JCS({editionDigest, codec, tracks})) |
| `archiveDigest` | SHA-256(ZIP) |
| `copyId` | (issuer, editionDigest, serial) |

Use UTF-8 for [JCS](https://www.rfc-editor.org/rfc/rfc8785) and lowercase hexadecimal for stored digests. The editorial object commits to the ordered sides, [timeline](/rfc/0008/), recording IDs and SHA-256 of each source master, credits, artwork hashes and edition terms. Exclude encodings, delivery locations, proofs, personal data about listeners and the digest itself. Keep source masters private if required.

For each encoding, list tracks in playback order, including intros and repeated uses. Bind each `recordingId` to `audioDigest` (encoded bytes), audible `frames` and `sampleRate`. Verify every hash, reference and time boundary. Sign with Ed25519 over `DotTape/edition/v0.2\n` or `DotTape/representation/v0.2\n` respectively followed by the corresponding 32 raw digest bytes. Each prefix ends in one LF. Check the edition signer and the publisher’s authority separately. A signature attests to the mapping. It cannot prove how audio was encoded.

## Copy 17

Repacking changes only the archive hash when the contents are identical. A signed delivery record outside the ZIP binds that hash, byte count and representation digest. A copy certificate binds its issuer, edition, serial and authorized representations. An optional token reference includes network, contract and token ID. Transfer preserves the serial. Downloads, backups, invitations and replicas issue no copies.

Keep progress private per listener and verified edition. Reject substitution by title or recording ID alone. A remaster, changed sequence or changed edition terms requires a fresh edition.

```mermaid
%% Fig. 28 · Resume copy 17
%% Opus and FLAC must both match the certified edition before a listener can resume at the saved position.
flowchart TD
  focus["Copy 17"] --> a["Opus"]
  focus --> b["FLAC"]
  a --> c["Edition verified"]
  b --> c
  c --> d["Resume"]
```

**Recommendation for review.** Accept spelling fixes through a [signed correction](/rfc/0009/) and preserve the original credit history. Require a new edition for a change of author.

[Discuss the six proposals on GitHub](https://github.com/dottape/dottape.dev/issues/1).
