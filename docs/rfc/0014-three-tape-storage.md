# RFC 0014 · Three places on the shelf

**Optional [DotTape Network](/rfc/0013/) proposal.** Your library can hold as many tapes as your device allows. The app can share at most three archives per device. All three slots start empty.

![A rack holds two tapes chosen by the listener. A third tape waits over the empty slot until the listener accepts a suggestion.](../figures/slots.svg "Fig. 17 · Two choices and one invitation")

## Who chooses?

Use slots 1 and 2 for personal picks. Reserve slot 3 for a suggested edition with few available peers. Show its title, exact size, permission expiry and reason for selection. Wait for explicit acceptance. A declined suggestion leaves the slot empty. No automatic replacement.

One slot holds one exact archive. FLAC and Opus take two places if shared together. A partial download reserves its slot but cannot earn storage credit. Count overlapping availability of the same archive only once per account across devices. A backup creates no new certified copy.

```mermaid
%% Fig. 35 · One edition takes two slots
%% Sharing both versions of one edition occupies the two personal slots. The third is reserved for a suggestion.
flowchart TD
  a["One edition"] --> b["1 · FLAC"]
  a --> c["2 · Opus"]
  b --> focus["2 of 3 occupied"]
  c --> focus
```

## What fits?

Three archives the size of the [Tidal Hours experiment](/spec/v0.2/) would need about **327 MB in Opus** or **509 MB in FLAC**, excluding working space. The experiment is a size reference only. Its simulated permissions exclude public distribution.

Before accepting, check free space, the user’s byte budget and [sharing rights](/rfc/0017/). Reject the fourth archive even with free space. If storage runs low, pause and ask which managed replica to remove. Never delete a library original.

**Desktop controls.** Show upload volume and limits. Sharing after closing the window requires prior consent and a visible control to stop it. Pause stops transfers and announcements immediately. Quitting stops the service. When resuming, recheck permissions before advertising.

**Community question.** Should users fill the third slot themselves? We recommend reserving it for rare editions during the trial. Measure how often suggestions are accepted and whether availability improves before making the rule permanent.
