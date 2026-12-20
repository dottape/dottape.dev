# Optional tool events

The release switch `PUBLIC_TOOL_ANALYTICS` must equal the exact product name (`dottape` for Playground or `studio` for Studio) at build time. An unset switch ships no control and sends nothing. Require a production build on the corresponding canonical origin. Neither switch is enabled here. Follow the [receiver prerequisites](telemetry.md) first, including notice review. Studio still needs its own receiver and a specific review of its connect-src policy, which currently blocks requests. Never point it at another origin. Roll back by rebuilding without the switch.

The unchecked control covers only this page. Withdrawal cancels pending measurement even if permission is later restored. Leaving clears consent. GPC and DNT override the choice. Offline results are lost. There is no queue. Requests already sent cannot be recalled.

Playground counts an explicit example download request at link activation. File selection, file drop and manual example selection count only when the current inspection worker returns a validation result. A failure includes unsupported or unreadable archives. Startup, cancelled inspections, example fetch failures and worker crashes are excluded. Studio counts export success when the local archive is created, before the browser download. Failure indicates an exception preparing the archive. Neither tool observes disk writes or measures playback.

The shared sender receives one allowlisted event name per action. No archive details, error text, filenames, URLs or identity accompany the event. Counts have partial coverage and cannot establish unique adoption.
