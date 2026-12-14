# RFC 0002 · Federation and availability

**Proposed · 14 December 2026 · DT-07**

A listener receives the identifier for *Harbour Lights*. Before they open it, the label’s server goes offline. Can they still hear the ship’s horn at the end of Side A and the answering voice on Side B?

## Decision boundary

DotTape keeps the federation registry. Independent nodes participate in publication. Losing any one node must leave the complete published edition reachable to authorized readers. These are the design commitments. The record layout, distribution of registry data, replica count and recovery procedure below are candidates for review.

This is a proposal for a future protocol. The documentation site operates no registry, storage or delivery service.

## What the registry would hold

A directory of nodes tells a listener which services exist. It cannot tell them which surviving service has a particular edition. We propose two linked records.

| Record | Candidate contents | Responsibility |
| --- | --- | --- |
| Node | Stable node identifier, operator, service locations and current status | DotTape records verified changes submitted by the operator |
| Edition | Stable edition identifier, trusted manifest digest, authorized replica locations, record revision and expiry | The publisher identifies the edition. DotTape records where verified replicas can be found |

The manifest would bind every required asset to its expected bytes. Registry locations can change while the edition stays the same. Revising the authored contents creates a new edition. A replica of an existing edition keeps its identity.

The registry need not hold audio. Keep private dedications, recipients, credentials, personal copy identifiers and listening history out of shared records. Restrict discovery of non-public records to authorized readers. The handling of restricted editions needs review before admission.

## Publish and verify

1. The publisher identifies the complete set of required assets, including recordings on both sides, spoken material and required artwork or notes. Confirm permission to store and serve each asset through every proposed replica.
2. Place the same immutable manifest and all required bytes on at least two independently operated nodes. A redirect to the original host, an empty cache or two front ends backed by a single storage service do not establish redundancy.
3. Exercise each path with the other node unavailable. Check access, read the full objects and compare them with trusted expectations. If any required asset depends on the failed node, leave the edition pending.
4. Distribute the verified record through independent registry read endpoints before advertising the edition as available. DotTape would retain authority over registry updates. Readers could verify a current signed snapshot from a surviving endpoint without contacting a central writer. The trust model, signing format and expiry policy remain open.

An edition whose permissions prohibit replication can still exist as a standalone tape. Registration cannot create rights the publisher lacks.

## Retrieve during an outage

A fresh reader starts with an edition identifier, valid access and the federation’s discovery configuration. It has no previous copy or cached registry response.

```mermaid
%% Fig. 06 · Proposed recovery after a node outage
%% The reader looks up replicas in the registry. When the publisher times out, a second node supplies the same edition for verification.
sequenceDiagram
  participant R as Reader
  participant D as Registry
  participant P as Publisher
  participant N as Replica
  R->>D: Edition ID
  D-->>R: Digest and locations
  R->>P: Request tape
  R->>R: Request times out
  R->>N: Retry with the same grant
  N-->>R: Manifest and all audio
  R->>R: Verify hashes
```

1. Obtain a current, verifiable record through any reachable registry endpoint. Reject an untrusted, expired or withdrawn record. A publisher’s URL alone is insufficient as the edition identifier.
2. Request the manifest and assets from an authorized location. On timeout, missing bytes or an integrity mismatch, try an independent replica within a bounded retry budget. Verify the same edition and required bytes before declaring success. Never substitute another recording or silently skip a track.
3. Respect access restrictions throughout. A replica cannot override a rights withdrawal. Avoid a central login, key server or resolver that has to respond to every read. A restricted edition needs a viable independent authorization path before it can qualify.

A short interruption while switching hosts is possible. DT-07 concerns successful retrieval. A bound on recovery time and seamless streaming would need separate requirements.

## Repair and withdrawal

If a replica fails, mark the edition as degraded and continue serving from the surviving copy. An authorized operator restores a new independent replica, verifies all bytes and updates the record. Repeat the one-node loss exercise before restoring healthy status. A second failure during repair can exceed the protection of two replicas.

Withdrawal is a separate event. Stop offering withdrawn data, propagate the change to registry readers and define how operators handle existing copies. A stale record must never become permission to redistribute material. The permitted delay for propagation and the response to conflicting evidence remain open.

## Review cases

| Condition | Expected outcome |
| --- | --- |
| Label node disappears before first access | The archive provides discovery and all required bytes for the same edition |
| Archive node disappears | The label independently provides the complete edition |
| One registry read endpoint disappears | A fresh reader can use another endpoint with a current record |
| Both nodes fetch Side B from the label | Reject admission because Side B would disappear with the label |
| A replica returns different audio | Reject the bytes. Try another authorized replica and flag the discrepancy |
| Replication rights are absent | Keep the edition outside federated publication |
| A reader already has a complete local tape | Reading the sequence and local assets requires no registry request |

The repository fixture at `conformance/federation/single-node-loss.json` uses synthetic byte strings and two independent in-memory nodes. Each serves a copy of the proposed record and the required data. The test removes one node at a time and checks incomplete and altered replicas. It cannot establish network independence, rights, signature validity or real service availability.
