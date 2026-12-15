# Decision register

**15 December 2026.** [v0.2](/spec/v0.2/) supersedes [v0.1](/spec/v0.1/) as the working draft. Approval of the prototype core leaves [six proposals](/open-questions/) open for community review.

Snapshot for M1 and M2, 14 December 2026. **Approved** means the project owner selected this direction. **Proposed** means reviewers can still replace it. **Open** means there is no selection. A draft requirement can express an approved principle while its encoding remains open.

## Approved direction

| Area | Decision | Scope |
| --- | --- | --- |
| Cultural purpose | Help artists and curators choose what is essential to a story and give listeners time to decide what deserves their attention | Two finite sides and a turning point encourage deliberate listening. Neither a storyline nor a visual cassette is required |
| Visual authorship | Give creators space to design the tape and tell part of the story through artwork and an ordered booklet | The design travels with the edition. Private dedications stay separate |
| Cassette lengths | The creator chooses C30, C60 or C90 and composes the turn between sides | Each side holds 15, 30 or 45 minutes respectively. Tracks fit in full on one side. Spare time stays on that side |
| Listening position | Resume at one position on the tape. Turning it preserves the physical position | Fast-forward and rewind are the only navigation controls. Backwards audio and optional automatic side changes serve different purposes |
| Independence | Define a portable digital cassette with two finite sides and preserved sequence | No particular player, account provider, payment rail or ledger is required to read the sequence |
| Playback targets | Support Android, Apple devices, desktop and a WebAssembly player on the web | A shared conformance suite should test the same tapes across platforms. The application stays downstream |
| Compression direction | Keep ZIP STORE and pursue lossless FLAC and compact Opus representations | RFC 0005 proposes the encoding and verification details. Experimental v0.1 remains PCM WAV only |
| Certified ownership | Use an NFT to establish ownership of an individual certified copy and bind evidence of authorship and playback permissions | Verify who authored the material, who holds the copy and who may play it under which conditions separately |
| Federation | Support independent nodes with DotTape as registry custodian. Losing any one node must leave the complete published edition reachable | DT-07 covers federated publication. Standalone tapes can still circulate directly |
| Unstream | Include an optional public demo node alongside the existing player | The two demo nodes share Cloudflare. The format requires neither the node nor the player |
| Node pricing | The publisher chooses one sales node and one fee for each edition. DotTape is free | The sales node pays the replicas from its fee under prior agreements. The download source never changes the split |
| Authorship | Support original releases and curated mixes, retain credits, distinguish editions from copies and protect private dedications | A dedication stays with its original recipient after transfer. Listening history and grants never pass to the buyer |
| Private copies | Local until an explicit invitation. No public listing or automatic NFT. Federated delivery needs two independent authorized nodes with encrypted content | At launch, DotTape only requires explicit consent after an availability warning and a local original. Authorize a second operator before copying |
| Personal invitations | One recipient, one use, seven days. Private listening by default. Separate permission for download or further sharing | Recover from an authorized device or personal recovery code. Otherwise a new invitation requires the sender to retain the files and authority |
| Publication | Give revisions of published content a new edition identity | Identifier syntax and the test for an editorial change remain open |
| Documentation | Keep the versioned specification in standalone Markdown and build the public site from that source | ADR 0001 records the M0 tooling and the static hosting target |
| Scope | Define the experimental v0.1 file and implement a browser parser and validator with an optional audio preview | Public release, deployment and DNS changes require separate authorization |

## Experimental choices for v0.1

The approved scope covers a local proof of concept. These choices remain subject to review before a stable release.

- **ADR 0002** selects a self-contained ZIP32 STORE archive with a JSON manifest and PCM WAV recordings. Referenced media remain a proposal.
- **Illustrated edition** adds an experimental `illustrated` profile alongside the existing `self-contained` profile. A cover, optional spine, back, side labels and booklet use local artwork and readable text. The precise encoding remains experimental.
- **Cassette faces** use `design.faceTypes` so artists can choose a complete face or an upper label independently on each side. Existing image IDs and the J-card keep their roles. Earlier readers that reject unknown fields need an update to open editions that declare these types.
- **Spindle openings** travel with the edition in original image coordinates. Each side declares its own openings so readers can preserve the printed artwork and reveal the mechanism only when mounted.
- **RFC 0001** describes the integer millisecond limits, rounding and physical position model. The Playground stores progress locally by edition digest and turns once per activation of auto-reverse.
- **RFC 0004** supplies the edition digest, SHA-256 media commitments and optional Ed25519 signatures. The Playground can verify signatures against the included keys. It cannot authenticate the people behind those keys or establish listening rights.

