# RFC 0008 · The last frame on a side

**v0.2 proposal for discussion.** [v0.1](/rfc/0001/) still adds integer milliseconds and limits the ZIP to 256 MiB. Its format names describe time available. They do not promise that a full recording fits.

## One clock for the edition

For each item store the master’s audible frame count and sample rate. Express authored silence as an exact duration too. Sum the fractions `frames / sampleRate` from the start of each side before rounding. Reject overrun and pad unused time with silence. A turn at time `t` lands at `capacity − t`. Round only for display and at output boundaries.

A clip of 48,023 frames at 48 kHz rounds to 1,000 ms. Repeating it 900 times gives **900,431.25 ms**. Reject it on one C30 side, even if the display says 15:00. Accept exactly 900 seconds.

```mermaid
%% Fig. 29 · Why a C30 can overflow at 15:00
%% Rounding each of 900 clips gives an apparent 15:00. The exact sum exceeds the side by 431.25 ms.
flowchart TD
  focus["900 clips"] --> a["Rounded"]
  focus --> b["Exact sum"]
  a --> c["15:00"]
  b --> d["+431.25 ms"]
  d --> e["Reject"]
```

## Compare encodings

Verify [FLAC and Ogg Opus](/rfc/0005/) against the same master timeline. Check FLAC frames at the source rate. At 48 kHz map each cumulative boundary to the nearest frame, rounding ties up. Subtract adjacent boundaries to obtain the required Opus length after pre-skip and end trimming. Exclude seek pre-roll. Reject a mismatch. When a repeated asset would need two different lengths, supply separate matching encodings or reject the representation.

| C90 | 90 min |
| --- | ---: |
| PCM 44.1 kHz × 16 bit × 2 | 952 560 000 B |
| Opus ≈ 160 kbit/s | ≈ 108 000 000 B |

These estimates exclude artwork and packaging. Measure FLAC on real recordings.

**Recommendation for review.** Trial ZIP32 STORE up to 2 GiB (2,147,483,648 bytes including headers). Keep entry, image and metadata limits. Verify lengths and offsets before allocation, hash incrementally and decode in bounded windows. Never label a partial read verified. Before adoption measure peak memory, start time, seeking and uninterrupted playback on phones, desktop and web with a full illustrated C90.

[Discuss the six proposals on GitHub](https://github.com/dottape/dottape.dev/issues/1).
