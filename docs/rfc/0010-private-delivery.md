# RFC 0010 · Private delivery and recovery

**v0.2 proposal for discussion.** These rules concern delivery outside the signed tape. The v0.1 archive stays unchanged.

## Before the first invitation

A tape stays on the sender’s device until an explicit invitation. Check [rights for every contribution](/rfc/0009/) and each proposed destination. Encrypt the listening material, downloadable archive and dedication separately before upload. A listening key must never unlock the archive. Keep identities, messages, keys and invitation secrets out of public records.

[DotTape only](/rfc/0002/) requires a local original and explicit consent after an outage warning. Obtain the sender’s authorization before adding or replacing any operator. Claim federated availability only after two independent nodes can each deliver and check access alone.

## Accept and recover

Bind a single-use invitation to one verified recipient. It expires seven days after issue or earlier if authority ends. Opening the link consumes nothing. Accept exactly once across all nodes. If coordination fails, wait. Grant private online listening by default. Offline use, download and further sharing need separate approval.

To replace a lost phone, use an authorized device or a personal recovery code to unlock a protected key backup. Recheck the grant and exclude the lost device. Rotate keys for future delivery and reissue access only to authorized devices. If a content key leaked, encrypt affected material again under a fresh key. Account login alone is insufficient. Without either recovery path, a new invitation depends on the sender retaining the files and rights.

```mermaid
%% Fig. 31 · Two ways to recover the keys
%% An authorized device or a personal recovery code unlocks the backup. Check the grant and exclude the lost phone before reissuing access.
flowchart TD
  a["Device"] --> focus["Unlock backup"]
  b["Code"] --> focus
  focus --> c["Check grant"]
  c --> d["Exclude lost phone"]
```

## Example and rejection checks

After [copy 17 changes hands](/rfc/0003/), refuse new sessions tied to the old holder. The original recipient keeps the dedication separately. A holder-bound offline permit expires within 24 hours of issue, sooner if the underlying right ends. Require online verification for immediate revocation. Reject replayed invitations and stale evidence.

For deletion, block new access, record the withdrawal and track removal of affected ciphertext and keys from each replica and backup. A returning node must check withdrawals before serving. Keep deletion pending while evidence is missing. Previously exported clear files cannot be recalled.

**Recommended decision.** Require evidence of deletion from each operator before reporting completion, even during an extended outage.

[Discuss the six proposals on GitHub](https://github.com/dottape/dottape.dev/issues/1).
