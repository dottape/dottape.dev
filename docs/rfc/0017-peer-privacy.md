# RFC 0017 · Sharing permissions and peer privacy

**Optional [DotTape Network](/rfc/0013/) proposal, separate from v0.2.** The first desktop pilot accepts only public downloads explicitly cleared for redistribution. Joining is voluntary. Opening a tape, buying a copy or receiving a file never starts sharing.

## What may enter the public swarm?

| Material | Pilot decision |
| --- | --- |
| Public download with explicit redistribution rights | Allow the exact authorized archive after user consent |
| Free download for personal use, preview or stream | Reject, even if publicly accessible |
| Paid or NFT-restricted copy | Exclude from the pilot |
| [Private copy or dedication](/rfc/0010/) | Never announce, index or exchange in the public swarm, even encrypted |

A future restricted network would require encrypted paid or NFT content and separate grants for replication, delivery and decryption. Holding a token alone authorizes none of these. Keep personal messages separate through transfers.

## Before the first connection

Offer a choice for each eligible archive before discovery. Direct peer-to-peer connections expose your IP address to other peers, who may associate it with the archive. Explain this before asking for explicit consent. Offer a relay where available and explain what its operator can observe. If the relay fails, pause. Never silently switch to direct mode. Declining leaves ordinary authorized downloads available.

For example, Ana chooses relay only for a public Opus download. Reject direct connections if the relay goes offline. Reject a request for the FLAC version unless that archive has its own [verified descriptor](/rfc/0016/), permission and consent.

```mermaid
%% Fig. 38 · When Ana’s relay goes offline
%% Ana allows only a relay for Opus. A working relay carries the transfer. An outage pauses it without a direct connection.
flowchart TD
  a["Opus"] --> b["Relay only"]
  b --> c["Online"]
  b --> d["Offline"]
  c --> e["Via relay"]
  d --> focus["Pause"]
```

For browser trials, review [WebRTC address handling](https://www.rfc-editor.org/rfc/rfc8828.html) before choosing a transport.

## Withdrawal and expiry

On withdrawal of consent, a [takedown](/rfc/0018/) or permission expiry, stop announcements and transfers, cancel queued work and remove [managed replicas](/rfc/0014/). Expire stale listings. A disconnected peer must recheck current permissions, withdrawals and local consent before announcing or serving again. Test a withdrawal during disconnection. If status cannot be checked, remain paused. Previously downloaded clear files may persist.

## Community question

Should sharing turn on automatically for eligible downloads? We recommend leaving it off until the user chooses the archive and connection mode.
