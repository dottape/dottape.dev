# Browser entries and referral coverage

Cloudflare [defines a visit](https://developers.cloudflare.com/web-analytics/data-metrics/high-level-metrics/) as a page view originating from a different site or direct link. The collector reads `sum.visits` from `rumPageloadEventsAdaptiveGroups` for one configured site tag, one host and the previous complete UTC date. The result covers approved public pages only. Host changes can create multiple entries. Never use these aggregates to link journeys, count people or infer registrations.

The `browser_visits` counter has three independently readable series.

- The dimensionless row gives the daily total for approved paths.
- The `page` dimension gives the entry path, including any language prefix. Cloudflare receives the exact path allowlist in every query. DotTape documentation includes selected static documents. The other approved hosts include only their localized home pages.
- The `referrer` dimension gives a public referring host. Cloudflare receives an additional exact host list derived from the approved domains and their www forms. Only canonical hosts pass to storage. A channel describes the referring host alone. Missing referrers do not establish direct acquisition.

Each alias selects one dimension at most. The Worker repeats both allowlist checks locally. It never requests referring paths, parameters, full URLs or cross-tabulations. No beacon or tracking identifier is added. Accounts pages are outside the approved hosts.

For each family independently, require an eligible visit total, fewer than 256 groups, distinct input labels, valid nonnegative integer counts and exact agreement with that total. Every positive input cell must meet the configured minimum of at least ten, even before collapsing www aliases. Zero entries can occur on a page viewed later in a visit and are omitted. An unlisted or missing referral contributing to a discrepancy suppresses the complete referral breakdown. Adaptive sampling can also prevent reconciliation. Equality checks consistency between estimates. Coverage can still be partial.

A GraphQL field error permits one totals-only retry with the same host, site, day and path restrictions. Missing slices remain unavailable. For period analysis, compare like dimensions over days with matching coverage and never add breakdowns to totals. Historical slices begin with successful collection. No HTTP or GitHub activity is used to infer missing browser measurements.
