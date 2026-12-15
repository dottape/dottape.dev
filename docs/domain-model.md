# Domain model

This conceptual model explains which things have their own identity. It leaves identifiers, serialization and packaging open.

## Follow one recording

Imagine a song called *Low Water*. Its writer has created one **work**. The band’s studio take and a live performance captured on the pier are two **recordings**. The band includes the studio take on a **release** called *Harbour Lights*.

## Two ways to author a tape

**The artist’s album.** The band writes *Harbour Lights* as a concept album. In its **tape edition**, *Low Water* closes Side A from the perspective of a passenger leaving town. Side B opens on the pier with the person who stayed. The turn is part of the composition.

**The curator’s mixtape.** With permission, a curator opens Side B of a different tape with the live take of *Low Water* and closes it with the studio take. Now the listener hears how the song grew from a live performance into a studio arrangement. The studio recording has a new role in a different edition. Its original credits and release history still matter.

```mermaid
%% Fig. 04 · Low Water · One work, two recordings
%% The studio take closes Side A of the album and Side B of the mix. The live take opens Side B of the mix.
flowchart TD
  focus["Low Water · work"] --> studio["Studio recording"]
  focus --> live["Live recording"]
  studio --> album["Album · closes A"]
  studio --> outro["Mix · closes B"]
  live --> intro["Mix · opens B"]
```

| Relationship | What it preserves |
| --- | --- |
| A release presents recordings | The original publishing context of a selection |
| An edition organizes Side A and Side B | The intended break and each side's independent limit |
| A side orders entries | Each occurrence, including a repeated track or deliberate pause |
| An entry can use a recording | The distinction between a sound and its place in a sequence |
| An asset can represent a recording | The distinction between a performance and a particular file |
| An edition can include a design | The creator’s choice of artwork for each surface and the reading order of the booklet |
| A copy belongs to an edition | The shared sequence across individual instances |

A track can appear twice without creating a new recording. A planned silence can have duration without identifying any recording. Missing audio is a separate condition.

An edition fixes the cassette length and the order on each side. The listener’s position belongs to the device. It is stored against the edition digest, outside the signed file. Two listeners can stop at different places without creating two editions.

## Read the edition

In an illustrated edition, a creator assigns images to the cover, spine, back and side labels. Each image has a description. The designer can reuse an image on two surfaces and credit its illustrator once.

A booklet orders pages independently of playback. A page of lyrics can point to the closing track on Side A, even if the same recording appears elsewhere. A page of acknowledgements can belong to the whole edition. Reading either page takes no time from the side’s budget.

The design travels with every copy of the edition. A private dedication to one listener stays outside that shared design.

## Trace a revision

The curator publishes the mixtape and gives copies to two friends. Later, the curator replaces the closing track. That change creates a new edition of the mixtape. The first two copies still refer to the original ending. The band’s album remains unchanged.

The **format version** identifies the rules used to describe a tape. The **edition** identifies the authored result. Both endings could use the same format version.

## Who made it, owns it and plays it?

Imagine that two artists sign the same edition of *Harbour Lights*. One wrote the music and the other wrote the lyrics. The publisher issues a non-fungible token (NFT) for copy 17. A listener holds that copy. The rightsholder also lets a guest stream the album privately for a day.

| Question | Evidence for copy 17 | Effect of a transfer |
| --- | --- | --- |
| Who made the music? | Each author’s verified contribution and signature on the edition | The credits and signatures stay with that edition |
| Who holds the certified copy? | The bound NFT’s recorded holder and proof of account control | The accepted holder changes at the confirmed transfer |
| Who may play it, and how? | A valid grant matching the listener, material, mode and conditions | Recheck the grant. A permission tied to the previous holder may end |

Two storage nodes can serve the same edition without either becoming its author or acquiring copy 17. Copying a file does not create another certified copy. A token transfer alone does not erase the previous holder’s local files.

## Keep personal information separate

If the listener sells copy 17, the [private dedication](/rfc/0003/) stays with its original recipient. The buyer receives the edition without the message, listening history, keys or prior grants. Keeping the message gives the original recipient no continuing right to the music.

A copy can establish which program someone received. Possession alone says nothing about permission to distribute the recordings, artwork or message.
