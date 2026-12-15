# RFC 0015 · DotTracks for useful service

**Optional DotTape Network experiment.** DotTracks are non-transferable service points. DTK is a provisional abbreviation. Opening a tape, using the v0.2 format and joining the [peer network](/rfc/0013/) require no points.

## What counts

A listener volunteers two devices to help preserve *Harbour Lights*. Both store the same authorized copy. The account receives one storage credit. If the laptop also delivers missing blocks to another listener, the verified delivery counts separately.

```mermaid
%% Fig. 18 · One allowance across devices
%% Verified storage and useful uploads are combined for the account before applying the daily limit.
flowchart TD
  focus["Verified service"] --> stored["Storage"]
  focus --> sent["Upload"]
  stored --> total["Account total"]
  sent --> total
  total --> cap["Max 3 DTK / day"]
```

- **Storage.** Credit 0.10 DTK per eligible copy for each verified 24 hours of [availability](/rfc/0014/). Count overlapping hours once. Double only storage time classified as rare by the network.
- **Upload.** Credit 1 DTK per decimal GB (1,000,000,000 bytes) of unique useful data verified as delivered. Exclude protocol overhead, self-transfers, rejected blocks and duplicate receipts. Never multiply upload credit for rarity.
- **Limit.** Combine all devices under one account. Preserve fractions of verified time and bytes without rounding each packet. Apply the proposed ceiling of 3 DTK per account per UTC day after combining both activities. Excess earns nothing.

For this trial, group storage by account and exact archive digest. If several devices pass the same check window, count that window once. An independent verifier must publish the scarcity rule and flag the archive before a window starts. Without a current flag, apply the ordinary rate. The threshold is open for review.

## Check the result

One rare copy available for 24 hours earns 0.20 DTK. Delivering 750 MB earns 0.75 DTK. The account earns 0.95 DTK. If a third device delivers another 2.50 GB that day, the total stops at 3 DTK. A second claim for the same delivery adds nothing.

```mermaid
%% Fig. 36 · Why 0.45 DTK earns no credit
%% The account starts with 0.95 DTK. Another 2.50 GB brings the calculation to 3.45 DTK, of which only 3 DTK count that day.
flowchart TD
  a["0.95 DTK"] --> b["+ 2.50 GB"]
  b --> c["3.45 DTK"]
  c --> focus["3 DTK credited"]
```

Require [verifiable evidence](/rfc/0016/) before crediting service. Hold disputed claims under the [review process](/rfc/0018/). Bonuses for 30 consecutive days or emergency preservation remain paused.

## Community question

Should every device receive its own allowance?

Keep one daily limit per account. Test how often legitimate volunteers reach it before changing the rate.
