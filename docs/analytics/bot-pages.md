# Verified crawling on public documents

The `bot_top_pages` counter is a sampled Cloudflare HTTP metric for `dottape.dev` only. It counts successful 2xx HTML GET requests with a non-empty Cloudflare verified bot category. An unclassified request carries no assumption about a human visitor. No page breakdown identifies a crawler, a reader or the purpose of an AI request.

The provider filters to the home page, manifesto, principles, specification index, v0.1 and v0.2 drafts, examples and open analytics in English, Italian, French and Spanish. The query groups only by path and UTC quarter hour. The collector checks the same path allowlist again before emitting observations. It excludes Community, account flows, arbitrary slugs, query strings and referrers.

For each quarter hour the collector requires complete group results, a checked verified request count and a matching all-traffic HTML count for every selected page. It withholds the entire page breakdown on duplicate or unexpected paths, values below the configured threshold (minimum 10), negative differences, or a nonzero difference below that threshold between

- a page's all-traffic count and its verified count
- all verified requests and the sum of selected verified pages.

Sampling can make separately aggregated counts disagree. Missing or withheld windows contribute no rows. Period totals reflect only publishable windows and cannot establish a full ranking across the site. A denied GraphQL filter triggers a retry without the optional alias and marks coverage partial. There is no historical inference from HTTP page totals.
