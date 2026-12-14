# Governance

## Established direction

DotTape is an independent project developing an open standard for public review. Its subject is the portable `.tape` format. A downstream player's behavior, a commercial agreement or the choice of documentation host cannot decide what counts as a conforming tape.

The versioned Markdown specification is the canonical text. The website renders it. A draft can change and carries no promise of interoperability with a future release. An example demonstrates an interpretation and cannot introduce a requirement on its own.

## Stewardship of the federation

The protocol is intended to support independently operated nodes. DotTape is responsible for maintaining the shared federation registry. A node operator runs a service. An artist or curator authors an edition. Holding one of these roles does not confer the others.

The registry is a coordination mechanism. A listing cannot grant permission to distribute a recording or certify the artistic provenance of an edition. The decision register records project decisions separately. No registry service is running as part of this documentation site.

DotTape’s stewardship includes protecting discovery from the loss of a single node. RFC 0002 proposes distributing verifiable registry records and requiring independent operators to demonstrate complete retrieval. The review process still needs to establish who can change a record, who repairs lost replicas, how to resolve competing claims and how to appeal a suspension.

## Proposed review process

Artists, curators and listeners bring different kinds of evidence to a review. A musician might explain why the last note needs to hang in the air. A listener might notice that a player cuts it short. Both observations can help an implementer understand what a rule needs to preserve.

The following process is a proposal for discussion. Maintainer appointments, voting rules, dispute resolution and release authority remain open.

1. **Describe the problem.** A contributor writes a request for comments (RFC) for a change that could affect readers, writers or the meaning of existing tapes. Include a small example, alternatives, compatibility concerns and effects on privacy, accessibility and rights.
2. **Test the interpretation.** Invite creators and implementers to work through the example independently. Record disagreements. For a proposed rule, include the expected result for a passing case and a failing case.
3. **Record the decision.** An architecture decision record (ADR) explains the chosen direction, alternatives and consequences. Mark proposals clearly. Record who approved a decision, when and on what evidence. Leave unresolved questions visible.
4. **Update the draft.** Change the canonical text, examples and fixtures together. Keep earlier decisions available when a later one supersedes them. A separate release decision identifies the exact version readers can target.

A spelling correction can go straight to editorial review. A change to whether a pause counts toward side capacity needs a proposal, even if the edit is one word.

## Licensing remains open

Code and specification text need separate licensing decisions. Apache-2.0 for code and CC BY 4.0 for the specification are candidates only. This page grants no license. Contribution terms also remain open.

Music, artwork, performances and liner notes have their own permissions. A project license cannot grant rights to third-party material. Use invented examples without real personal data while drafting.
