# ADR 0002 · Separate resource profiles

**Experimental decision for M1 · 14 December 2026 · referenced profile proposed**

## Problem

A band wants a download that plays on a disconnected train. A curator may have permission to refer to recordings but lack permission to distribute them. One unconditional promise of offline playback would exclude the second case.

## Decision for the local experiment

Use a self-contained ZIP32 STORE archive for v0.1. The manifest describes both sides, identifies each local PCM WAV recording and commits to its bytes with SHA-256. A reader can inspect and play the edition without resolving external resources. The specification defines exact path, size, timing and signature checks.

Storing every entry uncompressed lets a browser inspect byte ranges without a decompressor. The 256 MiB archive limit keeps the experiment bounded. Long stereo recordings can reach this limit well before either side runs out of time.

## Illustrated editions

An edition can carry the creator’s visual design and writing under the experimental `illustrated` profile. The profile keeps images, booklet and recordings in the same archive so a reader can unfold the insert offline. Text remains available without interpreting an image. An existing `self-contained` file needs no changes. The specification defines the new inventory and limits.

## Compression direction

Keep the archive seekable and compress each recording independently. RFC 0005 proposes FLAC and Ogg Opus representations for the next interoperability experiment. This changes media validation, timing and signature handling. The v0.1 archive limit and WAV requirements remain in effect.

## Proposed referenced profile

A standalone manifest could identify external resources and keep their positions visible if resolution fails. It would need explicit consent to contact an origin and rules for missing or changed resources. This profile remains outside the Playground.

## Alternatives and costs

- A single self-contained profile simplifies offline checks but increases transfer size and requires permission to distribute every bundled asset.
- References alone keep packages small but tie playback to changing availability and authorization.
- Mixed packages might reduce duplication. They need a precise rule for missing resources and clear disclosure of which tracks work offline.

## Evidence needed

Try the same edition with an absent resource, a changed recording and a disconnected reader. Compare the sequence and the diagnostics in each case. Document permissible fallback, media types, digest scope, path normalization, decompression limits and when a network request is allowed. Resolve what changes edition identity when packaging changes. Record the results before expanding the profile or reserving a media type.
