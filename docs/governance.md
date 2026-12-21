# Governance

## Established direction

DotTape is an independent project developing an open standard for public review. Its subject is the portable `.tape` format. A downstream player's behavior, a commercial agreement or the choice of documentation host cannot decide what counts as a conforming tape.

The versioned Markdown specification is the canonical text. The website renders it. A draft can change and carries no promise of interoperability with a future release. An example demonstrates an interpretation and cannot introduce a requirement on its own.

## Stewardship of the federation

The protocol is intended to support independently operated nodes. DotTape is responsible for maintaining the shared federation registry. A node operator runs a service. An artist or curator authors an edition. Holding one of these roles does not confer the others.

The registry is a coordination mechanism. A listing cannot grant permission to distribute a recording or certify the artistic provenance of an edition. The decision register records project decisions separately. The [public registry pilot](/rfc/0002/) covers three demo files only.

## Who decides and who gets paid?

The publisher chooses one sales node per edition and accepts a specific version of its terms. The artist sets the price of the music. The sales node accounts for a single fee and pays any replica shares from it. The buyer can choose where to download. That choice never changes who earns what. See the [worked sale and fee split](/rfc/0002/) and the [decision register](/decisions/).

DotTape’s own node is free. Maintaining the registry gives it no share of other nodes’ sales. Unstream runs a public demo node alongside its player. Like any operator, it would have to demonstrate independent access. A deployment alone cannot establish that an edition is federated.

## Proposed checks for an edition

Before listing an edition as federated, check the permissions for every asset and proposed host. For a [private delivery](/rfc/0003/), obtain the sender’s approval before adding a new operator. Keep personal records outside the public directory.

```mermaid
%% Fig. 14 · Before listing a federated edition
%% Check permissions first. Only two independently tested delivery paths qualify an edition for federated status.
flowchart TD
  focus["All hosts authorized?"] -->|No| stop["Do not copy"]
  focus -->|Yes| test["Test each node alone"]
  test --> check["Both paths work?"]
  check -->|No| pending["Pending"]
  check -->|Yes| ready["Federated"]
```

If one verified node fails, mark availability as degraded and test the replacement before restoring full status. A backup with the same operator cannot prove independence.

For a disputed charge, the sales node should reconcile the sale ID, accepted terms, split and refunds privately. For a [rights claim](/rfc/0006/), suspend affected uses while reviewing the evidence. Record the reasons, notify the parties and offer review by someone outside the dispute. The appeals process and final authority remain open.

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

The code in the separate [TapeKit and Account Kit repositories](/listen/#tapekit) is licensed under Apache-2.0. That license applies to those repositories only.

Music, artwork, performances and liner notes have their own permissions. A project license cannot grant rights to third-party material. Use invented examples without real personal data while drafting.

## Review of v0.2

Each RFC has a public discussion on [Openheard](https://community.dottape.dev/). Describe the change you want and how to test it. You can vote for or against a proposal, change your vote or withdraw it. Only a documented decision can change the specification.

Before adopting a rule, record the example, the recommended answer, objections and the result of an independent test. For [registry succession](/rfc/0011/), name the trustees in advance and rehearse a contested handover. For [private withdrawal](/rfc/0010/), report outstanding replicas without publishing recipient details. A comment or vote alone cannot change a signed edition.

[Review of v0.2](/open-questions/). [Browse discussions](https://community.dottape.dev/).

## DotTape Network

The proposed [peer network](/rfc/0013/) would let a volunteer pause sharing or leave at any time. Operators would still be responsible for authorized delivery. [An independent reviewer](/rfc/0018/) would decide contested DotTracks claims. This review cannot change artist rights, a sales agreement or ownership of a certified copy.
