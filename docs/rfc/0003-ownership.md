# RFC 0003 · Authorship, ownership and playback

**Proposed · 14 December 2026 · DT-08 to DT-10**

Two artists make *Harbour Lights*. Someone owns certified copy 17. A guest has permission to listen for a day. How can two independent players agree on all three facts?

```mermaid
%% Fig. 07 · Proposed checks for copy 17
%% Author attestations establish credits, token and account evidence identify the holder, and a separate grant covers the guest’s playback.
flowchart TD
  focus["Harbour Lights"] --> authors["Signed credits"]
  focus --> copy["Copy 17"]
  focus --> grant["Guest grant"]
  authors --> creators["Two authors"]
  copy --> holder["Current holder"]
  grant --> listen["One day of listening"]
```

## What a certificate binds

The proposed NFT identifies one certified copy. A verifier follows the binding from the token to an immutable edition and two sets of evidence.

| Evidence | Who provides it | What a reader checks |
| --- | --- | --- |
| Authorship | Each declared author | Identity, role, contribution and signature for this edition |
| Copy ownership | Authorized issuer, ledger and claimant | Unique token binding, recorded holder at a stated point and proof of account control |
| Playback | A party authorized to grant the intended use | Listener or audience, covered material, mode, time limits and other conditions |

A token is identified by its ledger, issuing collection and token identifier together. A serial number printed on a cover is insufficient. A public certificate would bind an opaque copy reference, the edition identifier, a digest of its manifest and assets, the signed author statements and the applicable policy. Changing a mutable web page must never silently change this binding.

The certificate can point to policy authority and immutable terms without exposing individual grants. Keep private dedications, recipients, listening history, access credentials and decryption keys out of public metadata. A public holder address may still reveal relationships. Privacy review is required before choosing a public ledger.

## 1. Establish authorship

For copy 17, one artist signs as composer and another as lyricist. Both signatures cover the same edition digest, the complete declared credits and the scope of each contribution. A producer, performer, curator or recording owner can have a different role. A curator can sign the arrangement of a mixtape without claiming to have written its songs.

Verify the link between each identity and its signing authority. Check the right scope for every contribution. A valid signature proves that a key signed a claim. It cannot discover an omitted co-author or settle a dispute about who wrote the work. If a signature is missing, show the credited name with its verification status and withhold the complete verification mark. A disputed claim needs a review process.

## 2. Establish the holder

Check that the issuer is authorized for the exact edition and that the token uniquely identifies the copy. A second token using the same artwork or a conflicting certificate cannot establish ownership. Treat unresolved conflicts as unverified.

Read the holder at a sufficiently recent, confirmed ledger state. Ask the claimant to demonstrate control through a fresh, single-use challenge scoped to the verifier, token, purpose and expiry. A copied signature, an old receipt or permission to operate a token does not establish current ownership. A wallet signature alone also cannot establish which person is legally entitled to a custodial account.

Record the observation time and ledger state. Recheck after a transfer. If fresh evidence is unavailable, show the last verified state as historical and current ownership as unknown. Do not silently convert a cached result into a current claim.

## 3. Decide whether this play is permitted

The issuer of a playback grant needs authority over the relevant uses of all covered material. The holder can grant access to someone else only if the underlying terms allow delegation. A reader evaluates the requested action, including its scope, before starting playback. A serving node applies the same checks to delivery.

These are example terms for copy 17. They are illustrative choices for the review fixture.

| Listener | Requested use | Example result |
| --- | --- | --- |
| Current holder | Private stream of both sides | Allow while current holder evidence and the grant are valid |
| Guest named in a separate grant | Private stream before expiry | Allow without transferring the NFT |
| Same guest | Offline playback or public performance | Deny because those uses were never granted |
| Anyone | Preview of the first 30 seconds of the opening track | Allow only that excerpt under the preview grant |
| Former holder | New session under a holder-only grant | Deny after the confirmed transfer |
| Holder of an offline permit | Local play while disconnected | Allow only within the signed permit’s scope and validity window |

An authorized stream need not include a downloadable file. Offline listening, export, remix, redistribution and public playback are distinct uses. A restriction on the number of plays or concurrent sessions would need a way to enforce it across nodes. Until that is defined, a reader unable to evaluate a required condition refuses that restricted request.

## 4. Handle transfer, loss of a node and revocation

A transfer changes the holder of copy 17. It leaves the music, authorship, edition identity and replica locations intact. Re-evaluate holder-bound rights at the next authorization check. This example invalidates guest grants tied to the previous ownership period. Independently issued permissions follow their own terms.

Any surviving replica should be able to verify the same evidence without calling the failed node. Replicate required authorization evidence or provide independent verification paths. A single mandatory issuer endpoint, key server or ledger gateway would break DT-07. Never bypass a failed permission check to make a replica appear available.

A disconnected player cannot learn of an immediate revocation. A time-limited offline permit trades delayed enforcement for availability. An edition requiring immediate revocation cannot offer disconnected playback under this proposal. Once a player already has clear audio, the protocol cannot force an unrelated player to respect a later restriction or erase a previous holder’s copy.

## What remains open

Review identity proof, issuer authorization, canonical bytes, key rotation, duplicate issuance, token destruction, disputes, custodial accounts, ledger finality, session renewal and offline expiry. RFC 0004 proposes a concrete file and certificate binding. ADR 0003 evaluates a candidate network. Neither is required by the core format.

The local fixture in `conformance/ownership/copy-17.json` uses invented identifiers and pre-evaluated evidence. It illustrates the decision boundary without issuing a token, proving an identity or implementing cryptographic verification.

## Background reading

The distinction between a token holder and a transfer operator appears in [ERC-721](https://eips.ethereum.org/EIPS/eip-721). [ERC-4361](https://eips.ethereum.org/EIPS/eip-4361) illustrates a scoped account challenge. Both are examples from one ecosystem. DotTape remains ledger-independent.

An NFT transaction alone does not establish a transfer of copyright in the underlying music. The [WIPO Magazine discussion of NFTs and copyright](https://www.wipo.int/en/web/wipo-magazine/articles/non-fungible-tokens-nfts-and-copyright-42365) explains why the rights attached to a token need separate evidence.
