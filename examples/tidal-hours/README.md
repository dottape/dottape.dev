# Tidal Hours · portable-alpha1 lab

A local C90 with six original, procedurally generated instrumental movements. Side A moves from *Mooring Lights* to *Glass Buoys* and *The Last Ferry*. Side B continues with *Soundings*, *Eastward Current* and *Apricot Sky*. Each movement contains 43,200,000 stereo frames at 48 kHz. Five PNGs provide a cover, spine, side labels and booklet.

This [DotTape](../../README.md) experiment exercises [v0.2 portable-alpha1](../../spec/v0.2/index.md). The lab builds both representations. [Studio](../../apps/studio/README.md) exports either codec locally, with a new temporary signing key for each export. Use the lab to compare two representations of one signed edition.

```mermaid
flowchart LR
  A["One C90 edition"] --> B["FLAC archive"]
  A --> C["Opus archive"]
  B --> D["Verify decoded PCM hash"]
  C --> E["Verify audible length"]
  D --> F["Copy 17 simulation"]
  E --> F
```

## Run from the repository root

Use the repository’s Node 24, Python 3.10+, a C11 compiler, FFmpeg and ffprobe with FLAC and libopus support. The local schema check uses Ajv 8.20.0. The current pnpm workspace already includes it indirectly. In a separate environment, point `NODE_PATH` at a directory containing Ajv 8. No runtime or site dependency is required.

```sh
export NODE_PATH="$PWD/node_modules/.pnpm/node_modules"
python3 scripts/v02/render.py
mise exec -- node scripts/v02/tape.mjs build
mise exec -- node scripts/v02/copy-demo.mjs
python3 scripts/v02/listen.py
```

Open `output/c90/listen.html` in a browser with native audio support, then choose a generated archive. The offline demo is tied to these two files and keeps its position for the current page. For an independent check run the verifier again. Keep each signed delivery record next to its ZIP.

```sh
mise exec -- node scripts/v02/tape.mjs verify output/c90/*.tape
```

For a quick smoke test, render three seconds per movement into a separate directory. This shortened fixture leaves the rest of each side silent. Use the full version for the listening demo.

```sh
python3 scripts/v02/render.py --seconds 3 --out output/c90/test3
mise exec -- node scripts/v02/tape.mjs build output/c90/test3 output/c90/quick 3
```

The Python archive helper checks ZIP structure, CRCs and the full decoded audio using a temporary directory. Node checks canonical metadata, both schemas, asset hashes, timing, credit coverage and signatures. Keep free space for the source media, both archives and one temporary track. Use trusted local fixtures for this experimental tool.

## What to compare

The [signed snapshots](../../conformance/v0.2/tidal-hours/) record one full run. FLAC took 169,630,055 bytes and Opus took 109,147,613 bytes including artwork and metadata. A rebuild generates fresh test keys in memory. Their public half is part of the editorial object, so compare edition digests **within** a run. ZIP timestamps and local encoder versions may also change archive bytes. No private key is exported.

- One edition, two representation digests and two detached archive records. Decoding the FLAC must reproduce the source PCM hash. Opus must have the same audible length.
- Mira and Sol are fictional. The simulated producer permission for B2 omits download, which withholds the entire commercial download in both formats. These local conformance files have no commercial authorization.
- Copy 17 is a local simulation referring to the two verified records. The test encrypts a fictional dedication in memory, checks its recipient binding and discards the key. It performs no network, wallet or token operation.
- [The specification](../../spec/v0.2/index.md) and [the RFC discussion](https://github.com/dottape/dottape.dev/issues/1) track remaining design decisions. This is a lab result for one synthetic score, not a general compression benchmark.

## Recreate the illustrations

The small PNG assets are checked in. To regenerate them optionally set `PLAYWRIGHT_MODULE` to an existing Playwright module with Chromium installed and run `mise exec -- node scripts/v02/artwork.mjs`. Font rendering can vary by machine. Regenerate the signed archives after changing any art.
