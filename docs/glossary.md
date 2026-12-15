# Glossary

These terms describe the concepts used in the draft. They do not prescribe field names or a storage layout.

## Music and authorship

- **Concept album** — An album whose songs develop a shared idea, setting or story. An artist can use the turn between sides to change the narrator, return to a theme or move the story forward.
- **Mixtape** — A selection of recordings arranged by a curator to convey an idea or speak to a particular audience. A mixtape can include original material.
- **Curation** — Choosing and arranging music for a listener or an occasion. What the curator leaves out can shape the story as much as what they include.
- **Sequence** — The order in which the listener hears the material, including pauses and the turn between sides.
- **Work** — A composition or other creative work that can be performed more than once.
- **Recording** — A specific capture of sound. Two performances of the same work can produce different recordings.
- **Release** — An artist's or publisher's presentation of recordings as a collection, such as a single or an album. A mixtape can draw from several releases.
- **Artist** — A person or group that creates or performs the music. An artist can also publish the edition.
- **Publisher** — The artist, label or curator responsible for offering the edition, documenting permissions and accepting the sales node’s terms. Holding a copy alone gives no authority to publish.
- **Credit** — An attribution tied to a contribution, such as writing a work, performing on a recording or designing a cover.
- **Provenance** — The history of where material came from and how an edition relates to its predecessors.

## The tape

- **Tape** — A listening program arranged on two finite sides, A and B. `.tape` is the project's intended file extension.
- **Side** — One ordered sequence with its own time budget.
- **Capacity** — Time available per side. C30 gives each side 15 minutes, C60 gives 30 and C90 gives 45.
- **Playhead position** — The point on the tape where listening stopped. Turning the tape changes the time read from the start of the selected side.
- **Reverse playback** — Hearing the audio of the current side backwards.
- **Auto-reverse** — An optional turn at the physical end of a side. The other side starts at zero and plays forwards.
- **Entry** — One placement in a side's sequence. A track, a spoken introduction and intentional silence are examples.
- **Tape edition** — A particular authored version of a tape. Once published, its identity stays with that version.
- **Copy** — An individual instance of an edition. Several listeners can hold copies of the same edition.
- **Certified copy** — An individual copy linked to an authorized non-fungible token (NFT) and verifiable evidence of the edition, its authors and its playback terms.
- **Author attestation** — A signed statement identifying a contributor, their role and the work, recording or arrangement they claim to have created.
- **Holder** — The account recorded as owning the designated token at a specific ledger state. A transfer operator or hosting node need not be the holder.
- **Playback grant** — Permission from an authorized party specifying who may play which material, in what way and under which conditions.
- **J-card** — A folded cassette insert whose outer panels form the cover, spine and back. Unfolding it reveals space for more of the story.
- **Side label** — Artwork that identifies a face of the tape. A creator can give A and B different images.
- **Booklet** — An ordered set of pages for artwork, liner notes, lyrics, credits and acknowledgements. A page can refer to a particular entry on a side.
- **Liner notes** — Writing that accompanies the music, such as a songwriter’s account of a recording session or a curator’s explanation of a transition.
- **Dedication** — A message addressed to someone. A private dedication belongs only with its intended audience.

## Federation

- **Federation** — Cooperation between independently operated services using a shared protocol. An individual tape can also travel directly between people.
- **Node** — A service that participates in the federation. An artist collective, an independent label or a community archive could each operate one.
- **Sales node** — The one node the publisher selects to handle sales of an edition. The buyer can download from any authorized node.
- **Node fee** — The single rate the publisher accepts for the edition. It can be zero, a fixed amount per accepted publication or a percentage of each net sale. The sales node pays the agreed replica shares from this fee.
- **Federation registry** — The shared record maintained by DotTape for coordination between nodes. Separate from the project’s decision register and any future list of format extensions.
- **Replica** — A verified reproduction of the edition’s data on another authorized node. It keeps the same edition identity and excludes private dedications. Serving a download earns no additional fee.
- **Failure domain** — Resources that can become unavailable together. Two nodes that rely on the same origin for audio share a failure domain for that audio.

## Describing and checking a tape

- **Manifest** — A structured description of an edition, its sides and the material it uses. Its encoding remains open.
- **Asset** — A media resource such as an audio file or cover image. Several files can represent the same recording.
- **Profile** — A set of constraints for a use case. The experimental `self-contained` and `illustrated` profiles both include every recording needed for playback. The latter also carries the edition’s visual design.
- **Conformance fixture** — A repeatable test case with input and an expected outcome for a stated rule.
