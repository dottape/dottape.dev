# Open questions

Each question identifies evidence that could change the draft. The order reflects dependencies between decisions.

## Review of v0.2

[Read the current v0.2 draft](/spec/v0.2/).

The [core approved for prototyping](/decisions/) gives the community a starting point for testing these six proposals. [Browse discussions](https://community.dottape.dev/).

- [RFC 0007 · Edition identity](/rfc/0007/)
- [RFC 0008 · Exact duration](/rfc/0008/)
- [RFC 0009 · Authorship](/rfc/0009/)
- [RFC 0010 · Private delivery](/rfc/0010/)
- [RFC 0011 · Continuity](/rfc/0011/)
- [RFC 0012 · Compatibility](/rfc/0012/)

## DotTape Network

Should a third slot always be reserved for a rare tape? Start with a voluntary suggestion. Compare how often people accept it, how many editions gain a second source and how many downloads still need help from a node. Read the [pilot roadmap](/roadmap/) and discuss each proposal on its own page.

- [RFC 0013 · Peer delivery](/rfc/0013/)
- [RFC 0014 · Three slots](/rfc/0014/)
- [RFC 0015 · DotTracks](/rfc/0015/)
- [RFC 0016 · Service verification](/rfc/0016/)
- [RFC 0017 · Peer privacy](/rfc/0017/)
- [RFC 0018 · Network governance](/rfc/0018/)

## What survives a change of player?

Ask an artist to identify a theme that returns across the two sides of a concept album. Ask a curator to mark the moment a listener should recognise a returning voice on a mixtape. Play both tapes through two different interfaces, including one without artwork. Can listeners follow the connection? Which cues came from the sequence, the credits, a spoken introduction or the pause between sides?

## What makes a tape the same edition?

[RFC 0006](/rfc/0006/) proposes one edition for signed FLAC and Opus versions of the same recording and a new edition for a remaster. What evidence should link each encoding to the recording? Could a signed correction to a credit preserve the edition? Compare a corrected J-card and a repackaged copy.

## How should time and compatibility work?

How can a listener with limited dexterity wind the tape accurately without direct seeking? Compare press-and-hold and toggle controls with keyboard and assistive technology users. Test whether they can stop at the same point after a turn, including on blank tape.

The experimental reader rejects unknown fields and unsupported versions. Should a future profile allow a reader to skip an unknown annotation? How would it distinguish that annotation from a required extension? Try an old reader against a new optional credit and a new transition that changes timing. Consider whether JSON Schema 2020-12 would help with structure and which constraints need separate checks.

## How will federated editions survive node loss?

DT-07 requires independent access after a node fails. The [DotTape-only launch option](/rfc/0002/) for private deliveries cannot provide it. Who verifies independent storage, discovery, permissions and key access before a delivery qualifies as federated? Which records should DotTape retain? How long may a reader trust cached evidence during an outage, and how should it handle withdrawals and repairs?

## How can operators resolve a disputed fee?

The [publisher](/glossary/#term-publisher) accepts one fee for the chosen [sales node](/glossary/#term-sales-node). What private evidence should each operator retain to show the agreed revision and split, detect duplicate sales and verify a partial refund? Who settles a dispute if the records disagree, and how long should that evidence be kept?

## Which bytes can travel?

Compare the experimental ZIP32 STORE archive with playlist formats and existing publication packages before a stable release. Check extension collisions and the IANA media type registry before proposing a name. Test offline guarantees, supported media types, resource replacement and accessibility of artwork, text and spoken material. ADR 0002 gives the profile alternatives.

## What can a reader safely open?

Define a threat model for a tape from an unknown sender. Test the draft’s archive limits and path rules against hostile files. Before adding richer media or references, review active content in notes, remote redirects and network consent. Require a review of which local data might leave the device. Sketch an export that removes a recipient's name, private text and any identifying artwork or metadata.

## What does a listener have permission to do?

Distinguish preview, streaming, download, use in a mix, redistribution, transfer and derivative use. Test a track whose beat, sample and performance have different rightsholders. How does a reader display missing evidence or conflicting terms? Determine how to retain attribution and collective rights information without claiming automatic clearance.

## What would verification prove?

RFC 0003 needs a trust model for authors, issuers and grant authorities. Who validates a contributor’s identity and authority over a particular recording? How are missing contributors, conflicting attestations, duplicate tokens, custody, lost keys and disputed transfers resolved? How should a certified copy bind the experimental edition digest to trusted ledger state, finality and revocation?

Under [RFC 0003](/rfc/0003/), offline permits tied to the holder last at most 24 hours from issue and end sooner if the underlying permission expires. Immediate revocation requires online checks. How should disconnected nodes enforce a shared playback limit? How can they prove that a private invitation was redeemed once and that deletion reached every backup without exposing the recipient or listening history?

## Who can stabilize the draft?

Resolve contribution terms, separate code and text licenses, decision authority, appeals and publication procedure. Define the independent implementation evidence needed for a stable release.
