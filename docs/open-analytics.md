# Open Analytics · Weekly plays

**Proposal for discussion.** Open Analytics collects no listening data and shows no live statistics. The trial would cover only [nodes run by participating operators](/rfc/0002/). Listener devices would have no peer-to-peer role. Private copies and local listening stay outside the report.

## What counts as a play?

For a published public tape with permission to report plays, count a track once per playback after **30 seconds of actual playback**. For a track shorter than 30 seconds, require **90%** of its duration. A 20-second song qualifies after 18 seconds. Downloads, byte ranges and retries never count.

Only the operator where playback began would report it, even if a replica supplied the audio. Each week starts Monday at 00:00 UTC. Combine reports only after the week closes. Plays measure neither unique listeners nor completed tapes.

## A week in two tracks

**Illustrative figures.** Suppose A1 gets 27 qualifying plays and B1 gets 12. Add both before rounding to get 39 for the edition. For each row, omit totals below 20 and round the rest down to a multiple of ten.

```mermaid
%% Fig. 41 · Which counts appear?
%% The report shows 20 plays for A1 and 30 for the edition. B1 contributes to the edition but has no public row.
flowchart TD
  a["A1 · 27"] --> focus["Edition · 39"]
  b["B1 · 12"] --> focus
  a --> c["A1 · 20"]
  focus --> d["Edition · 30"]
  b --> e["B1 · hidden"]
```

A track is identified by its edition, side and position. Suppose Mira wrote both words and music for A1 with Leo, and neither worked on B1. With both public credits reviewed and approved, each author gets 27 plays, shown as 20 each. Count each author once per play regardless of roles. Adding coauthors’ totals would double-count the same plays. Never infer track credits from v0.1 edition credits.

## What would be shared?

Offline **JSON** and **OpenMetrics 1.0** exports would contain weekly aggregates without a breakdown by node, raw labels, IP addresses or traces. Rounding and suppression cannot guarantee anonymity. Before publication or correction, recheck permissions and credits. Replace a corrected week instead of adding it twice. [Raise a concern](/privacy/) without posting listening history.

The local prototype reserves `GET /api/analytics/weekly` for JSON and `GET /api/analytics/metrics` for OpenMetrics. The snapshot stays disabled and returns no data until approved batches are available.

Operators would check service health at `/healthz`, readiness at `/readyz` and operational metrics at `/metrics` (Prometheus 0.0.4, readable by an OpenTelemetry collector with a Prometheus receiver). These checks cannot establish whether anyone heard a track.
