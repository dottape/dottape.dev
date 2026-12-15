# Conformance cases · v0.1 draft

These fixtures cover the [DotTape v0.1 draft](../../spec/v0.1/index.md). For the experimental v0.2 profile, use its separate [timing cases](../v0.2/timing.json) and [C90 lab](../../examples/tidal-hours/README.md). See the [project overview](../../README.md) for the full verification command.

## Side capacity

The **DT-02** rule gives each side its own budget. The creator chooses one of three formats for the whole edition. The same limit applies separately to Side A and Side B. Tracks, introductions and silence all use that budget.

| Format | Total minutes | Minutes per side | `sideCapacityMs` |
| --- | ---: | ---: | ---: |
| C30 | 30 | 15 | 900000 |
| C60 | 60 | 30 | 1800000 |
| C90 | 90 | 45 | 2700000 |

Use [capacities.json](capacities.json) to check the three supported limits and reject custom values, including the 60-minute side of a C120. For each supported limit, fill both sides exactly, then overrun one side by a millisecond while leaving time free on the other. Repeat with the sides exchanged. Reject each overrun on its own side. A creator can shorten the sequence, move a whole track to the other side or choose a larger available format.

## Worked C30 examples

The input is a partial timing fixture. Use [Harbour Lights](../../examples/harbour-lights/harbour-lights.tape) for a complete package. Passing both calculations says nothing about archive safety, media, rights or full format support.

For each descriptor, load a fresh copy of the local JSON file named by `input`, relative to the descriptor. Each `replace` key names an existing value by JSON Pointer. Replace that value before summing durations. The empty object leaves the input unchanged. The descriptors are test instructions and never part of a tape.

| Descriptor | A (ms) | B (ms) | Expected result |
| --- | ---: | ---: | --- |
| `at-capacity.json` | 900000 | 1000 | Pass at equality |
| `side-overflow.json` | 900001 | 1000 | Fail on A with `SIDE_CAPACITY_EXCEEDED` |

Both totals fit under 1800000 ms. A validator that pools the two budgets would wrongly pass the second case. A documentation check can compare the result and, on failure, the side and code against `expected`. The descriptor does not define a general validator or stable error vocabulary.

## Illustrated cassette faces

For each value in `face-types.json`, set `design.faceTypes` on an otherwise valid unsigned illustrated manifest with both `design.labels` image IDs. Accept each value in `valid` and reject each in `invalid`. Without `labels`, reject any explicit `faceTypes`. Omitting `faceTypes` is valid and leaves the original digest intact. Each distinct declaration changes the edition digest, even when both sides reuse one image. Use an unsigned fixture to isolate these checks from signature validation.

Use the dimensions in `spindles.json` for the PNG on one `full` side. Set that side’s entry in `design.spindles` to each value in `valid` and `invalid`. Circles may meet the edge of the image, but they must remain separate from each other. Repeat on the other side. Reject an empty map, an unknown side, or openings on a side whose type is omitted or `label`. Check each side against its own image even when a larger image is available elsewhere in the edition.
