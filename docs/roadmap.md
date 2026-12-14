# Roadmap

M0 through M2 cover approved local work. The experimental file profile and browser reader give independent implementers a common test case. Further milestones are proposals. Public release and deployment require separate decisions.

## M0 · Documentation foundation

Prepare a standalone v0.1 draft, manifesto, design principles, terminology, domain model and governance proposal. Record decisions and open questions. Render the canonical text and one example with two timing cases on a static documentation site.

**Exit check** — A locked local installation can check the draft and fixtures, build the site and follow its internal links. The output is suitable for a separate hosting review. M0 authorizes no release or deployment.

## M1 · Define the experimental file

The v0.1 specification defines a `self-contained` profile and an experimental `illustrated` profile. A C30, C60 or C90 gives each side 15, 30 or 45 minutes respectively. Check the two sides separately. Each track and spoken introduction references a local WAV file. Silence occupies time without a recording. The edition digest covers the sequence, credits, policy and media commitments, including the design when present.

**Exit check** — Parse the *Harbour Lights* archive against the written rules. Reproduce its digest and author signatures. Accept an exact fit and reject an overrun of one millisecond even when the other side has room.

## M2 · Inspect and validate a file

The Playground opens the example or a local `.tape` file. It checks the archive, timing, audio and any author signatures. Inspect the manifest and credits without starting playback. An optional audio preview helps test the sequence, deliberate pauses and the turn between sides. The full listening experience belongs in a separate application.

**Exit check** — Pause a C60 at 10:00 on A. Reopen it there, turn to B at 20:00 and turn back to A at 10:00. Test fast-forward, rewind, backwards audio and a single automatic turn at the physical end as distinct actions. Inspect an illustrated edition with audio paused. Check the artwork, image descriptions, page order and track references. Reject a damaged file without playing it. Reopen the original example. No account, upload, registry or blockchain is needed.

## Proposed review · Cross-platform playback

Android, Apple devices, desktop and a WebAssembly player on the web are required targets. RFC 0005 proposes common test files for FLAC and Ogg Opus. Compare timing, winding, reverse playback and integrity across native and WebAssembly decoders. Keep application development downstream.

**Exit check** — Record device and browser results for both representations, including interruption, side changes and long editions. Verify that memory use stays bounded before raising the experimental archive limit. Resolve how each encoding is bound to the signed edition.

## Proposed review · Independent readers and network services

Ask artists and curators to compare the same sequence in independent players. Review accessible playback, timing precision, private export, other codecs and referenced media. Decide whether a machine-readable schema adds value.

Review RFC 0002 with independent operators. For each node in turn, disconnect it and start a fresh reader with only an edition identifier and valid access. Verify discovery, the full manifest and every required asset. Include a registry read node in the exercise. Demonstrate repair and retest after a change of host. The M0 fixture models this locally. Operating services requires a separate decision.

Review RFC 0003 using a co-authored edition, a certified copy and a guest grant. Compare decisions before and after transfer, on two replicas and with stale evidence. Resolve the tradeoff between immediate revocation and offline playback before promising either.

Use the Harbour Lights package from RFC 0004 to compare independently calculated digests and author signatures. Evaluate duplicate issuance, metadata substitution and network failure locally. A network trial under ADR 0003 is a separate approval gate.

**Exit check** — Document the supported profiles, failure behavior and independent tests that distinguish them. Keep experimental features isolated.

## DotTape Studio · Create a .tape file

Studio is a proposed authoring tool for independent artists and curators. The goal is to take a concept album or mixtape from a first sequence to a portable `.tape` file without editing a manifest by hand.

The proposed prototype follows the timing and packaging decisions in M1 and M2.

1. **Arrange both sides.** Choose C30, C60 or C90. Place whole recordings, spoken introductions and pauses on the two sides. Show the remaining time on each side as the creator chooses where to turn the tape.
2. **Design the tape.** Compose the cover, spine, back and labels for both sides. Preview the unfolded J-card and describe each image.
3. **Edit the booklet.** Arrange artwork, liner notes, credits and acknowledgements. Link lyrics to the track they accompany. Review attribution and permissions for each contribution.
4. **Validate and export.** Flag missing assets, time overruns and private material before saving the `.tape` file locally. Keep publication and NFT certification separate from export.

**Exit check** — An artist exports a concept album and a curator exports a mixtape. An independent reader preserves the side boundaries, sequence, pauses, credits and any design without access to Studio. A screen reader can follow the booklet in order.

## M3 · Consider an interoperable release

Propose a conformance suite and test with independent tools. Review the compatibility policy, governance, license choices and release authority. SDKs and a CLI remain possible ways to exercise the specification.

**Exit check** — Record an explicit release decision with reproducible evidence, known limitations and a migration policy. Publication requires separate authorization.
