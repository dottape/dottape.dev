# Open Analytics pilot

Offline model for an operator-supplied batch of **public** weekly track counts. No telemetry, client identifiers, player changes, network calls or persistent event store. Only accept authenticated operator input bound to its node. The pilot takes trusted local data and does not authenticate operators or prove their measurements.

## Counting contract

The operator counts a track occurrence after 30 seconds of actual playback, or 90% of its duration for tracks shorter than 30 seconds. Count once per qualifying play at the operator where playback began. A pause, resume, seek, retry, mirror switch or new encoding does not create another play. Ignore skipped time, downloads, range requests, buffering and previews. Attribute the play to the Monday UTC week when it qualifies. Resolve duplicates before reporting. Never transmit listener IDs, addresses, fingerprints or event timestamps to the catalog. An aggregated count cannot establish unique listeners or detect dishonest reports.

## Rebuild a snapshot

Call `openAnalytics(reports, eligible, now)` with a complete batch and a clock in Unix milliseconds. Each report contains exactly `node`, `edition` (lowercase SHA-256), `side` (A or B), `position` (one-based occurrence), `week` (Monday YYYY-MM-DD), `revision` (positive integer) and `listens` (nonnegative integer). Accept only closed weeks. A revision replaces the whole count, including corrections to zero. A repeated revision must agree exactly. Keep the highest revision per node, edition, side, position and week. The caller must retain revision history across runs to prevent rollback.

The synchronous trusted lookup `eligible(node, edition, side, position, week)` checks the current public, authorized replica, track and separate reporting grant for the entire week. Return `null` to withhold a report or `{ authors: [...] }` with reviewed public profile IDs linked explicitly to that track. An empty list still counts toward the edition and track. Never infer authors from edition-level credits, display names or free text. Rebuild after withdrawals or profile changes.

## Public outputs

Publish only the resulting JSON rows or their [OpenMetrics 1.0](https://github.com/prometheus/OpenMetrics/blob/main/specification/OpenMetrics.md) serialization via `openMetrics(rows)`. Each row contains `kind`, `id`, `week` and `listens`. Edition IDs are digests. Track IDs use `edition/side/position`. Author IDs are reviewed public profile IDs. A play counts once toward the edition, once toward its track and once per distinct credited author. Edition totals measure track plays, not completed tapes. Never add the three views together.

Sum across nodes separately for each view and week, omit totals below 20 plays, then round down to tens. A missing row does not imply zero. No per-node breakdown, exact totals or claims about audience size. The gauge may decrease after corrections. Suppression and rounding reduce precision but do not prevent inference from overlapping groups or successive snapshots. Review release cadence and disclosure risk before public deployment.

Run `mise exec -- node scripts/federation/local.mjs analytics "$DB" reports.json` on a trusted aggregate batch, optionally appending `metrics` for OpenMetrics output. The Worker accepts only a separately reviewed public snapshot in the optional JSON binding `ANALYTICS_SNAPSHOT`, with exactly `expiresAt` (Unix milliseconds) and `rows`. Keep reports and the database outside the website. Do not configure this binding for the local demo. Unconfigured and expired snapshots publish no rows. A malformed active snapshot fails closed. Remove or replace the snapshot immediately after a withdrawal or correction. The Worker has no automatic sync with the private review database.

Read `GET /api/analytics/weekly` for JSON and `GET /api/analytics/metrics` for the public gauges. Both endpoints accept HEAD. The response header `X-DotTape-Analytics` distinguishes disabled, expired and published snapshots. Technical probes on each node use a separate endpoint, `/metrics`, for live service status.
