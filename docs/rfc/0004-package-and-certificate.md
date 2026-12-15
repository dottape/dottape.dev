# RFC 0004 · The .tape file and its NFT

**Experimental file and proposed certificate · 14 December 2026**

An artist exports *Harbour Lights* once. A label may issue 100 certified copies of that edition. Copy 17 and copy 18 can contain exactly the same music. They have different certificates, and each can change hands independently.

The v0.1 specification defines the experimental file, edition digest and optional author signatures. The external certificate and EVM profile remain proposals. No blockchain is required to create or open a tape.

![The example archive contains a manifest, two WAV recordings and a separate file for the optional author signatures.](../figures/archive.svg "Fig. 05 · Inside Harbour Lights")

## Where each fact lives

| Location | Contents | Changes on transfer? |
| --- | --- | --- |
| Portable `.tape` | Manifest, ordered sides, media, credits, policy and optional author evidence | No |
| DotTape federation registry | Trusted publisher and collection references, replica locations, availability and record history | No owner list. Locations can change independently |
| NFT contract | Edition and evidence commitments, copy number, metadata commitment, current holder and transfer history | Holder and transfer history change |
| Public NFT metadata | Display name, description, optional cleared cover and public copy references | No |
| Private delivery | Listener grants, expiry, offline permits, private dedications and any authorized access keys | Permissions need re-evaluation. Personal material stays with its recipient |

A replicated file does not create another certified copy. A token does not host or deliver the music.

## 1. Export the edition

The experimental file is a ZIP32 STORE archive with the extension `.tape`. Store the manifest at the root and use relative, case-sensitive paths. The review fixture uses uncompressed entries. The entry order below is for convenient inspection.

```text
harbour-lights.tape
├── manifest.json
├── audio/
│   ├── leaving.wav
│   └── staying.wav
└── proofs/
    └── authors.json
```

| Manifest field | Meaning in this example |
| --- | --- |
| `version`, `profile` | Draft experiment `0.1`, self-contained delivery |
| `editionId`, `publisher`, `title` | Publisher-scoped immutable edition reference, publisher identity and human title |
| `sideCapacityMs`, `sides` | C30, C60 or C90 gives each side 900000, 1800000 or 2700000 ms respectively. Exactly A then B. Preserve every entry’s position and duration |
| `assets` | Map from local asset ID to path, media type, byte length and lowercase SHA-256 digest of the original file bytes |
| `credits` | Contributor IDs, roles, scopes and public verification keys |
| `policy` | Grant authority and the permitted modes it may offer. A policy alone grants no session |
| `certification` | Optional ceiling on certified copies of this edition. The example uses 100 |

A track points to an asset ID. A silence entry only occupies time. A spoken introduction has its own audio reference. The separate experimental `illustrated` profile adds the cover, J-card panels, cassette labels and booklet in `design`. The signed manifest binds the text and the digests of the local PNG images. A licence file remains outside these profiles. No mandatory production codec follows from the WAV fixture. Keep mutable node addresses, holder data, individual grants and token IDs outside the edition.

For this experiment, accept only listed regular files plus the manifest and optional proof file. Reject duplicate or ambiguous paths, absolute paths, parent traversal, links, nested archives, unexpected entries and missing assets. Inspect sizes before reading and enforce limits while reading. Apply the limits in the v0.1 specification even to a familiar file. A referenced layout remains open under ADR 0002.

## 2. Bind the audio and the authors

Use the following candidate digest function. `JCS` means [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785), serialized as UTF-8. Reject duplicate keys, invalid Unicode and unsafe integers. Keep array order. A digest is 32 bytes, displayed as 64 lowercase hexadecimal digits.

```text
assetDigest    = SHA-256(original asset bytes)
editionDigest  = SHA-256(JCS(manifest.json))
evidenceDigest = SHA-256(JCS(proofs/authors.json))
metadataDigest = SHA-256(JCS(public NFT metadata))
```

The manifest includes the asset digests, credits, policy and issuance ceiling. This commits to them without repeating them on chain. Reordering ZIP entries or reformatting JSON leaves the edition digest unchanged. Editing the recorded music, sequence, credits or signed policy requires a new edition under this proposal. Never accept two different digests for the same publisher and edition ID.

