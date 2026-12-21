# Optional tool events

The release switch `PUBLIC_TOOL_ANALYTICS` must equal the exact product name (`dottape` for Playground or `studio` for Studio) at build time. An unset switch ships no control and sends nothing. Require a production build on the corresponding canonical origin. Follow the [receiver prerequisites](telemetry.md) first, including notice review. Both tools submit events to `https://api.dottape.dev/api/analytics/events/v1` without cookies or a referrer. Studio limits connect-src to that endpoint. The original same-origin receivers remain available for older clients. Roll back by rebuilding without the switch.

The unchecked control covers only this page. Withdrawal cancels pending measurement even if permission is later restored. Leaving clears consent. GPC and DNT override the choice. Offline results are lost. There is no queue. Requests already sent cannot be recalled.

Playground counts an explicit example download request at link activation. File selection, file drop and manual example selection count only when the current inspection worker returns a validation result. A failure includes unsupported or unreadable archives. Startup, cancelled inspections, example fetch failures and worker crashes are excluded. Studio counts export success when the local archive is created, before the browser download. Failure indicates an exception preparing the archive. Neither tool observes disk writes or measures playback.

The shared sender receives one allowlisted event name per action. No archive details, error text, filenames, URLs or identity accompany the event. Counts have partial coverage and cannot establish unique adoption.

## Local transmission log

With consent, open the disclosure below the checkbox to inspect the first-party destination and per-event counts grouped by delivery outcome. Each count starts at zero for the current page. HTTP 204 means the endpoint accepted the request. It gives no guarantee of storage or publication. Other HTTP responses, network failures, offline drops and skipped requests have separate labels. No server error text appears.

The log holds only event names, result categories and counts in memory. It contains no file data, identifiers, times or chronological list. Clear the local log at any time without changing your choice. Clearing ignores replies to earlier requests. Withdrawing consent or leaving the page also clears and hides it. Clearing a local count cannot recall a request already sent.
