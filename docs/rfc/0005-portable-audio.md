# RFC 0005 · Portable audio and WebAssembly

**Proposed design · 14 December 2026**
**Required targets** — Android, Apple devices, desktop and a WebAssembly player on the web.

An artist leaves a two-second silence before the closing song on Side A. A listener should hear that pause exactly once, whether the file is a lossless download on a laptop or a smaller copy on a phone. An encoder delay, a device sample rate or a slow read should never add time to the written sequence.

## Scope and status

DotTape defines files and tests that independent readers can share. A downstream application provides the listening experience. The Playground has a diagnostic PCM preview. It does not yet decode compressed audio or run a WebAssembly player.

The approved direction is to keep ZIP STORE and pursue FLAC for lossless delivery and Opus for smaller downloads. The following profile names, packaging rules, signature changes and implementation architecture are proposals. The experimental v0.1 reader continues to accept PCM WAV only. Introduce a new version or profile before shipping incompatible bytes.

## Two encodings, one authored sequence

| Proposed representation | File inside the archive | Purpose |
| --- | --- | --- |
| Master | Native FLAC (`.flac`) | Preserve the original PCM samples for lossless listening |
| Portable | Ogg Opus (`.opus`) | Reduce transfer and storage costs with lossy compression |

Use one representation per self-contained download. Avoid making a listener download both. Keep each recording as an individually addressable STORE entry. A reader can locate it by offset without decompressing the rest of the archive. Keep decoders in the reader distribution. Never load executable code from a tape.

Test 16-bit mono and stereo FLAC at 44.1 and 48 kHz first. For Opus, start with a single logical Ogg stream per recording and compare 128, 160 and 192 kbit/s targets on the same material. These test settings do not prescribe a release bitrate. See [FLAC, RFC 9639](https://www.rfc-editor.org/rfc/rfc9639.html) and [Ogg Opus, RFC 7845](https://www.rfc-editor.org/rfc/rfc7845.html).

### Timing and identity

Measure audible duration before device resampling. For FLAC, check decoded frame counts against the stream metadata. For Opus, account for pre-skip, the initial granule position and end trimming on the 48 kHz timeline. A seek needs decoder pre-roll without replaying that material to the listener. Apply the edition’s timing rule to the resulting duration. Keep codec padding separate from authored silence.

```mermaid
%% Fig. 26 · Measuring the music before resampling
%% Count decoded frames for FLAC. For Opus, account for the start and end trims at 48 kHz. Apply the same timing rule to the audible duration in either case.
flowchart TD
  flac["FLAC"] --> b["Count frames"]
  a["Ogg Opus"] --> c["Trim at 48 kHz"]
  b --> focus["Audible duration"]
  c --> focus
  focus --> e["Timing rule"]
```

In v0.1 the signed manifest commits to exact asset hashes. Transcoding changes the digest and invalidates the old signatures for the changed file. A future design could sign the editorial sequence once and have an authorized publisher separately sign a mapping from its digest to each representation, its recording IDs, durations and exact file hashes. Verify both bindings. A matching title, duration or edition ID alone cannot establish equivalence. Keep a remaster distinct from a new encoding. Resolve signing authority and revocation before using such mappings for certified copies.

## Reader architecture to evaluate

Share archive checks, digest verification, sequencing, seeking and codec test vectors across platforms. Evaluate a portable core compiled natively for installed applications and to WebAssembly for the web. Keep audio output, storage, interruptions and device controls in platform adapters. The implementation language and decoder libraries remain open.

```mermaid
%% Fig. 08 · Proposed playback paths
%% A shared reader handles verification and timing. Native apps send audio to the device. A browser worker runs the Wasm decoder and passes PCM to an AudioWorklet.
flowchart TD
  focus["Shared reader and timeline"] --> native["Native build"]
  focus --> wasm["WebAssembly worker"]
  native --> device["Platform audio output"]
  wasm --> web["AudioWorklet"]
  device --> os["Android · Apple · Desktop"]
  web --> browser["Web browser"]
```

On the web, run bounded reads, validation and incremental decoding in a worker. Queue short PCM blocks for an [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet). Keep file I/O and signature checks off the audio rendering thread. Test a path using transferable buffers without requiring shared memory. [Web Audio design patterns](https://developer.chrome.com/blog/audio-worklet-design-pattern) describe the worker and worklet boundary.

The existing Playground reads the entire file into memory with a 256 MiB cap. Before increasing that cap, test a reader that hashes assets in chunks, verifies them before playback and reads the same immutable bytes for decoding. Bound the queue, reject malformed frame counts and cancel pending reads on seek or file replacement. A long edition should increase processing time without requiring an equally large PCM allocation.

## Compatibility matrix

The platform families are required. The initial device list below is proposed. Minimum OS versions, browser versions and additional Apple device families remain open. No target has passed compressed playback conformance yet.

| Target | First tests | Evidence needed |
| --- | --- | --- |
| Android | Phone and tablet | Open a local document, seek, interrupt audio and resume on a low-memory device |
| Apple devices | iPhone and iPad | Test native file access and both encodings on physical devices, including an audio route change |
| Desktop | macOS, Windows and Linux | Test both representations offline, including long files and output device changes |
| WebAssembly | Safari, Chromium and Firefox, including mobile Safari and Chrome for Android | Decode both encodings through Wasm with native media decoding disabled in the test harness. Check startup, seeking and playback after a user gesture |

[Android’s media table](https://developer.android.com/media/platform/supported-formats) lists FLAC and Ogg Opus decoding. [WebKit’s Safari 18.4 release notes](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/) scope Ogg support to specific Apple OS versions. A browser playback result cannot certify a native app. Test the actual container and decoder path on each target. Keep a bundled decoder path available where the system cannot handle the format.

## Acceptance examples

1. On a C30, encode a 1,000 ms introduction, 2,000 ms of explicit silence and a 1,000 ms song. Side A has 896,000 ms of blank tape. Filling that tail exactly fits. Adding 896,001 ms fails even if Side B is nearly empty.
2. Interrupt playback at 1,500 ms. Resume through the remaining 1,500 ms of silence and the song, then enter blank tape. Turn at 4,000 ms to reach B at 896,000 ms. Test decoder seeking internally without exposing a scrubber or track jumps.
3. For FLAC, compare decoded samples to the source before resampling. For Opus, verify audible frame counts, channel order and boundaries. Use listening tests for quality.
4. Swap two recordings of identical duration, alter a hash and truncate the final frame in separate cases. Reject each before presenting the file as verified. Report an unsupported decoder separately from corruption.
5. Repeat with a full-length stereo edition exceeding 256 MiB in the proposed reader. Record the device, OS, reader version, decoder, peak memory, startup time, seek latency and underruns. Repeat offline with the application and tape already available.

Publish compatibility claims only for tested combinations. Retain the existing signed v0.1 fixture as a regression case throughout the evaluation.