Each declared author signs the UTF-8 bytes of `DotTape/edition/v0.1`, one LF byte and the raw 32-byte edition digest using [Ed25519](https://www.rfc-editor.org/rfc/rfc8032.html). Public keys and signatures use unpadded base64url. Store signatures separately in credit order. The proof file carries the edition digest and one signature for each distinct signer. Keeping proofs out of the signed manifest avoids a circular hash.

Verify every asset and signature against the published commitments. Verify each key’s identity and authority independently of the file before marking a credit as verified. An attacker can sign their own file. The fixture’s throwaway keys demonstrate byte integrity only. They belong to no real artist.

## 3. Register once, issue one token per copy

The proposed [ERC-721 profile](https://eips.ethereum.org/EIPS/eip-721) uses an approved collection for each publisher. DotTape would distribute verifiable publisher-to-collection bindings. The collection restricts registration and issuance to authorized roles. A matching title or a copied digest on an unrecognized contract is insufficient.

| On-chain record | Proposed fields | Invariant |
| --- | --- | --- |
| Edition | `editionDigest: bytes32`, `evidenceDigest: bytes32`, `maxCopies: uint32` | Register once under the authorized issuer. Match the cap signed in the manifest |
| Copy | `tokenId: uint256`, `editionDigest: bytes32`, `copyNumber: uint32`, `metadataDigest: bytes32` | A serial from 1 to the cap can be issued only once for that edition. No reuse after retirement |
| ERC-721 state | Owner account, approvals and transfer events | The owner can change. Approval to transfer is a separate capability |

The complete token reference is the tuple `(chainId, contract, tokenId)`. Use unsigned decimal strings for chain and token IDs in JSON to avoid numeric truncation. Compare contract addresses by their 20 bytes. Record the canonical collection per edition and reject conflicting registrations across networks. A single contract can enforce uniqueness only within its own state.

Example copy 17 has the illustrative token ID `"17001"`. Its serial is 17 of a maximum of 100. The cap says nothing about the number already issued. The fixture’s null contract makes it deliberately ineligible as a live certificate. The edition digest and copy number together identify the intended certified copy independently of its storage locations.

```mermaid
%% Fig. 25 · One edition, two serial numbers
%% Copies 17 and 18 share the same music and edition digest. Each has a separate token. The limit of 100 does not count how many have been issued.
flowchart TD
  focus["Harbour Lights"] --> a["Edition digest"]
  a --> b["Copy 17"]
  a --> c["Copy 18"]
  b --> d["Token 17001"]
  c --> e["Another token"]
```

## 4. Publish minimal metadata

Expose the ERC-721 metadata extension. The proposed `tokenURI` points to public JSON through a content-addressed locator or a resolver with independent mirrors. Verify its canonical digest against the immutable copy record. The locator can be replaced without changing what the reader accepts. Keep another copy of the metadata with the federation.

Use `name`, `description` and an optional `image` cleared for public display. Under `properties`, include the profile label, edition ID, edition and evidence digests, copy number and cap. The metadata contains neither its own hash nor a current owner. An image or description shown in a marketplace is for display. It cannot prove the binding.

Never publish full recordings, private playback links, access keys, recipient identities, dedications, playback history or user grants in the token or its public metadata. A public wallet address and its transfers remain observable. Public certification requires a privacy decision before issuance.

## 5. Verify, play and transfer

1. Resolve the edition and approved collection through a current trusted record. Obtain the manifest, proofs, metadata and media from any authorized replica. Recompute the commitments. A bad replica can be replaced without changing the NFT.
2. Check the owner at a finalized state under ADR 0003. Verify control using a fresh challenge scoped to the requesting service, chain, collection, token, intended action, nonce and expiry. Reject replay. [EIP-712](https://eips.ethereum.org/EIPS/eip-712) is a candidate for typed challenges. Its signing digest differs from the SHA-256 content commitments. A contract wallet needs a state-aware check such as [ERC-1271](https://eips.ethereum.org/EIPS/eip-1271).
3. Apply the signed policy and a valid grant as described in RFC 0003. For this example the holder may request private streaming or offline use. A guest may request private streaming only. Public performance is excluded. No on-chain transaction is needed for play.
4. After a confirmed transfer, keep the same edition, proof, serial and metadata commitments. Recheck the new holder and stop issuing sessions under the old ownership period. Offline permits remain subject to the expiry problem in RFC 0003.

The included tones are clear test audio. The archive cannot prevent copying or enforce revocation. A protected delivery profile would need a separate design for encrypted media, redundant authorization paths and key recovery. Token ownership does not transfer copyright, establish legal authorship or establish clearance for samples.

## Review gates

Before adopting this profile, compare independent implementations of canonicalization and signature verification. Test changed media, different side order, forged issuer bindings, duplicate serials, changed metadata, lost replicas and holder changes. Resolve packaging limits, licensing, signer recovery, issuer migration and revocation. No local test substitutes for a contract review or an authorized network trial.
