# Roadmap

Follow the [DotTape roadmap](https://community.dottape.dev/roadmap?board=dottape) to see what has shipped, what is being tested and what is planned for the format, Studio and Playground.

The [v0.2 working draft](/spec/v0.2/) is ready for [community review](/open-questions/). Milestones M0–M2 document the earlier v0.1 work on WAV tapes and the browser reader. Public release and deployment require separate decisions.

## Developer portal · 21 December 2026

The [developer portal](https://developers.dottape.dev/) offers public [kit guides](https://developers.dottape.dev/guides/) and an [API playground](https://developers.dottape.dev/playground/) generated from OpenAPI. Sign in with your .tape account to [register an app](https://developers.dottape.dev/apps/). The sandbox is available immediately to you and the testers you add. Production access requires manual review.

**Data and permissions** — Before granting access, you can see why the app needs the data and who will receive it. You can share just an ID specific to the app and environment, add your alias if requested, or decline. Access is read-only. Apps cannot edit data or publish on your behalf. You can revoke access at any time under Connected apps.

Follow the [developer portal discussion](https://community.dottape.dev/p/61) or read the [DotTape changelog](/changelog/).

## Open Analytics · 20 December 2026

With your permission, Studio reports successful exports and Playground reports validation results. You can inspect and clear the [local transmission log](/privacy/). The main listening measure in [Open Analytics](/open-analytics/) is completed tapes. Unstream Web counts public and private tapes together without identifying them. Each playable side must end naturally with at least 90% coverage. Reporting is optional and independent of the file format.

**Next checks** — Verify the first eligible daily estimates against the minimum of ten samples per group. Check the daily membership figures from Openheard and investigate gaps in browser measurements. Offline activity can remain unobserved. Follow releases in the [Community changelog](https://community.dottape.dev/changelog).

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

Test the [DotTape-only launch option](/rfc/0002/) for private deliveries. Keep the original locally, warn about outages and require explicit consent before upload. Obtain fresh approval before copying to another operator. To test federation, disconnect each node in turn, including a registry reader. With only an edition ID and valid permission, verify independent discovery, key access and recovery of the complete edition. Retest after repair. Local simulations do not establish live availability.

Test the [node fee](/glossary/#term-node-fee) with two reports of one sale. Download from another [replica](/glossary/#term-replica) without changing the agreed split. After a partial refund, check only the difference against the original percentage and retain private evidence for dispute review.

Use [RFC 0003](/rfc/0003/) to test a co-authored edition, a guest grant and a transfer. Check that the dedication stays with the original recipient and the buyer receives no listening history or old grants. Reject stale evidence and expire holder-bound offline permits within 24 hours of issue or sooner if the underlying permission ends.

Use the Harbour Lights package from [RFC 0004](/rfc/0004/) to compare independently calculated digests and author signatures. Evaluate duplicate issuance, metadata substitution and network failure locally. A network trial under [ADR 0003](/adr/0003/) is a separate approval gate.

**Exit check** — Document the supported profiles, failure behavior and independent tests that distinguish them. Keep experimental features isolated.

## DotTape Network · Proposed pilot

A listener can help keep a rare edition available from a home computer. The pilot has no launch date. It leaves local playback, the file format and the responsibilities of [federated nodes](/rfc/0002/) unchanged.

```mermaid
%% Fig. 20 · From a desktop trial to a public review
%% Test public files on desktop first. Verify delivery before comparing a mobile trial and a points simulation. Both feed an independent review.
flowchart TD
  rights["Sharing rights"] --> focus["Desktop trial"]
  focus --> proof["Verify delivery"]
  proof --> mobile["Mobile tests"]
  proof --> credits["Simulate DTK"]
  mobile --> review["Public review"]
  credits --> review
```

| Stage | Evidence to bring to review |
| --- | --- |
| 1 · Desktop | On Windows, macOS and Linux, offer [three slots](/rfc/0014/) and start with [cleared public files](/rfc/0017/). Test pause, exit, withdrawal and refusal of a fourth archive. Measure disk use and upload against the chosen limits. |
| 2 · Recovery | Disconnect a [peer](/rfc/0013/) halfway through a transfer. Recover only missing blocks, compare the complete digest and record fallback bytes. Repeat without any peers. Reject altered blocks and repeated [receipts](/rfc/0016/). |
| 3 · Devices | Try Android on unmetered Wi-Fi while charging, iOS during active use and browsers with the page open. Measure battery and traffic. Suspend each app and confirm that the network can lose that peer. Evaluate a NAS later. |
| 4 · Points | Simulate [DotTracks](/rfc/0015/) across several devices. Compare rare and ordinary tapes, check duplicate claims and publish aggregate results in [Open Finance](/open-finance/). No spendable balance. |

**Before any public test network**, review rights, privacy, abuse controls, costs and funding under [RFC 0018](/rfc/0018/). Publish the observations and unresolved objections. Any future token trial on Base Sepolia needs a separate decision. A peer can help without a wallet.

## DotTape Studio · Create a .tape file

[Studio](https://studio.dottape.dev/) lets you arrange an album or mixtape and export a portable v0.2 `.tape` file in your browser without an account.

**Private projects · Pilot.** With an optional .tape account, you can save creator profiles and reopen drafts on other devices. Studio asks for confirmation before transferring attached originals. An assistant connected through MCP needs separate permission to list projects, read plans or create new ones. It cannot access the originals or edit existing projects. See [Studio privacy](/privacy/). Connect a compatible assistant to `https://api.dottape.dev/mcp`.

**DotTape Publishing · Pending release.** The creator will review the credits and permissions, then prepare Opus and FLAC files of the same edition. Download and streaming permissions are separate. A reviewer must check each file and its authorization for each node. Neither export nor assistant access publishes a tape.

1. **Arrange both sides.** Choose C30, C60 or C90. Place whole recordings, spoken introductions and pauses on the two sides. Show the remaining time on each side as the creator chooses where to turn the tape.
2. **Design the tape.** Compose the cover, spine, back and labels for both sides. Preview the unfolded J-card and describe each image.
3. **Edit the booklet.** Arrange artwork, liner notes, credits and acknowledgements. Link lyrics to the track they accompany. Review attribution and permissions for each contribution.
4. **Validate and export.** Flag missing assets, time overruns and private material before saving the `.tape` file locally. Keep publication and NFT certification separate from export.

**Exit check** — An artist exports a concept album and a curator exports a mixtape. An independent reader preserves the side boundaries, sequence, pauses, credits and any design without access to Studio. A screen reader can follow the booklet in order.

## M3 · Consider an interoperable release

Propose a conformance suite and test with independent tools. Review the compatibility policy, governance, license choices and release authority. Use the [TapeKit readers](/listen/#tapekit) to compare the same local file across platforms.

**Exit check** — Record an explicit release decision with reproducible evidence, known limitations and a migration policy. Publication requires separate authorization.

## Review of v0.2

First compare [edition proofs](/rfc/0007/) and [exact side lengths](/rfc/0008/) across two readers. Next test an illustrated C90 on real devices, an omitted permission and a private recovery with a node offline. Publish the outcomes and [compatibility limits](/rfc/0012/) before selecting a release profile.

[Review of v0.2](/open-questions/). [Browse discussions](https://community.dottape.dev/).
