# RFC 0013 · One tape from several sources

**Optional DotTape Network proposal.** Imagine downloading a public edition on a train. The laptop supplying the second block closes. An authorized node can fill that gap without restarting the download. The artist pays the [agreed fee once](/rfc/0002/).

![Two computers supply blocks 01 and 03. An authorized node supplies missing block 02. The listener checks the assembled archive.](../figures/peers.svg "Fig. 16 · Three sources, one verified tape")

## What a peer does

A peer is an app whose user volunteers [up to three storage slots](/rfc/0014/). Anyone can implement the protocol. Opening local files remains independent of the network, account, wallet and [DotTracks](/rfc/0015/).

1. Confirm [permission to redistribute](/rfc/0017/) the exact archive and obtain the listener’s consent to the connection mode. Allow direct download from a node at any time.
2. Retrieve a current signed [block list](/rfc/0016/) and short-lived availability records. Ask consenting peers only for missing blocks. Ignore expired offers.
3. On timeout, disconnect or failed verification, discard the affected block and request it from another source. Keep verified blocks for that archive only. Never combine FLAC and Opus bytes.
4. Verify the complete ZIP and representation before offering playback. If no source can complete it, show the missing amount and allow a later retry.

## Try a failure

Disconnect both peers. An edition advertised as federated must still be retrievable from either authorized node independently. Repeat with one node offline. A peer can leave at any moment. Peer count never satisfies the [independence requirement](/rfc/0011/).

```mermaid
%% Fig. 34 · Can either node finish alone?
%% Disconnect all peers. Test each node on its own and check that each can deliver the whole archive.
flowchart TD
  a["No peers"] --> b["A alone"]
  a --> c["B alone"]
  b --> focus["Full archive"]
  c --> focus
```

**Community question.** Should apps always try peers first? We recommend offering a choice before any peer contact and keeping node-only downloads available without a surcharge. The [desktop trial](/roadmap/) should measure completion time and fallback traffic.
