# RFC 0018 · Who reviews a network credit?

**Optional [DotTape Network](/rfc/0013/) proposal, separate from v0.2.** A volunteer can challenge a decision without disclosing listening habits in public. The [project’s governance](/governance/) remains independent of account balances. Points carry no voting rights.

## From evidence to appeal

Publish the rule version, limits and appeal channel before a trial. Apply changes prospectively. Keep the evidence needed for review under the [privacy rules](/rfc/0017/).

| Step | Responsible party | Action |
| --- | --- | --- |
| Verify | Independent verifier | Check [evidence](/rfc/0016/) and deduplicate claims across devices before crediting an account |
| Hold | Trial operator | Isolate the disputed amount, notify the contributor privately and explain the reason |
| Appeal | Reviewer independent of the original decision | Examine the contributor’s evidence and issue a reasoned decision |
| Correct | Account operator | Release the hold or record one linked reversal, preserving the original entry |

A phone and a laptop submit the same receipt. Reject the duplicate. Owning two devices alone gives no grounds for suspension. If evidence suggests coordinated false deliveries, hold the disputed claims. Never let an operator approve its own appeal. Reject a second reversal of the same credit.

```mermaid
%% Fig. 39 · Appealing one disputed credit
%% Only the disputed credit is held. An independent reviewer considers the appeal. The operator then releases the credit or records one reversal.
flowchart TD
  a["Credit on hold"] --> b["Appeal"]
  b --> focus["Independent review"]
  focus --> d["Release"]
  focus --> e["Reverse once"]
```

## Keep points separate from money

The [sales node](/rfc/0002/) charges one agreed fee and pays replicas from it. Neither serving a block nor earning [DotTracks](/rfc/0015/) creates another sale, royalty or publisher charge. DTK is provisional. No token price, cash redemption, transfer or minting is proposed.

Report aggregate verified service, credits, holds, reversals and documented costs in [Open Finance](/open-finance/). Separate point totals from currency. Suppress small groups that could identify participants. Never publish individual activity or appeal records.

Future uses might include services, artist support or preservation. Each needs funding, explicit rules and separate approval before anyone can spend points. The [roadmap](/roadmap/) permits a test network only after review of rights, privacy, abuse controls and funding.

## Community question

Should a disputed upload freeze the whole account? We recommend holding only the contested credit and preserving access to an independent appeal.
