# ADR 0003 · Network for certified copies

**Proposed production network · 14 December 2026 · no contract deployed**

## Recommendation

**Prototype decision.** Use Base Sepolia (84532) for the first wallet sign-in and certificate tests. Base Mainnet (8453) is the production candidate. Compare costs with NEAR before adoption. Wallet sign-in and linking are paused in the [RFC 0006 discussion](/rfc/0006/). The local prototype uses an [ERC-4361](https://eips.ethereum.org/EIPS/eip-4361) message signed by a personal EVM wallet. Login and manual linking require separate one-time messages. Neither requires a transaction, mints a copy nor proves copyright or listening permission. Contract wallets and real issuance remain outside this prototype. The core file stays independent of the network.

The project owner will initially fund minting. Compare **NEAR** and **Base** first, using the same edition, copy count and recipient model. NEAR offers a direct way to measure storage per copy. Base is the reference for the existing [ERC-721](https://eips.ethereum.org/EIPS/eip-721) proposal. Neither has been selected for production.

The local example uses Base Sepolia (chain ID 84532) as an illustration. It has no contract address or live owner. Base Mainnet (8453) would be a separate environment. Both IDs are documented by [Base](https://docs.base.org/base-chain/api-reference/ethereum-json-rpc-api/eth_chainId).

The goal is to test individually identifiable copies, wallet interoperability and the cost of registering an edition once before issuing many copies. A unique token per copy makes serial 17 and its transfer history distinct from serial 18. A balance of interchangeable units would lose that distinction. ERC-721 alone leaves the relationship to the music unspecified. RFC 0004 adds a proposed binding.

## Network alternatives

| Candidate | Reason to consider it | Consequence |
| --- | --- | --- |
| NEAR | [NEP-171 and NEP-177](https://docs.near.org/primitives/nft/standard) support a distinct owner and hashed metadata references | Measure execution fees and the balance reserved for state separately. Requires a native certificate profile |
| Base | Evaluate a rollup with [Ethereum-backed batch finality](https://docs.base.org/specifications/transactions/transaction-finality) | Account for sequencer and settlement dependencies. [Fees](https://docs.base.org/specifications/transactions/network-fees) include execution, L1 data and an operator component when applicable |
| Ethereum mainnet | Use [Ethereum consensus directly](https://ethereum.org/developers/docs/consensus-mechanisms/pos/) | Fewer layers to verify. Measure [gas costs](https://ethereum.org/developers/docs/gas/) for individual issuance and transfers |
| Polygon PoS | Compare another EVM network with [milestone finality](https://docs.polygon.technology/pos/concepts/finality/finality) | A different validator and checkpoint model, with [fees in POL](https://docs.polygon.technology/pos/concepts/transactions/eip-1559) |
| Solana | [Metaplex Core](https://www.metaplex.com/docs/smart-contracts/core/create-asset) separates payer and owner. [Bubblegum V2](https://www.metaplex.com/docs/smart-contracts/bubblegum-v2) supports compressed NFTs | Include [protocol fees](https://www.metaplex.com/docs/protocol-fees), rent and network fees. Compression also requires resilient [index and proof access](https://www.metaplex.com/docs/smart-contracts/bubblegum-v2/stored-nft-data) |
| Tezos | [FA2](https://docs.tezos.com/architecture/tokens/FA2) supports individually identifiable tokens and custom issuance | Specify the mint entrypoint and budget for [operation fees and storage burn](https://docs.tezos.com/overview/glossary) |

## Initial funding and delivery

The sponsor pays for the mint. The publisher authorizes issuance. The listener controls the receiving account. These roles can be separate. Funding a transaction gives the sponsor no claim over authorship, ownership or playback. Funding account creation, later transfers and recovery are separate decisions.

Propose issuing directly to a verified recipient on first claim. A signed limit of 100 copies allows up to 100 unique serials. If only 12 have been claimed, issue 12. Count issued serials separately from reservations. Enforce the edition cap, reject duplicate requests and limit sponsored spending per edition and period. Never let a public request trigger an unrestricted debit.

## NEAR candidate

The [NEAR SDK example](https://github.com/near/near-sdk-rs/blob/master/examples/non-fungible-token/nft/src/lib.rs) lets an authorized signer call a payable mint with a separate recipient. A sponsor-controlled issuer can use this pattern without the recipient submitting a transaction. If an independent issuer must sign while the project pays, evaluate [NEP-366 relaying](https://docs.near.org/protocol/transactions/meta-tx) with an explicit spending policy.

Use the network, NFT contract account and opaque token ID together. Read the recorded owner through `nft_token` at finalized state. Require successful execution of [finalized receipts](https://docs.near.org/api/rpc/transactions) and separate evidence of account control. Transfer approvals do not grant listening rights.

Keep the same edition digest, signed author evidence and serial as RFC 0004. In a proposed [NEP-177](https://github.com/near/NEPs/blob/master/neps/nep-0177.md) mapping, publish the exact canonical UTF-8 bytes of the metadata at `reference`. Encode their SHA-256 digest in standard Base64 for `reference_hash`. Hashing a pretty-printed JSON file can produce a different value. Require immutable commitments and serial uniqueness in the issuer contract. Never assume that the metadata standard enforces them.

### Illustrative funding model

At the documented [storage rate](https://docs.near.org/protocol/storage/storage-staking), 100,000 additional billable bytes reserve 1 NEAR. [Execution gas](https://docs.near.org/protocol/transactions/gas) is a separate expense. A hypothetical 500-byte increase and 10 Tgas burned at the documented floor of 0.0001 NEAR per Tgas give the following scenarios.

| Issued copies | Gas spent (NEAR) | Storage balance reserved (NEAR) | Combined funding (NEAR) |
| ---: | ---: | ---: | ---: |
| 100 | 0.1 | 0.5 | 0.6 |
| 1,000 | 1 | 5 | 6 |
| 10,000 | 10 | 50 | 60 |

These are arithmetic examples, not measured mint costs. Storage can remain locked for the lifetime of the record. Any release depends on state removal and contract policy. Allow for upfront execution balances, deployment, account creation, issuance overhead, failures, relaying, indexing and audio replication separately. Measure real state changes and finalized costs before setting a budget.

## What requires a transaction?

The proposed writes are collection setup, edition registration, copy issuance and transfer. Reading a tape, checking signatures, looking up a holder and pressing play do not require a transaction. No payment contract, royalty split, bridge or marketplace is implied.

Treat a submitted or preconfirmed transfer as pending. For Base, wait for the corresponding batch to reach L1 finality. Verify the chain, authorized contract and ownership at a common finalized block, retaining its hash and observation time. Do not rely on a fixed delay. During an unresolved transfer, suspend new grants that depend on the disputed holder.

Use independently operated read paths. Losing one gateway must not disable verification. A chain-wide outage or conflicting finality evidence can still prevent a fresh claim. Report current ownership as unknown when reliable evidence expires. Existing offline permits follow their own validity rules.

## Before selecting production

- Compare registration and direct issuance for 1, 100, 1,000 and 10,000 claimed copies. Record fees, capital tied up, recipient onboarding, confirmation delay, recurring infrastructure and the cost of independent verification. Price native tokens at the same timestamp. Simulate transfers separately.
- Exercise independent readers, contract wallets, custody, a lost gateway, conflicting responses, transfer and reorganisation. Test recovery without a single mandatory hosted endpoint.
- Review issuer admission, key loss, contract administration, migration, privacy, licensing and disputes. Define a dated policy for replacing a compromised collection without duplicating valid copies.
- Require explicit approval for deployment, spending and any permanent public record. Test tokens would never become production certificates.
