# RFC 0011 · Federation continuity

**v0.2 proposal for discussion.** If DotTape closes, a reader with an authentic copy should still be able to validate its bytes. Restricted services still need current authority.

## Hand over the registry

DotTape should regularly export signed snapshots to independent operators. Include edition and representation digests, authorized locations, revision, previous snapshot hash, expiry, withdrawals and a succession policy. Separate restricted records from public exports. Exclude recipients, key material and sales data.

Each reader starts with a trusted verification key. Require signatures from both outgoing and incoming keys for a planned rotation. If the custodian disappears, accept a successor only under a previously signed recovery rule. A proposed threshold is two of three independent trustees. Without a trusted transition, stop accepting updates. Reject rollback, expired records and competing histories. Freeze affected discovery until a signed resolution accounts for both branches.

Before retiring a node, confirm rights and [private delivery consent](/rfc/0010/). Verify complete retrieval and independent authorization with each node offline in turn, including a failure of shared infrastructure. Delisting removes a location from discovery. A rights withdrawal must stop the affected uses across every operator.

## Copy 17 and a network move

A [certificate migration](/rfc/0004/) must bind the old and new records to one serial, edition and confirmed holder. Require signed issuer evidence, proof of control or an approved recovery process, and retirement of the old binding before activating the new one. If a wallet is lost, pause affected transfers pending verification. Reject duplicate claims. Preserve the latest confirmed transfer, end the former holder’s dependent grants and keep private messages with their recipients.

## A sale reported twice

If a backup reports the same sale after a failure, reconcile the unique sale ID against the original [sales node agreement](/rfc/0002/). On €10 net at 5%, allocate €0.50 once. A €4 net refund reduces the fee to €0.30. Record only the €0.20 adjustment once per refund ID and update each share. Never bill again for a download. Disputed amounts remain pending review.

```mermaid
%% Fig. 32 · One fee after a failover
%% Two reports with the same sale ID incur one €0.50 fee. A €4 refund reduces it by €0.20 to €0.30.
flowchart TD
  a["Sales node"] --> focus["Same sale ID"]
  b["Backup"] --> focus
  focus --> c["One fee €0.50"]
  c --> d["Refund €4"]
  d --> e["Final fee €0.30"]
```

**Recommended decision.** Publish a signed succession rule and test restoration before admitting a registry to the federation. A surviving server cannot appoint itself custodian.

[Discuss the six proposals on GitHub](https://github.com/dottape/dottape.dev/issues/1).
