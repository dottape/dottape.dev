# RFC 0012 · Compatibility and accessibility

**v0.2 proposal for discussion.** The [v0.1 draft](/spec/v0.1/) keeps its existing rules. A new reader must identify the version before applying a profile. Never relabel a file, drop material or rewrite signatures to make it open.

## Three possible results

- **Unsupported.** An unknown version, required profile, required extension or essential codec prevents a complete reading. Identify the missing capability and stop playback. Do not claim validation.
- **Invalid.** A known rule fails. Reject malformed declarations, duplicate extension identifiers, missing required assets, broken digests and failed signatures. Never retry as unsigned.
- **Supported with limitations.** A reader may skip an unknown optional feature only when the base experience remains complete. Report the omission. Verify declared bytes and signed bindings even when the presentation is unavailable. Preserve unknown data unchanged on export or refuse that export.

Each extension declares a unique namespaced identifier, version, required or optional status and covered assets. An optional feature must never change [edition identity](/rfc/0007/), playback order, timing, access conditions or verification rules. Extensions cannot execute code or require silent network access.

## Access to the story

Provide meaningful alternative text for informative artwork. Expose credits, descriptions and booklet text in reading order without requiring playback. Transcripts for spoken material and synchronized lyrics are optional. If supplied, declare their language and recording, check [permission to display the text](/rfc/0009/) and anchor timed cues to the [authored timeline](/rfc/0008/). Reject reversed or out-of-range cues.

Optional loudness measurements must name their method, units and scope. They never require altering the recorded dynamics. Optional AI provenance may describe the affected contribution and process. An absent declaration proves nothing about origin. A declaration cannot replace authorship or permission evidence.

## Example and rejection checks

A player lacking synchronized lyrics can still play *Harbour Lights* if lyrics are optional and their integrity checks pass. A changed lyrics file with a mismatched digest makes the package invalid. If the feature is required, the same player reports unsupported.

```mermaid
%% Fig. 33 · A player without synchronized lyrics
%% If synchronized lyrics are optional, a matching hash lets the player play the audio without lyrics. A mismatch invalidates the package.
flowchart TD
  a["Optional lyrics"] --> focus["Check hash"]
  focus --> c["Match"]
  focus --> d["Mismatch"]
  c --> e["Play"]
  d --> f["Invalid"]
```

**Recommended decision.** Admit an optional extension only after two readers demonstrate identical core playback with and without support for that feature.

[Discuss the six proposals on GitHub](https://github.com/dottape/dottape.dev/issues/1).
