# Listen with Unstream

Unstream is the first official app for listening to `.tape` files. On the demo cassette *On the way home*, four notes on Side A get an answer on Side B. You decide when to turn the tape.

[Open Unstream](https://unstream.app/?tape=demo)

## Hear the reply

The demo opens paused. Press **Play**. When the counter on Side A reaches **00:20**, choose **Flip tape**, then press **Play** again. The head stays in place. On this C30, that puts you at **14:40** on Side B, just in time for the reply.

Try winding in either direction during playback to hear the recording at 6×. From pause, the tape winds silently at 120×. Those speeds are choices in Unstream’s Blueprint player.

## Bring your own tape

Choose **Open .tape** in Unstream or try a [sample cassette](/examples/). The [Playground](/playground/) is DotTape’s reference tool for checking files. Its own audio preview works independently of Unstream.

Both players open v0.1 files and experimental v0.2 `portable-alpha1` tapes. For v0.2, every contribution must allow local playback and your browser must support the tape’s codec (Opus or FLAC). Fast forward and rewind are silent on these tapes.

Open illustrated v0.2 `portable-alpha2` files in [Playground](/playground/). Check support in other players before sharing.

Checking a file keeps it on your device. Only when you choose to listen in Unstream does the Playground pass a copy in memory to the embedded player. Confirm inside the player to let it inspect the tape, then press **Play**. Nothing is uploaded. If you decline, the Playground keeps your file and results. To listen in a separate tab, select the file again.

## TapeKit

[Unstream](https://unstream.app/) developed and maintains these libraries for DotTape. You can build your own player and listen to local files without signing in.

Use the [kit guides](https://developers.dottape.dev/guides/) to build a player. For optional account sign-in, follow the [app registration guide](https://developers.dottape.dev/guides/register-an-app/) and try the [API playground](https://developers.dottape.dev/playground/).

- [TapeKit Swift](https://github.com/dottape/tapekit-swift) — Read both sides and extract audio and artwork on iOS and macOS.
- [TapeKit Kotlin](https://github.com/dottape/tapekit-kotlin) — Access PCM samples and booklet artwork on Android for a subset of v0.1 files.
- [TapeKit Qt](https://github.com/dottape/tapekit-qt) — Import local files on Windows and Linux with Qt 6.8, TapeKit JS and Node 24.
- [TapeKit JS](https://github.com/dottape/tapekit-js) — Validate archives and read encoded audio and images with TypeScript and Node 24.

For optional .tape account sign-in, use [Account Kit](https://github.com/dottape/account-kit) with OAuth and PKCE. Each repository documents its supported features and carries an Apache-2.0 license.

## Embed the player

The [open specification](/spec/v0.2/) lets anyone build a compatible player, editor or validator. The hosted Unstream player has its own rules. In production, only `https://dottape.dev` and `https://unstream.app` can embed or control it.

The compact player needs no JavaScript on the host page. Allow at least 320 pixels of width and keep a direct link available if the frame is blocked.

```html
<iframe title="Unstream — On the way home"
  src="https://unstream.app/embed/v1/?tape=demo&amp;layout=compact&amp;skin=blueprint&amp;theme=auto&amp;lang=en"
  width="100%" height="360" loading="lazy"
  allow="fullscreen" referrerpolicy="no-referrer"></iframe>
```

For optional controls, send `hello` via `postMessage` to exactly `https://unstream.app` on each frame load. Wait for the matching `ready`. Check the sender’s origin, the frame’s `contentWindow`, the `unstream` namespace, numeric version `1` and the request ID. Use `setTheme` to switch between `auto`, `light` and `dark` without reloading. Send `loadFile` only on an explicit user action. The first play requires a gesture inside the player.

[Read the Unstream Embed v1 guide](https://unstream.app/developers/embed/)
