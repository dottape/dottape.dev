# Open questions

Each question identifies evidence that could change the draft. The order reflects dependencies between decisions.

## What survives a change of player?

Ask an artist to identify a theme that returns across the two sides of a concept album. Ask a curator to mark the moment a listener should recognise a returning voice on a mixtape. Play both tapes through two different interfaces, including one without artwork. Can listeners follow the connection? Which cues came from the sequence, the credits, a spoken introduction or the pause between sides?

## What makes a tape the same edition?

Does correcting a credit create a revision? Can a different encoding of the same recording preserve identity? Compare a corrected J-card, a remaster and a repackaged copy. Record which identifiers and provenance links a reader should retain. Keep the identity of a work distinct from a particular recording.

## How should time and compatibility work?

How can a listener with limited dexterity wind the tape accurately without direct seeking? Compare press-and-hold and toggle controls with keyboard and assistive technology users. Test whether they can stop at the same point after a turn, including on blank tape.

The experimental reader rejects unknown fields and unsupported versions. Should a future profile allow a reader to skip an unknown annotation? How would it distinguish that annotation from a required extension? Try an old reader against a new optional credit and a new transition that changes timing. Consider whether JSON Schema 2020-12 would help with structure and which constraints need separate checks.

## How will federated editions survive node loss?

DT-07 sets the outcome. RFC 0002 proposes one design. Which edition and node records should DotTape retain? Who verifies that two replicas have independent storage, discovery and access paths? How long may a reader use a cached record, and how quickly must a failed replica be replaced? Set limits for retries and interrupted playback. Decide how to honor a withdrawal during a network partition without making one permissions service indispensable.

## Which bytes can travel?

Compare the experimental ZIP32 STORE archive with playlist formats and existing publication packages before a stable release. Check extension collisions and the IANA media type registry before proposing a name. Test offline guarantees, supported media types, resource replacement and accessibility of artwork, text and spoken material. ADR 0002 gives the profile alternatives.

## What can a reader safely open?

Define a threat model for a tape from an unknown sender. Test the draft’s archive limits and path rules against hostile files. Before adding richer media or references, review active content in notes, remote redirects and network consent. Require a review of which local data might leave the device. Sketch an export that removes a recipient's name, private text and any identifying artwork or metadata.

## What does a listener have permission to do?

Distinguish preview, streaming, download, use in a mix, redistribution, transfer and derivative use. Test a track whose beat, sample and performance have different rightsholders. How does a reader display missing evidence or conflicting terms? Determine how to retain attribution and collective rights information without claiming automatic clearance.

## What would verification prove?

RFC 0003 needs a trust model for authors, issuers and grant authorities. Who validates a contributor’s identity and authority over a particular recording? How are missing contributors, conflicting attestations, duplicate tokens, custody, lost keys and disputed transfers resolved? How should a certified copy bind the experimental edition digest to trusted ledger state, finality and revocation?

Decide how long offline evidence remains usable after a transfer. Can a delegated grant survive one? How would different nodes enforce a shared playback limit during a partition? Determine which modes can safely be offered without making access depend on one service. Keep private messages, recipient identities and listening history off public ledgers.

## Who can stabilize the draft?

Resolve contribution terms, separate code and text licenses, decision authority, appeals and publication procedure. Define the independent implementation evidence needed for a stable release.
