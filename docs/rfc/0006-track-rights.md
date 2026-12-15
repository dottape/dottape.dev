# RFC 0006 · Who can use this track?

**Open for discussion · 14 December 2026**

A proposed profile for a future version of DotTape. The [v0.1 reader](/spec/v0.1/) still accepts PCM WAV. The example below is a review fragment and cannot be inserted into a v0.1 manifest.

A curator has permission to stream ten songs. The beat in song seven cannot be distributed as a download. Someone offers to buy the cassette. What can the curator deliver?

**Keep the sequence intact.** Offer the stream only if every relevant permission covers that service, audience, territory and time. Withhold the entire download, including the smaller Opus version. Removing song seven creates a new edition. A private draft can record missing evidence without claiming permission to share the music.

```mermaid
%% Fig. 27 · Track seven changes the offer
%% The streaming-only beat blocks both complete downloads. Streaming the ten tracks still requires permission for every track and the intended use.
flowchart TD
  focus["Track 7"] --> a["Full download"]
  focus --> b["Streaming"]
  a --> c["No download"]
  b --> d["Check all ten"]
```

## What travels with a track

One entry points to a finished recording. That recording can use several works. For a medley, identify each composition and its lyrics separately, then the producer of the master, performers, beats and samples. A cover needs a new recording record and still refers to the underlying work. Separate studio stems are optional and need their own permissions if distributed.

Use stable local IDs, with optional [ISWC](https://www.iswc.org/iswc) for a work and [ISRC](https://isrc.ifpi.org/why-use-isrc/ownership) for a recording. Keep names, roles, required credit wording and licence notices with each contribution. A source may identify a passage in the finished recording using milliseconds from the audible start, including the first instant and excluding the last. A short sample has no automatic exemption.

```json
{
  "recording": "rec-7",
  "works": ["song-1", "song-2"],
  "contributions": [
    { "id": "c1", "role": "composer", "target": "song-1", "credit": "Mira" },
    { "id": "c2", "role": "lyricist", "target": "song-2", "credit": "Sol" },
    { "id": "c3", "role": "vocalist", "target": "rec-7", "credit": "Noa" },
    { "id": "c4", "role": "beat", "target": "rec-7", "credit": "Beat by Ivo", "rangeMs": [8000, 42000] }
  ],
  "permissionRefs": ["lic-song-1", "lic-song-2", "lic-master", "lic-voice", "lic-beat"]
}
```

A permission reference resolves to a statement with issuer, authority, covered material, allowed uses, audience, territories, validity interval, conditions and attribution requirements. Check references, unique IDs, ranges within the recording and complete coverage of the proposed use. Keep the underlying contracts, contact details, mandates and dispute evidence private. A missing statement leaves the use unresolved. A credit alone grants nothing.

## What a publisher checks

1. The artist, label or curator offering the edition declares their authority and accounts for each contribution, including controlled rights, third-party licences or another legal basis. Include artwork, printed lyrics and spoken material. Refer claimed exceptions and contradictory evidence for human review.
2. Check each intended act separately, including reproduction for hosting, preview, streaming, download, inclusion in a mix, redistribution, adaptation, public performance and issuing a certified copy. Apply all relevant conditions. A narrower licence limits the offer. A technical validator can check completeness and consistency while legal authority still needs evidence.
3. Display required credits even when the contributor has no signing key. Keep the publisher’s declaration distinct from each author’s signed attestation. Under DT-09, reserve complete authorship verification for an edition with verified evidence for every declared author. A signature alone cannot establish identity.

## Two downloads, one edition

Follow [RFC 0005](/rfc/0005/). Keep ZIP STORE and one individually addressable audio file per recording in each download. Offer native lossless FLAC and smaller, lossy Ogg Opus separately where authorized. At an average 160 kbit/s, 90 minutes of Opus audio takes about 108 MB before overhead. Test 128, 160 and 192 kbit/s before selecting a default.

The proposed edition signature covers the ordered sides, timing, recording identities, credits, design and terms. An authorized publisher signs a separate mapping for each encoding, binding that edition digest to each recording ID, codec, audible duration and SHA-256 of the exact asset bytes. Verify both signatures and every asset. Replacing a file or copying another encoding’s proof fails. A remaster or changed sequence needs a new edition. Preserve the existing v0.1 digest rules for old files.

Check [FLAC sample counts](https://www.rfc-editor.org/rfc/rfc9639.html#section-8.2) by decoding even if the header reports an unknown total. For [Ogg Opus](https://www.rfc-editor.org/rfc/rfc7845.html#section-4), measure at 48 kHz after accounting for the initial position, pre-skip and final trimming. Discard seek pre-roll. Verify the same authored milliseconds and intentional gaps in both downloads before applying DT-02. Test a full C90 with bounded memory before changing the current 256 MiB limit.

## Copy 17 changes hands

The [NFT certificate](/rfc/0004/) binds one numbered copy to the edition and its terms. It can cover both verified encodings. Validate the issuer, unique binding, metadata digest, confirmed holder and control of the account. The token grants no copyright, automatic royalties or independent permission to play. Reading the sequence stays open. Restricted listening is optional and requires a separate [playback grant](/rfc/0003/).

After a confirmed transfer, stop issuing grants based on the previous holding, including dependent guest grants. An existing offline permit lasts at most **24 hours from issuance**, never beyond the underlying permission. At expiry, require fresh evidence. Immediate revocation requires online checks. Independent permissions follow their own terms. A player cannot recall clear audio already delivered.

## Responsibility and disputes

For review in Italy and the EU, propose a separate agreement between the publisher and distributor. Record the accepted terms, version, edition, authority and date privately. Limit any proposed indemnity to third-party claims caused by the declarant’s breach, with notice, a chance to defend, documented reasonable costs, settlement safeguards and limits reviewed by counsel. The distributor retains its own obligations. This proposal is neither a contract nor legal advice.

On a substantiated sample claim, suspend affected uses provisionally, including the whole download where relevant. Notify the parties, collect evidence privately, offer human reconsideration and record a reasoned restoration or restriction. Preserve the edition history. Applicable legal duties take precedence.

Review sources include [EU reproduction and communication rights](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32001L0029), [the Court’s sampling decision](https://curia.europa.eu/site/upload/docs/application/pdf/2026-04/cp260050en.pdf), [Italian copyright law](https://www.gazzettaufficiale.it/eli/id/1941/07/16/041U0633/sg) and [the Italian Civil Code](https://www.normattiva.it/atto/caricaDettaglioAtto?atto.codiceRedazionale=042U0262&atto.dataPubblicazioneGazzetta=1942-04-04), particularly articles 1229 and 1341.

## Join the discussion

Try to break the proposal with a fictional example. Would 24 hours work on tour? Could a credit correction preserve the original edition through a signed erratum? How should a curator show a licensed beat without disclosing the contract?

Give the proposed use, the affected track and the outcome you expect. Keep private evidence, personal information and unreleased recordings out of public comments. You can [join the public review on GitHub](https://github.com/dottape/dottape.dev/discussions/2).
