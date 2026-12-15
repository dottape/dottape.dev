# RFC 0002 · Federation and availability

**Proposed · 14 December 2026 · DT-07**

A listener receives the identifier for *Harbour Lights*. Before they open it, the label’s server goes offline. Can they still hear the ship’s horn at the end of Side A and the answering voice on Side B?

## Decision boundary

DotTape keeps the federation registry. Independent nodes participate in publication. Losing any one node must leave the complete published edition reachable to authorized readers. These are the design commitments. The record layout, distribution of registry data, replica count and recovery procedure below are candidates for review.

**Public demo pilot.** The persistent registry covers three v0.1 files only. They are *Harbour Lights*, its illustrated version and *On the way home*. Check `GET /api/registry/v1/catalog` on `dottape.dev` for current replica status.

The two nodes use separate Cloudflare R2 buckets on shared infrastructure. This pilot cannot demonstrate independent federation. It accepts no artist uploads or private tapes, and provides no peer-to-peer delivery, payments or rights attestations. The wider protocol below remains a proposal.

[Network](https://network.dottape.dev/) shows automatic lease renewal after a fresh domain challenge and full file checks. The [catalog](https://registry.dottape.dev/) lists the approved replicas. [Open Analytics](/open-analytics/) separates complete deliveries and opt-in plays. Only exact public files qualify, including local copies recognized on the device.

**Operating a node.** Use [Register a node](https://dottape.dev/nodes/) with a verified DotTape account. Place the one-time proof and the silent test file on your node. The verifier checks the domain, profile, fees, health, file digest and byte ranges. Remove the proof after verification. A separate reviewer can approve registration for 30 days. Each public replica still needs permission from its publisher.

## What the registry would hold

A directory of nodes tells a listener which services exist. It cannot tell them which surviving service has a particular edition. We propose two linked records.

| Record | Candidate contents | Responsibility |
| --- | --- | --- |
| Node | Stable node identifier, operator, service locations and current status | DotTape records verified changes submitted by the operator |
| Edition | Stable edition identifier, trusted manifest digest, authorized replica locations, record revision and expiry | The publisher identifies the edition. DotTape records where verified replicas can be found |

The manifest would bind every required asset to its expected bytes. Registry locations can change while the edition stays the same. Revising the authored contents creates a new edition. A replica of an existing edition keeps its identity.

The registry need not hold audio. Keep private dedications, recipients, credentials, personal copy identifiers and listening history out of shared records. Restrict discovery of non-public records to authorized readers. The handling of restricted editions needs review before admission.

### Where can I find Mira’s recording?

In a hypothetical v0.2 example, Mira is credited as the composer of the second track on Side A. A listener selects the edition and asks for Opus. Only nodes with a recently verified copy of that exact archive appear. A node holding only FLAC answers a different request. The public index excludes private copies.

Names alone cannot link [artist profiles](/rfc/0009/). In v0.1, the scope of a credit is free text. Keep it with the edition and leave missing track credits blank, even when the publisher is known.

```mermaid
%% Fig. 40 · From a credit to a replica
%% Mira’s credit leads to track A2 and its edition. Each encoding has its own archive hash and list of nodes.
flowchart TD
  party["Mira · composer"] --> track["A2 · recording"]
  track --> focus["Edition"]
  focus --> opus["Opus · SHA-256"]
  focus --> flac["FLAC · SHA-256"]
  opus --> a["Nodes A and B"]
  flac --> b["Node B"]
```

For an origin such as `https://tapes.unstream.app`, the operator would publish a short-lived, single-use code at `/.well-known/dottape-verification.txt`. This proves control of that exact origin. DotTape would separately approve the operator, check the node’s capabilities and require the publisher’s permission for each archive. Before listing a replica, verify the full download against the expected SHA-256 and test a byte range. Remove the location when verification expires or permission ends.

Registering a node grants no permission to embed or control a player, stream music or upload files.

## Demo nodes and future delivery

A dedicated Worker at `tapes.dottape.dev` reads from a [private R2 bucket](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/). The Worker at `tapes.unstream.app` uses its own bucket. Keep direct public bucket access disabled. Serve cleared public artwork separately from restricted media. Before delivering protected bytes, check the grant for this edition, representation and use. Never put protected responses in a shared public cache.

Both the Unstream demo node and its player are optional. Moving a private delivery to Unstream requires the sender’s prior approval.

The [Cloudflare Workers and R2 template](https://github.com/dottape/node-cloudflare) offers a read-only service for downloading `.tape` files cleared for public distribution. Neither deployment nor registration is automatic. Private copies are unsupported. Two deployments still share a dependency on Cloudflare. Test each node with the other offline, using independent storage and grant verification. Passing that test demonstrates recovery from one node’s failure, without proving resilience to a Cloudflare outage.

For *Harbour Lights*, the label might serve the same edition from `tapes.label.example` on separate infrastructure. Each node stores a complete, verified copy of each representation it advertises, including both sides and the booklet. A thousand certificates can reference the same bytes. With the proposed FLAC and Opus downloads, each representation needs its own signed hashes. A reader who requests FLAC must be able to recover FLAC after an outage.

Readers discover both locations through a signed registry record. If all DotTape domains fail, the label must still be able to supply a current record, verify access and deliver the files. Send only evidence valid for that node. Never forward a session cookie or a private URL from another host. Neither R2 nor a DotTape subdomain is required of other operators. Hosting costs belong in operating expenses, separate from minting.

## Proposed private delivery with a single operator

The sender can keep a [private tape](/rfc/0003/) on their device or choose **DotTape only** for a particular invitation. Keep the original locally. Before any upload, show the limitation and require explicit agreement. If the sender declines, nothing leaves the device. Never switch to a single host silently.

> Only DotTape hosts this encrypted delivery. If it goes offline, invitations, online listening and downloads pause until service returns. Keep your original. A second operator requires your permission.

An existing offline permit remains valid only within its own terms. A backup under the same operator can help restore service. It cannot provide independent access. After an outage, check expiry and withdrawals before resuming.

When another operator joins, leave existing deliveries unchanged. Name the proposed operator, obtain fresh authorization for that destination and check replication rights **before** copying any encrypted data. Mark the delivery **Federated** only after both paths pass the independent tests below. If a previously verified node fails, mark the delivery **Degraded**. Replacement by a different operator requires authorization again.

## What does a node charge?

Each node advertises its terms at `GET /.well-known/dottape-node.json`. For each edition the publisher chooses one sales node and accepts one fee before publication. Record that node, the exact terms and `pricing.revision`, a positive integer. Changes apply only to future agreements. A replica cannot charge its advertised sales rate on another node’s sale.

| Model | What the publisher pays |
| --- | --- |
| `free` | Nothing. The DotTape node uses this model |
| `fixed` | Once per accepted publication. Express `amountMinor` in the declared currency’s smallest units. For EUR, 200 means €2 |
| `percentage` | A share of each copy’s actual sale price after deducting taxes and refunds. With `basisPoints` set to 500 (5%), an €8 net sale costs €0.40. Recalculate after a refund |

Retries, resumed transfers, repeat downloads and failover incur no new fee. Node fees are separate from the artist’s price and network fees. The template does not automate billing.

### One sale, one fee

The buyer chooses any authorized download source. Before adding a replica, agree its share **of the fee**. The total shares cannot exceed that fee. The sales node must fund any shortfall separately or decline the arrangement. Free DotTape has no fee to split.

On a **€10 net sale at 5%**, the publisher keeps **€9.50**. For example, the sales node keeps €0.30 and two replicas receive €0.10 each. This 60/20/20 split is illustrative. A replica advertising 8% for its own sales adds nothing to this sale.

![A cassette and a receipt for a €10 net sale. The publisher keeps €9.50. The €0.50 fee is split into €0.30, €0.10 and €0.10.](../figures/sale.svg "Fig. 13 · A single fee shared by three nodes")

Keep a private, unique sale ID and the agreed split. Count a sale once even if two nodes report it. After a refund, recalculate the percentage on the remaining net amount and post only the difference under the original terms. A fixed fee applies once per accepted publication, regardless of copies sold. Never start a second sale during failover.

## Publish and verify

1. The publisher identifies the complete set of required assets, including recordings on both sides, spoken material and required artwork or notes. Confirm permission to store and serve each asset through every proposed replica.
2. Place the same immutable manifest and all required bytes on at least two independently operated nodes. A redirect to the original host, an empty cache or two front ends backed by a single storage service do not establish redundancy.
3. Exercise each path with the other node unavailable. Check access, read the full objects and compare them with trusted expectations. If any required asset depends on the failed node, leave the edition pending.
4. Distribute the verified record through independent registry read endpoints before advertising the edition as available. DotTape would retain authority over registry updates. Readers could verify a current signed snapshot from a surviving endpoint without contacting a central writer. The trust model, signing format and expiry policy remain open.

An edition whose permissions prohibit replication can still exist as a standalone tape. Registration cannot create rights the publisher lacks.

```mermaid
%% Fig. 23 · Can each node serve the whole edition?
%% Test each node with the other offline. If either path lacks a required asset, publication stays pending.
flowchart TD
  focus["Test both nodes alone"] --> a["Both intact"]
  focus --> b["Missing file"]
  a --> c["List edition"]
  b --> d["Pending"]
```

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

## Downloading the complete .tape

For each authorized download, keep the exact finished `.tape` on at least two independent nodes before advertising availability. Bind the edition, representation, byte length, SHA-256 of the entire archive, block size and ordered block hashes to a signed record outside the file. The edition digest alone cannot identify a ZIP byte for byte. Test a full download with each node offline in turn, including discovery and access checks. A direct link to one host alone cannot provide this guarantee.

If a node stops halfway, a federation-aware client keeps only verified blocks. It checks that the grant is still valid for the other node and requests the missing bytes using [HTTP Range](https://www.rfc-editor.org/rfc/rfc9110.html#section-14). Accept a partial response only if the range, total size and block hashes match. A full response replaces the partial download. Verify the complete file hash and validate the tape before releasing it. A withdrawal stops the download. Streaming permission alone never authorizes a file download.

The local HTTP test in `scripts/federation-download.test.mjs` interrupts a transfer of the illustrated *Harbour Lights* archive and checks recovery on a second server. It assumes a trusted record and tests public downloads only.

## Repair and withdrawal

Periodically test each path from outside its network. Before a planned shutdown, bring a replacement online and verify it while both original nodes are still available.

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
