# Open Analytics Live

[View live charts](https://stats.dottape.dev/)

**You have the right to listen without being measured.** We count signs of adoption, such as a public edition becoming available, and contributions such as a reply to a proposal. We have no reason to measure how long someone stays in a discussion. A `.tape` account lets you take part without connecting your comments to your listening. We build no individual listening profiles.

An album has a sequence, a turn and sometimes a story in the J-card. We want to understand how often a whole work is played. We have no target for how long you should listen. Offline listening, independent players and the choice to decline reporting all leave gaps. We accept those gaps. The open format works without reporting anything.

## Public demo tracks and downloads

Exact public totals appear from the first qualifying play and the first complete download. While the dashboard is visible, totals refresh every 30 seconds and details every minute. [Network](https://network.dottape.dev/) checks node health every five minutes.

**Play counts are off by default.** On unstream.app, choose whether to count plays when you first insert a recognized public tape. This browser saves your yes or no on this device. If you agree, counting starts automatically for verified public tapes, including local copies. Change your choice in Options at any time to stop future reports. Clearing site data resets the choice. If storage is blocked, it lasts only in the open page.

Embedded players ask separately in Options for each loaded tape. They never inherit the saved preference. You can listen either way.

Only approved public demos qualify. When you open a local file or pass it to Unstream, the player compares its complete SHA-256 on your device with the approved list and public catalog. It never sends your file, its name or an unknown hash for analytics. Private copies and Studio or Playground previews are excluded.

## What counts as a play?

Unstream Web counts each eligible track at most once while the tape stays loaded. The threshold is the shorter of **30 seconds** of actual playback and **90%** of the track’s duration. A 20-second song qualifies after 18 seconds. Downloads, byte ranges and retries never count as plays.

With your consent and an exact public match, Unstream sends only the archive digest, side and track position to dottape.dev once per qualifying play. The counter uses no cookies or listener IDs. Cloudflare sees connection details for delivery and security. DotTape immediately adds plays to UTC totals without storing individual play reports or listening histories.

The two [public nodes](/rfc/0002/) separately count complete public archive responses by edition, independently of the player setting. HEAD requests, byte ranges and technical checks are excluded. A delivery does not establish that someone saved the file or listened. Repeat downloads can count again.

## Download and play counts

**Example.** Someone downloads a tape and plays A1 with reporting enabled, then reloads the tape and plays A1 again. Another person plays B1 once. If all three plays qualify, the edition shows three plays and one download.

```mermaid
%% Fig. 41 · Two tracks, one download
%% Two plays of A1 and one of B1 add up to three plays of the edition. The full file delivery counts separately.
flowchart TD
  a["A1 · 2"] --> focus["Edition · 3 plays"]
  b["B1 · 1"] --> focus
  c["Full file"] --> d["1 download"]
```

A track is identified by its edition, side and position. If Mira and Leo wrote A1 together, each gets two plays, even if Mira wrote both words and music. Adding their totals would count the same plays twice. We use only approved public author profiles explicitly credited on the track. An edition credit alone is insufficient.

## Whole works · listening policy 1

[Completed tapes](https://stats.dottape.dev/?section=listening) is our main listening measure. In Unstream Web, enable listening reports in Options to include both public and private tapes in a single count. The report never identifies the tape or says whether it was private. The separate public demo track counter above has its own consent setting.

Starting with Unstream build 17 for iOS, internal and external TestFlight testers can opt in to the same listening policy. Reports cover listening milestones and editorial actions such as viewing artwork. TestFlight excludes imports and diagnostics. Both groups use the separate `testflight` channel. Each daily group on this channel must reach ten samples on its own before it can contribute to the combined estimate. Earlier listening is never added.

Under this policy, each expected playable side must end naturally after at least 90% of its programme has played at normal speed. A ten-second side can qualify after nine seconds if it ends naturally. Replaying a passage adds listening time but covers that passage only once. Pauses, winding, buffering and skipping to the end add no coverage. Authored silence counts. Unused capacity does not.

An experience starts on the first confirmed audio output. Resuming adds no new start. Consent begins with the next observed output and gives no credit for earlier playback. Muted output adds no coverage.

Each insertion can qualify once. Playback in the background counts when the player can confirm audio output. We do not join observations across devices. Opening the J-card is a separate editorial action. Completion describes an observed experience and tells us nothing about attention or satisfaction. We cannot reconstruct it from past track counts.

[Format adoption](https://stats.dottape.dev/?section=adoption) counts each successful Studio export. Generating the same tape twice counts twice. This cannot tell us how many distinct works exist or whether a file was saved.

For these optional reports we allow a full day after each UTC day closes. We keep groups of at least ten contributing samples per event, product, platform and distribution channel. We weight each sample by its sampling interval, combine qualifying groups and round the daily estimate down to tens. No breakdown is published. Offline activity and failed reports leave gaps. An empty result can mean that the threshold was missed. [Listening data](https://stats.dottape.dev/api/analytics/v1/listening) · [Privacy and transmission log](/privacy/)

## Choose a period

All periods use UTC. **Last 24 h** covers 24 hourly intervals including the current hour. **Today** starts at midnight. **7 days** and **30 days** include today. **12 months** includes the current month. **All time** starts when counting began. Counts recorded before hourly reporting began on 15 December 2026 appear in that day’s total, the monthly total and the all-time total. We cannot assign them to a particular hour.

**On the rise** shows positive changes in play counts over the last seven calendar days, including today, compared with the previous seven. An increase from two to five plays shows as +3.

## What do we publish?

[Open Analytics Live](https://stats.dottape.dev/) publishes exact aggregate counts from the first qualifying play and the first complete public download. We publish no listener IDs or exact event times. When traffic is low, someone who knows when you were listening may infer which track you played by watching the numbers change. Totals do not measure unique listeners.

[Plays by player](https://stats.dottape.dev/#players) counts qualifying plays for the selected period, including those from matching local copies. Only Unstream Web participates today. A future Unstream desktop app and third-party players each need separate approval. Player totals stay separate from node and edition totals. Play reports need no extra fields or device IDs. The reported origin does not authenticate the app or the listener.

[Downloads by node](https://stats.dottape.dev/#nodes) shows how many complete public downloads each eligible node served and its share of the total for the selected period. We do not attribute plays to delivery nodes, even when a local file matches a public edition. When activity is low, someone who knows when you downloaded a file may infer which node served it.

We keep hourly counts for 32 days, daily counts for 13 months and up to 52 complete weeks plus the current week. We keep monthly totals for as long as the edition remains eligible so we can show all-time counts.

## Public exports

The [live JSON report](https://stats.dottape.dev/api/analytics/live) accepts the following periods. The default is `live`.

`GET /api/analytics/live?period=live` · `today` · `7d` · `30d` · `12m` · `all`

For the selected period, the `deliveries` array lists each eligible node’s public ID (`id`) and download count (`downloads`). It does not break these counts down by edition, track or listener.

The `players` array lists each approved player’s public ID (`id`, currently `unstream-web`) and play count (`listens`) for the same period.

[Weekly JSON](https://stats.dottape.dev/api/analytics/weekly) covers completed weeks beginning Monday at 00:00 UTC. [OpenMetrics 1.0](https://stats.dottape.dev/api/analytics/metrics) gives all-time totals. Neither export breaks counts down by node or listener. See the [privacy notice](/privacy/).

## Ecosystem observatory

The [overview](https://stats.dottape.dev/?section=overview) compares independent sources. [Music](https://stats.dottape.dev/?section=music) keeps the consent rules, exports and history above. The other charts use scheduled checks. A Worker reads public reports or authorized aggregates, filters them before storage and builds time series in UTC. Missing or delayed samples leave gaps. An unavailable source says nothing about the amount of activity.

[Format adoption](https://stats.dottape.dev/?section=adoption) reuses the published specification and Playground request counts alongside complete public demo deliveries. It cannot establish how many implementations exist.

- [Network](https://stats.dottape.dev/?section=network) checks registered nodes every five minutes. Availability is the share of completed checks that found a ready node. The latency p95 is the upper bound of the time bucket containing the 95th percentile.
- [Infrastructure](https://stats.dottape.dev/?section=infrastructure) checks GitHub and Cloudflare status pages every five minutes. An overlapping incident alone cannot explain a failed DotTape check.
- [Open source](https://stats.dottape.dev/?section=github) reads public GitHub repository counts every six hours. Watchers subscribe to notifications. Stars measure bookmarks. With read access to traffic, each run revisits the last 14 days and replaces daily counts. Unique visitors and cloners apply to one day. Popular paths and referrers cover 14-day windows. We publish at most one ranking per fortnight.
- [Web](https://stats.dottape.dev/?section=web) and Workers use Cloudflare aggregates every 15 minutes when authorized. Requests include bots. Sampling can make totals approximate. HTTP error rates divide responses in each error class by requests. Worker error rates divide failed executions by invocations.
- Domain totals include all subdomains. The host comparison lists approved sites separately, including [community.dottape.dev](https://stats.dottape.dev/?section=web&property=community-site). For the community, we count traffic without collecting individual page paths. [Worker execution](https://stats.dottape.dev/?section=infrastructure&property=service-community-site) and [discussion activity](https://stats.dottape.dev/?section=community) have separate reports.

Scheduled Cloudflare analytics and GitHub traffic updates require separate permissions. A one-time import can be visible even when automatic updates are unavailable. Check [source status](https://stats.dottape.dev/?section=transparency) for coverage.

### Reading the web dashboard

Open a metric to check its source, reporting period and coverage. Zero means the source observed none. A gap can mean missing, delayed or withheld data.

- **Daily unique IP addresses.** Cloudflare estimates distinct addresses for the latest available complete UTC day across a domain and its subdomains, including bots. Several people can share an address, and one person may use several. Never add counts across days or domains.
- **HTTP traffic.** Zone page views count successful HTML responses. Host entries count views from another site or a direct link. Automated requests can contribute to both. The zone includes its hosts, so adding them would double count.
- **Browser audience.** Where configured, Cloudflare Web Analytics reports daily browser visits and page views for approved public paths. One visit can include several views. Sampling and blocked scripts limit coverage. Without a configured source the figures are unavailable. We never infer them from HTTP traffic. Only public homepages and selected documentation pages qualify. A visit starts from a direct link or another site. Several visits can come from the same person. We withhold counts below ten and small differences between page views and visits. Performance uses the latest daily 75th percentile for loading (LCP), responsiveness (INP) and layout shifts (CLS). The group needs at least ten observations. Individual indicators may have fewer. We publish entry pages and referring domains separately. A breakdown must match the visit total and meet the threshold in every group.
- **Bots.** Cloudflare can identify verified requests in categories such as AI Crawler, AI Search and AI Assistant. Unclassified requests may also be automated. We never subtract bot requests from addresses or use their share to estimate people. The share uses requests in the same reported intervals. We withhold the breakdown if any category has fewer than ten requests. The AI Crawler label alone cannot establish training intent. For selected public documents we also show verified bot requests per page. We withhold the breakdown if it could reveal a small remainder.
- **Discovery.** The country map shows requests and may use sampled data. Top pages include only approved public paths with at least 10 successful HTML GET requests per quarter hour. Referrers cover only approved external domains with at least 10 qualifying arrivals on dottape.dev per complete UTC day. Both rankings can omit traffic.
- **Embedded player.** Successful HTML GET requests (2xx) to `unstream.app/embed/v1/` are already part of total requests. They include direct opens and bots. They identify neither the embedding site nor a qualifying play.

### Reading the series

The [metric catalog](https://stats.dottape.dev/api/analytics/v1/metrics) gives the source, unit, quality and calculation for each series. We add counts over disjoint intervals, keep the latest snapshot or rolling count, take the largest value for maxima and weight means by sample count. Never add daily unique counts to estimate unique people over a longer period.

We keep five- and fifteen-minute data for 7 days, hourly data for 90 days and daily data for 731 days. Daily GitHub traffic, monthly aggregates and provider incident history have no scheduled expiry.

### Public API

[OpenAPI](https://stats.dottape.dev/api/analytics/v1/openapi.json) describes the read-only endpoints under `/api/analytics/v1/`. Browse `overview`, `properties`, `sources`, `metrics`, `methodology` and `incidents`. For series, choose `music`, `web`, `audience`, `adoption`, `listening`, `bots`, `ecosystem`, `acquisition`, `github`, `network` or `infrastructure`.

[Example query](https://stats.dottape.dev/api/analytics/v1/network?period=7d&granularity=day) · Filter by `source`, `property` and `metric`. Choose `period` (24h, 7d, 30d, 90d, 1y, all), `granularity` (auto, hour, day, month) and `format` (json, csv, openmetrics).

## Accounts and public editions

The daily account snapshot shows lower bounds rounded down to tens. The minimum publication threshold is ten accounts. We show the email-verified subset only when both groups meet the threshold. A verified email does not establish a unique person. The identity service releases counts alone. These snapshots cannot tell us how many accounts were created or deleted.

The daily catalog check counts each eligible public demo edition once across ready replicas. An unavailable replica can change that count. Use the latest snapshot and its date for both reports. Never add daily balances. Store downloads, installations and launches on iOS and Android each need their own source. None can be inferred from visits or account totals.

## Community activity

[Community](https://stats.dottape.dev/?section=community) shows current public posts by board and status, public comments, upvotes and downvotes and published changelog entries. The RFC figures are included in the totals. Votes express opinions. They do not measure unique participants or decide the specification. Merged posts, items awaiting approval, internal notes, message text and account details are excluded. [Download the current snapshot](https://stats.dottape.dev/api/analytics/v1/community) as JSON, or append `?format=csv` or `?format=openmetrics`. If the source is unavailable, the report shows no readings.

Openheard checks workspace membership daily. Each member counts once, including administrators. We show a lower bound rounded down to tens starting at ten memberships. We show how many public posts have at least one public comment and how many have none only when both groups reach ten.
