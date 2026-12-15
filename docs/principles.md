# Design principles

Writing an album and curating a mixtape are two ways to author a tape. These principles explain how the format can preserve both kinds of authorship as music moves between tools. The versioned specification defines draft requirements.

## Give the album a shape

An artist can start with the two sides while writing a concept album. A theme introduced on Side A might return in a different voice on Side B. The point where the listener turns the tape can matter as much as the order of the songs. Preserve that boundary even when a player has no visual cassette.

An artist can also release a collection of songs without a narrative. The format leaves that creative decision to the artist.

## Give people room to choose

Discovery can be as wide as the listener wants. A finished selection has an ending. Working towards it gives the person making a tape a reason to compare two songs, reconsider a transition or leave an old favourite out.

Treat capacity as a ceiling. An artist can leave four minutes unused because the closing song already says enough. An authoring tool should make that choice feel as deliberate as adding a track.

Give listeners time to decide what comes next. Those four minutes of blank tape still pass. A listener can pause, wind forwards or rewind. Turning the cassette keeps the same point on the tape, so hearing the other side from the beginning means first reaching the end of this one.

## Keep the two sides meaningful

Preserve the order of entries and assess each side against its own capacity. A short Side B cannot rescue an overlong Side A. The experimental profile measures time in milliseconds and rounds each recording before adding the durations.

Treat a deliberate pause as an editorial choice. A player that skips missing audio and a player that plays intentional silence have done different things.

## Let creators design the edition

The creator can give the cover, spine, back and two side labels a shared visual language. The order of the booklet pages matters as much as the order of the tracks. Preserve both when a tape moves between tools.

Keep lyrics, credits, acknowledgements and liner notes readable as text. Describe what each image contributes so a listener who uses a screen reader can follow the same story. A player can adapt the page to a small screen while keeping its words, image and connection to a track together.

## Preserve authorship across tools

A listener should be able to distinguish the writer of a work, the performers on a recording, the curator of a tape and the artist who designed its cover. Preserve these distinctions when exporting or revising an edition. Give published revisions distinct identities so a reference to an earlier sequence remains meaningful.

## Keep tapes portable across the federation

An independent label and a community archive should be able to cooperate while running their own services. DotTape maintains the shared registry. If the label’s node goes offline, a listener entitled to the complete edition should still be able to retrieve both sides. A self-contained copy with valid offline permission can play without a registry request.

Be clear about [who runs each service](/governance/). With [DotTape only](/rfc/0002/), delivery pauses during an outage. Claim federated availability only after two independent, authorized nodes have each delivered the complete edition with the other offline. Ask the sender before adding a new operator to a private delivery.

## Separate the format from the player

A tape can be presented as a text list, a tactile interface or an illustrated cassette. Keep titles, sequence and credits understandable without relying on the artwork alone. Leave navigation, catalog rules and pricing to applications.

No particular account, host, wallet or payment service belongs in the definition of a tape. If an edition depends on an external recording, make that dependency visible. A promise of offline playback needs a way to test it.

For a certified copy, show the authors, the verified holder and the permitted playback modes separately. A band can authorize a guest to listen without transferring a copy. A collector can hold a copy without permission to play it at a public event.

## Respect boundaries

Keep private messages out of public metadata, artwork and booklet pages. Check permission for each recording, image and lyric before including it. A credit identifies a contributor without granting permission to distribute their work. Treat imported files and references as untrusted input. Opening a description should not quietly disclose who is reading it.

## Make every rule testable

Start with a sentence a second implementer can apply. Pair it with a small example and an expected result. Change one thing in a second example to show exactly where the result flips. If two readers disagree, resolve the ambiguity in the specification before encoding either interpretation in a library.
