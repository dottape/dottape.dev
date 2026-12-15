# Public catalog pilot

The [DotTape](../../README.md) demo registry lists three public v0.1 archives. [Network](https://network.dottape.dev/) shows which replicas are ready. The [catalog](https://registry.dottape.dev/) lets you choose where to download. See the [operator guide](production.md) for the deployed D1 read path and [Cloudflare node template](https://github.com/dottape/node-cloudflare) for the replica software.

Independent operators can [register a node](https://dottape.dev/nodes/) with their own public HTTPS origin. Follow the [application checklist](admission-proposal.md) to prove control and test delivery. The two managed demo nodes already have grants. New operators need a separate publisher grant for each replica.

```mermaid
flowchart LR
  A["Approved archive"] --> B["DotTape replica"]
  A --> C["Unstream replica"]
  B -->|Full deliveries| D["Downloads by node"]
  C -->|Full deliveries| D
  E["Recognized public copy"] -->|Consent and qualifying playback| F["Plays by player"]
```

[Open Analytics Live](https://stats.dottape.dev/) publishes both breakdowns separately. A player can recognize a local copy without knowing which node delivered it.

## Local simulation

The following exercise is the isolated local experiment for RFCs 0002, 0009 and 0011. Run in a separate SQLite database with Node 24. No production endpoints, DNS changes, login database, listening events or audio storage. Studio exports stay off the network. A publisher or authorized curator must separately clear public indexing, hosting and complete public downloads for the named node, archive and validity period. The demo simulates that decision for one known public fixture.

## Admission contract

1. A trusted operator approves an operator ID, service ID, purpose and exact HTTPS origin. A node serves files. An embed host may request permission to frame and control a player. Never infer one role from another or authorize sibling domains. Verification is a one-time random challenge under the exact origin, valid for 15 minutes. A successful check lasts at most 30 days. Reissue to renew. Revoke a compromised origin immediately. The local adapter maps only a pinned test origin to loopback. Production would need isolated HTTPS verification with restricted egress, periodic renewal, operator review and an audit log.
2. A public node must also match the experimental node descriptor. The registry builds the download path from the archive digest. Accept no remote redirect or arbitrary asset URL. Fail closed if a file, hash, byte range or policy check fails. The pilot expires a positive probe after one hour. Recheck before expiry or suppress the location. A second verified location does not establish operational independence.
3. Accept public metadata only from an independently approved archive. Omit private copies, recipients, personal messages, listening data, tokens, private URLs and accounts. Never crawl a bucket or accept an unsolicited catalog from a node. Read publisher and contributor claims as credits. A name or local party ID cannot merge identities across editions. Only an explicit, independently reviewed profile link may join them. Keep v0.1 credits at edition level. Use the edition, side and position for a track occurrence, including repeated recordings.
4. Index every delivery separately. An edition can have several encodings and each encoding may have several archives. One lost Opus copy cannot be replaced with FLAC. On withdrawal remove affected locations from discovery immediately. The operator must also disable delivery at the source. Domain revocation invalidates all its placements. Reenrollment alone must never reactivate them.

The local read model answers author, recording, edition, archive and node queries. All filters are exact and cumulative. It exposes only fresh, authorized locations. A browser must still check its own limits, format and permissions. Media URLs in this pilot do not extend Unstream Embed v1’s origin list or its 64 MiB remote limit. A future player policy needs separate reviewed parent origins in CSP and postMessage, and a distinct media policy in connect-src with exact authorized archive paths. Never authorize every subdomain by wildcard.

## Still open

Who verifies first artist keys and publisher mandates? Start with manual review and show the source of each claim. What happens when DotTape is unreachable? Require signed, expiring, rollback-resistant snapshots and independent recovery tests before advertising federation. The local SQL view is not a signed snapshot. No automatic billing or rights certification is implied.

## Replay the local node check

Use the updated node template on loopback. Prepare its local R2 storage with the cleared **On the way home** v0.1 demo and its release marker following the template instructions. The optional CLI pins this exact archive by digest. No external repository is required for the DotTape build or tests.

1. Choose a temporary directory outside source control. Set `DB` to an unused SQLite filename there, `DEMO` to the demo archive, and `PORT` to the local node port.
2. Run `mise exec -- node scripts/federation/local.mjs issue "$DB" > /path/to/temporary/domain.txt`. From the template directory, run `npx cf r2 objects put verification/domain.txt --bucket-name TAPES-dottape-node --local --file /path/to/temporary/domain.txt` against the same local persistence as the node.
3. Run `mise exec -- node scripts/federation/local.mjs check "$DB" "$PORT" "$DEMO"`. The local transport simulates `https://tapes.unstream.app`. All requests go to `127.0.0.1`. The output contains verified locations, track occurrences and credits. The demo has no author credits. Remove the proof from local storage after verification.
4. Run `mise exec -- node scripts/federation/local.mjs lookup "$DB" node unstream`. Other filters are `recording`, `archive`, `author` (reviewed profile ID) and `edition`. The trial requires a healthy observation in the past five minutes. It has no scheduled polling. Repeat steps 2 and 3 to refresh the fixture.
5. For a reviewed reporting batch, see [analytics](analytics.md). The isolated fixture grants no reporting rights. To test consent, attribution, failover and withdrawal on synthetic data, run `mise exec -- node --test scripts/federation*.test.mjs`.

The trusted review API is in `registry.mjs`. Its publication grant binds one node and archive to separate public indexing, hosting and download decisions with an expiry in Unix milliseconds. Optional `analyticsFrom` is the earliest approved instant for a public reporting period. Calling `linkProfile` attests an independently reviewed public attribution for that edition and party, including approval to show the author in aggregate results where reporting is permitted. Pass null to unlink. Each health probe reads liveness, readiness and two aggregate gauges, independent of the audio checks. Schedule sparingly before any hosted trial, since readiness probes and archive verification can incur storage operations.