## Proposed or open

- **ADR 0003, proposed** compares NEAR and Base for initial project-funded minting. The prototype uses Base Sepolia for certificate examples. Wallet sign-in and linking are paused on DotTape. Base Mainnet remains a candidate. Production adoption, issuance and deployment require separate decisions.
- **RFC 0002, proposed** maps edition identifiers to independent authorized replicas and makes registry records readable through multiple nodes. The record structure, replication strategy and operational policy remain open. The DotTape pilot uses a private R2 bucket behind the Worker at `tapes.dottape.dev`. Other nodes choose their own hosts and storage.
- **RFC 0003, proposed** separates signed contributions, NFT holder evidence and playback grants. The proposed modes, transfer rules, expiry windows and technical mechanisms are open for review. No blockchain has been selected.
- **RFC 0004, proposed** extends the local file with external issuer bindings, copy serials and NFT metadata. The sample certificate is simulated.
- **Open** questions include schema technology, required features, compatibility guarantees, key trust, serials, governance and licenses. No SDK language or format extension registry has been selected.

## How to read the records

An RFC asks for review of a specific change. An ADR records a choice, its status and its consequences. An accepted tooling decision has no authority over the format. Only the versioned specification defines draft requirements. If an example conflicts with a rule, report the discrepancy and review the example before changing the rule.

## Review of v0.2

**15 December 2026 · Approved for prototypes by the project owner.** Implement the [portable-alpha1 core](/spec/v0.2/) with exact 48 kHz stereo frame counts, ZIP32 STORE and one mapping per track occurrence in FLAC or Ogg Opus. Use separate SHA-256 digests for the edition, representation and delivered archive. Keep the Ed25519 proofs and optional detached delivery record. This lets two encodings share an edition while a damaged file fails verification. Current v0.1 playback stays unchanged.

**Illustrated audio · prototype.** Keep the complete v0.1 design independent of the codec. The [portable-alpha2 profile](/spec/v0.2/) signs the same design object, including booklet text and track links. A distinct profile lets older readers reject it explicitly. Alpha1 files keep their original role lists and digests. Compatibility with external players remains open.

[Studio](https://studio.dottape.dev/) creates only v0.2 tapes locally. Use compact Ogg Opus by default where supported and lossless FLAC otherwise. Creators can also select FLAC directly. WAV remains an input format. Creation stays separate from publication and artist profiles.

**Evidence and limits.** A separate local FFmpeg decode of each *Tidal Hours* encoding yielded 45 minutes per side. Tests reject a one-frame overrun, reordered media, altered artwork and invalid signatures. A Chromium Studio export from six canonical WAV masters produced 109,111,857 bytes of Ogg Opus and metadata. All six source digests matched and the archive passed the independent decode. Other players still need testing. The [community feedback](/governance/) is advisory. No release vote or external consensus is claimed.

The working proposal separates edition, encoding, ZIP and copy. Time follows the source frames. One author can attest to several roles. Permissions are checked per use. The 2 GiB trial limit, correction rules and recovery quorum remain open. The Playground keeps local progress in the browser by default. Guest mode forgets it on reload.

[Review of v0.2](/open-questions/). [Browse discussions](https://community.dottape.dev/).

## DotTape Network

**15 December 2026 · Proposed.** RFCs 0013–0018 describe a voluntary [desktop pilot](/roadmap/). The trial would measure recovery with three storage slots per device. A separate [DotTracks simulation](/rfc/0015/) would apply one daily ceiling per account. The transport, evidence window, rarity threshold and rates remain open. No peer service or token has been activated.

## Operator registry trial

**15 December 2026 · Public demo pilot.** [The persistent registry](/rfc/0002/) covers three public v0.1 demo files at `tapes.dottape.dev` and `tapes.unstream.app`. Check `GET /api/registry/v1/catalog` on `dottape.dev` for current status. Separate buckets on Cloudflare leave a shared dependency. The operator proves control of an exact origin. The registry checks the node’s health, then verifies each archive separately. Embedding the player requires separate approval. This trial includes no client relays. [Network](https://network.dottape.dev/) shows automatic lease renewal after a fresh domain challenge and full file checks. The [catalog](https://registry.dottape.dev/) lists the approved replicas. [Open Analytics Live](/open-analytics/) publishes separate exact totals from the first complete download and first opt-in play. Local copies qualify only after an exact on-device match with an approved public archive. Only explicit track credits linked to approved public profiles qualify for author totals.

Node applications use private review. Registration alone never lists an edition or authorizes distribution.
