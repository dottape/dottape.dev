# RFC 0016 · Verifying availability and delivery

**Optional [DotTape Network](/rfc/0013/) proposal, separate from v0.2.** A peer can answer a spot check without serving a listener. Keep the two observations separate.

## Which bytes count?

An authorized publisher signs an external descriptor for each exact archive. Bind [`archiveDigest` and `representationDigest`](/rfc/0007/), total byte length and an ordered list of SHA-256 hashes over consecutive 1 MiB blocks. Start at offset zero. Hash the shorter final block without padding. A 2,097,169-byte archive has two full blocks and 17 bytes left.

```mermaid
%% Fig. 37 · The last 17 bytes
%% Read two full blocks of 1 MiB each. Hash the final 17 bytes as they are, without adding padding.
flowchart TD
  a["2,097,169 bytes"] --> b["Block 1 · 1 MiB"]
  b --> c["Block 2 · 1 MiB"]
  c --> focus["Block 3 · 17 bytes"]
```

Verify the signer, signature and [redistribution permission](/rfc/0017/) before accepting blocks. Check each length and hash before [storing](/rfc/0014/). Verify the assembled archive digest and its signed representation before playback. Repacking requires a fresh descriptor.

```mermaid
%% Fig. 19 · Two observations for one archive
%% A spot check samples availability. A recipient confirms delivery of a needed block.
flowchart TD
  source["Signed descriptor"] --> check["Spot check"]
  source --> request["Missing block"]
  check --> window["Checked window"]
  request --> receipt["Receipt"]
```

## What can a peer claim?

An independent verifier chooses an unpredictable block and issues a single-use challenge bound to the peer, archive, block, time window and deadline. Check the returned bytes and challenge before recording that sampled window. Never infer continuous uptime or count probes as deliveries.

For a real request, the recipient acknowledges only a missing block it verified. Bind the receipt to both peers, archive, block, request ID and window. An independent reviewer checks origin and freshness, consumes the request once and counts each useful block once per recipient, archive and window, even across retries or competing senders.

Reject replayed challenges, late replies, duplicate receipts, self-awards and unverifiable records. Cap checks and eligible bytes per peer and window. Refer suspected collusion to [governance](/rfc/0018/). These observations alone issue no [DotTracks (provisional DTK)](/rfc/0015/).

## Community question

Should a successful probe earn delivery credit? We recommend recording only sampled availability until independent checks confirm useful traffic.
