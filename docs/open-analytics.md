# Open Analytics · Weekly plays

[View weekly charts](https://stats.dottape.dev/)

**Play counts are off by default.** You can turn them on in the settings of the standalone or embedded Unstream player. Your choice applies to the current tape in that tab and resets when you change files or reload the page. Turn it off at any time to stop future reports. Listening works either way.

Only approved public demos qualify. When you open a local file or pass it to Unstream, the player compares its complete SHA-256 on your device with the approved list and public catalog. It never sends your file, its name or an unknown hash for analytics. Private copies and Studio or Playground previews are excluded.

## What counts as a play?

For a published public tape with permission to report plays, count a track once per playback after **30 seconds of actual playback**. For a track shorter than 30 seconds, require **90%** of its duration. A 20-second song qualifies after 18 seconds. Downloads, byte ranges and retries never count.

With your consent and an exact public match, Unstream sends only the archive digest, side and track position to dottape.dev once per qualifying play. The counter uses no cookies or listener IDs. Cloudflare sees connection details for delivery and security. DotTape immediately adds plays to weekly UTC totals without storing individual play reports or listening histories.

The two [public nodes](/rfc/0002/) separately count complete public archive responses by edition, independently of the player setting. HEAD requests, byte ranges and technical checks are excluded. A delivery does not establish that someone saved the file or listened. Repeat downloads can count again.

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

## What do we publish?

Weeks start on Monday at 00:00 UTC. We retain the current week and up to 52 complete weeks of counts. For each closed week we combine both nodes, omit each total below 20 and round the rest down to tens. Published totals cannot identify unique listeners or measure completed tapes. We exclude unverified and edition-only credits from author counts. Rounding and suppression cannot guarantee anonymity.

Weekly **JSON** and **OpenMetrics 1.0** exports contain aggregates without a breakdown by node or listener. See [privacy](/privacy/) for contact details.

`GET /api/analytics/weekly` · `GET /api/analytics/metrics`

Operators would check service health at `/healthz`, readiness at `/readyz` and operational metrics at `/metrics` (Prometheus 0.0.4, readable by an OpenTelemetry collector with a Prometheus receiver). These checks cannot establish whether anyone heard a track.
