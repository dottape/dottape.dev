# RFC 0009 · One person, several contributions

**v0.2 proposal for discussion.** Mira writes music and lyrics. Sol co-writes the music. A guest sings on a licensed beat. Show every credit even if no one signs. Keep [v0.1](/spec/v0.1/) key and signature rules unchanged.

## Who attests to what?

Give parties, works, recordings and contributions distinct IDs. Link each contribution to a party, role and subject. Record the rights holder and any publisher mandate separately. Include every work in a medley and each recording or composition used by a sample. Time ranges are optional. No stems are required.

Mira signs once for `c1` and `c2`. Sol signs for `c3`. Each signs the UTF-8 prefix `DotTape/authorship/v0.2\n` ending in LF followed by the raw SHA-256 of UTF-8 JCS(`{editionDigest, partyId, contributionIds}`) with Ed25519. Sort unique ASCII contribution IDs in ascending order. Verify the [edition](/rfc/0007/), signer’s key binding and ownership of each listed role. Reject duplicate or foreign references. A missing signature leaves authorship incomplete. An invalid signature fails verification. Only complete coverage by all authors earns a complete authorship label.

```mermaid
%% Fig. 30 · Three contributions, two signatures
%% Mira signs for c1 and c2 together. Sol signs for c3. Together their signatures cover these three contributions.
flowchart TD
  a["Mira"] --> c["c1 + c2"]
  b["Sol"] --> d["c3"]
  c --> focus["2 signatures"]
  d --> focus
```

## What if Mira moves her profile to another node?

**Proposal for discussion.** Mira keeps the same `partyId` and signs a change of address. A listener opening copy 17 can still check her original credits. Signing in to the new node proves neither authorship nor control of her signing key.

Start with a trusted link between Mira’s `partyId` and her public key. Keep a signed history of addresses, keys and revocations, each update referencing the previous record’s digest. For a planned key change, require both keys to sign. If a key is lost, follow a [previously signed recovery rule](/rfc/0011/). Reject new signatures from revoked keys. If histories conflict or the signing date relative to a revocation is uncertain, keep the credits visible and mark the affected evidence as disputed.

**Optional NFT.** Mira signs her contributions. The authorized issuer separately signs a [copy certificate](/rfc/0004/) binding the edition digest, serial, authorized representations, hashes of the author statements and `(chainId, contract, tokenId)`. Check all three values against the approved collection and its record for that copy. [Buying the token](/rfc/0003/) transfers no copyright.

**Who should vouch for Mira’s first key?** We suggest showing who checked it and how, and labelling a self-declared profile as such. What evidence should another node accept from an independent artist?

## Can this edition be downloaded?

Build the inventory independently of grants. For each requested action, territory, time and encoding, check every applicable master, work, performance, beat, sample, image and text under [RFC 0006](/rfc/0006/). Keep contracts and evidence private. A missing or contradictory permission puts the use on hold. A streaming-only beat blocks both complete downloads. Check streaming separately. A verified signature alone grants no permission.

**Recommendation for review.** Require the publisher and affected contributor to sign a correction referencing the edition, prior record hash, field, old value and replacement. Keep the original visible. Flag conflicting branches for review. Reassess rights for substantive changes and issue a new edition when attribution changes.

[Discuss the six proposals on GitHub](https://github.com/dottape/dottape.dev/issues/1).
