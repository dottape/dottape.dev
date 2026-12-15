# RFC 0001 · How should a side be timed?

**Approved cassette lengths and playback model · 14 December 2026 · experimental v0.1 implementation of DT-02**

## Question

Can two independent implementations agree that a side fits without decoding any audio? A difference in rounding could force a curator to shorten a pause they put there on purpose. The experimental profile compares each side with the same integer millisecond budget. Each side contains at least one entry. A side can consist entirely of silence. Entries follow one another without overlap.

A reader checks each declared audio duration against the frame count and sample rate in the PCM WAV header. Round each recording to the nearest millisecond, with ties rounded up. Reject a mismatch. Add the validated durations and every pause on that side. The silence-only fixture below isolates the arithmetic.

## Choose the turn

The creator picks one of three formats for the whole edition. The number gives the total minutes across both sides. The file stores just the millisecond limit for one side.

| Format | Minutes per side | `sideCapacityMs` |
| --- | ---: | ---: |
| C30 | 15 | 900000 |
| C60 | 30 | 1800000 |
| C90 | 45 | 2700000 |

Suppose a C30 has two minutes left on Side A and the next song lasts three. The creator can open Side B with it, change the selection or choose a longer format. The player cannot split the song, move it automatically or borrow a minute from Side B. Unused tape after the last entry runs silently to the physical end. A pause written into the sequence counts toward the limit.

## One position on the tape

Keep the selected side and the playhead position locally against the edition digest. Reopening the same edition resumes where the listener stopped. The signed file stays unchanged. On a turn, the position on the opposite side is `sideCapacityMs − positionMs`, even in the blank tail. On a C60, 10:00 on A becomes 20:00 on B. Turn again without moving and A reads 10:00. At 30:00 on A, B starts at 00:00.

Fast-forward and rewind move continuously along the selected side. There is no direct seek, track skip or shuffle. Reverse playback lets the listener hear the same side backwards, down to the audio samples. It stops at the beginning. Auto-reverse is a separate choice. At the physical end of forward playback it turns the tape and plays the other side normally from zero. The Playground performs one turn per activation to avoid a loop.

## Smallest experiment

Give both sides a budget of 900,000 milliseconds. Use a single silence entry on each side so there is no uncertainty about decoder behavior. Sum positive integer durations in order, starting at zero for each side. Accept equality. Report the first overfull side in the test result.

| Case | Side A (ms) | Side B (ms) | Result |
| --- | ---: | ---: | --- |
| Exact fit | 900,000 | 1,000 | Both fit |
| One extra millisecond | 900,001 | 1,000 | A exceeds its budget |

The second case catches a reader that checks total duration only. The fixture diagnostic code is local to this test. The specification defines the manifest fields.

```mermaid
%% Fig. 22 · One millisecond over on A
%% On a C30, 900000 ms fits on side A. One more millisecond fails even with space left on B.
flowchart TD
  focus["C30 · Side A"] --> a["900000 ms"]
  focus --> b["900001 ms"]
  a --> c["Fits"]
  b --> d["Over limit"]
```

## Alternatives

Integer milliseconds are easy to compare but can lose fractions of a sample interval. Counting samples is precise at a known rate but complicates mixed-rate tapes. Rational time could preserve precision at the cost of more complex arithmetic. Rounding each entry can produce a different total from rounding once per side.

## Review questions for later versions

- Should tools offer to repair mismatched durations during authoring? How should a repair affect the edition identity?
- Do crossfades subtract overlap, and how should a reader that cannot reproduce them respond?

## Acceptance evidence

Before a stable release, compare independent calculations for the two fixtures, mixed sample rates, many short clips and a missing duration. Include overflow bounds and a case that distinguishes rounding policies. Document any change to draft data and how an older reader should respond. A timing result alone says nothing about content integrity, permission or playable audio.
