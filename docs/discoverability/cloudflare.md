# Cloudflare accessibility and observability

Operational documentation for `dottape.dev`. Keep this document outside the public content registry and machine-readable site exports. Evidence and official documentation were checked on 2026-12-14. Dashboard labels and plan entitlements can change. Recheck the linked sources before applying an infrastructure change.

## Scope

The full configuration inventory stays outside the public repository. The checks cover the apex Worker, public crawler policy, response variants and aggregated retrieval outcomes. Preserve the existing site protections. A public crawler declaration is independent of the security decision on any individual request.

The earlier ChatGPT navigation failure could not be reproduced in a temporary ChatGPT chat. The separate web tool still reported an internal error. See the [provider checks](verification.md) and the sampled events below.

## Policy and product boundaries

DotTape permits public search indexing, AI search, user-directed retrieval and training. Preserve the owner-selected `Content-Signal: ai-train=yes, search=yes, ai-input=yes`. The crawler policy and application-generated `robots.txt` remain the project policy source.

Cloudflare currently separates Search, Agent and Training behavior in **Security → Settings → Bot traffic → AI Crawler and Agent access policies**. The intended setting is **Allow** for each behavior, including relevant Personal Agent overrides. Some crawlers have mixed purposes. Check the effective policy before interpreting a crawler name as a single-purpose identity. [AI access policies](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/)

Bot Preference Sync can prepend managed directives when a behavior policy blocks or disallows access. With every behavior allowed, the documentation says the origin file is served unchanged. Keep the existing sync setting while the served file matches the repository. Investigate any injected restriction before changing settings. [robots.txt setting](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/)

An **Allow** action in AI Crawl Control does not override an earlier blocking security rule. Its per-crawler blocks are implemented through WAF custom rules, and direct rule edits can diverge from the AI Crawl Control display. Check both surfaces when diagnosing a conflict. [AI Crawl Control with WAF](https://developers.cloudflare.com/ai-crawl-control/configuration/ai-crawl-control-with-waf/), [AI Crawl Control with Bots](https://developers.cloudflare.com/ai-crawl-control/configuration/ai-crawl-control-with-bots/)

## Owner checklist for unresolved edge access

Execute this checklist only when the corresponding evidence or permission is available. Preserve WAF, DDoS protection, bot protection and rate limiting globally. Record the original setting and rule order before any scoped change. No paid upgrade, DNS change or new infrastructure system is required by this document.

| Priority and surface | Dashboard location | Desired state and next action | Verification and rollback |
| --- | --- | --- | --- |
| 1. Correlate a failed request | Zone → Security → Analytics → Events | Find the failed request using UTC time, hostname, path and Ray ID where available. Record the action, service and matched rule. Keep current protections pending evidence. | Reproduce once with a low-rate GET. Export a sanitized event. If no event is visible, retain the unresolved classification because sampling can omit requests. No rollback is needed for inspection. |
| 2. AI policies | Zone → Security → Settings → Bot traffic → AI Crawler and Agent access policies. Also Zone → AI Crawl Control → Crawlers | Confirm Search, Agent and Training **Allow**, and no individual crawler or Personal Agent override contradicting the project policy. Existing API fields indicated no AI-specific protection. | Compare live robots and public GET/HEAD before and after any approved correction. Restore only the changed value if unrelated access changes. |
| 3. Managed robots | Same AI policies page → Enable Bot Preference Sync. Zone → AI Crawl Control → Directives | Preserve repository directives and all three affirmative Content Signals. Current sync is enabled and managed robots flag is false. Do not toggle a setting solely because the sync flag is enabled. | Compare the effective file byte-for-byte or by normalized directives with the build. If drift is caused by a behavior policy, restore the intended policy. Restore the prior setting if a sync change has an unintended effect. |
| 4. Bot Fight Mode | Zone → Security → Settings → Bot traffic → Bot fight mode | Currently enabled. Keep enabled. If Events confirms it challenges legitimate public retrieval, record a blocker and escalate the evidence to Cloudflare support and the owner. Free Bot Fight Mode has no path-scoped WAF Skip exception. | Confirm Service **Bot Fight Mode** on the failed event. Do not deploy a WAF rule that claims to bypass it. No global disable or paid migration is authorized by this checklist. |
| 5. WAF and rate limiting | Zone → Security → Security rules. Inspect the rule named by Events | Keep the current rules. Only after a confirmed false positive, consider an exception limited to the exact public hostname, GET/HEAD, inventoried public paths and verified identity, skipping only the offending rule or supported product. | Verify intended public access and that unrelated methods, protected paths and security rules retain their behavior. Remove the single exception and restore its previous order on regression. |
| 6. Browser Integrity Check | Zone → Security → Settings → Browser Integrity Check | Currently enabled. Keep enabled. If proven responsible, use a supported narrowly scoped skip or configuration rule for the affected public requests. | Check the matched service and repeat affected and control requests. Remove only the new exception on regression. |
| 7. Access | Zero Trust → Access controls → Applications | No application covering the canonical public documentation is desired. Zero zone applications were observed. Inspect account applications if a login redirect is reproduced. Preserve protected applications. | Public documentation should return content without login. Restore only a changed application path if other access changes unexpectedly. |
| 8. Redirects and cache | Zone → Rules → Overview. Cache Rules page | No relevant zone entrypoints were found. Preserve canonical HTTPS URLs and separate HTML/Markdown responses. Avoid creating rules without an observed problem. | Follow redirect chains, test unknown paths, then alternate HTML and Markdown requests repeatedly. If a changed rule causes loops or variant confusion, disable that rule and purge only affected URLs when needed. |
| 9. Pay per crawl | Zone → AI Crawl Control → Crawlers and Settings | API state is unverified. Public DotTape retrieval should not require payment or return a payment challenge. If an operator has access, record the effective action and block-response setting. | Check ordinary public requests for `402` and correlate events before assigning a cause. Restore only an erroneous crawler action. Do not enable billing. |
| 10. Hosting isolation | Account → Workers & Pages → dottape-docs → Settings → Domains & Routes | Preserve the apex mapping, disabled `workers.dev` and disabled preview URLs from Wrangler configuration. | Check the deployed domain and ensure preview/technical hostnames do not expose indexable copies. Revert the corresponding Wrangler change if a future routing change fails. |

Cloudflare documents the [Bot Fight Mode limitation](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/) explicitly. Super Bot Fight Mode supports a dedicated Skip phase, but this zone is on Free and that entitlement is not assumed. Its documented configuration surface is the dashboard. Do not use the former Rulesets API approach to update Super Bot Fight Mode settings. [Super Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/super-bot-fight-mode/), [plan comparison](https://developers.cloudflare.com/bots/plans/)

For supported exceptions, consult [security feature ordering](https://developers.cloudflare.com/waf/feature-interoperability/), [Skip options](https://developers.cloudflare.com/waf/custom-rules/skip/options/) and [Browser Integrity Check](https://developers.cloudflare.com/waf/tools/browser-integrity-check/). Retain request logging. Never use a claimed user-agent string alone to authorize an exception. Avoid broad IP Access allow rules as a substitute for precise identity and scope.

Dashboard procedures are documented for [Access applications](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/), [redirect rules](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-dashboard/), [cache rules](https://developers.cloudflare.com/cache/how-to/cache-rules/create-dashboard/), [crawler actions](https://developers.cloudflare.com/ai-crawl-control/features/manage-ai-crawlers/) and [Directives](https://developers.cloudflare.com/ai-crawl-control/features/track-robots-txt/). Use the linked dashboard shortcuts if navigation labels change.

## Identity and evidence

Cloudflare verifies operators using supported identity evidence such as Web Bot Auth signatures, published IP ranges with a stable user-agent, or reverse DNS. Current documentation groups signed agents under Verified bots. This identity status does not establish that a request was allowed, a page indexed or a source cited. [Verified bots](https://developers.cloudflare.com/bots/concepts/bot/verified-bots/), [Web Bot Auth](https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/)

Where the available product exposes them, `cf.client.bot` and verified-bot categories can support narrowly scoped matching. Confirm field availability and category semantics on the actual plan. The behavior categories in AI policies do not necessarily map one-to-one to legacy WAF category values. Keep operator IP verification aligned with the official operator registry. [Verified identity field](https://developers.cloudflare.com/ruleset-engine/rules-language/fields/reference/cf.client.bot/), [category field](https://developers.cloudflare.com/ruleset-engine/rules-language/fields/reference/cf.verified_bot_category/)

Record simulated user-agent tests separately from verified operator traffic. A `cf-mitigated: challenge` response is direct challenge evidence. Merely seeing an injected `/cdn-cgi/challenge-platform/` script in an otherwise usable document does not establish a blocking interstitial. [Challenge response detection](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/detect-response/)

## Markdown and caching

The Free Website entitlement does not include Cloudflare's documented native Markdown conversion, which is available on Pro, Business, Enterprise and SSL for SaaS. DotTape's source-derived Markdown and Worker negotiation can operate independently of that feature. No upgrade or native conversion toggle is required. Native conversion, if evaluated later, must preserve source equivalence and avoid a second divergent content pipeline. [Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/)

After every relevant deployment, verify `Content-Type`, `Vary: Accept`, cache headers, response hashes and conditional requests for HTML, Markdown and absent Accept headers. Alternate variants against the same URL to detect cache contamination. Test both successful routes and errors. Do not infer correctness from the presence of `Vary` alone. Custom Worker responses must retain the intended security and cache headers, because asset `_headers` rules apply to asset responses. [Workers static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)

## Observability and plan limits

AI Crawl Control is available on all plans. Use **Zone → AI Crawl Control → Overview, Crawlers, Paths and Patterns** to review operator activity and requested content. Referrals analytics requires a paid plan. Treat a referral as a navigation signal, with citation and answer accuracy verified separately. Record the selected window and filters alongside any export. [AI Crawl Control](https://developers.cloudflare.com/ai-crawl-control/), [traffic analysis](https://developers.cloudflare.com/ai-crawl-control/features/analyze-ai-traffic/)

Use **Security → Analytics → Events** to investigate challenged and blocked requests. The Free plan exposes sampled logs. A single request can generate multiple events, so event counts are not request counts, and missing events are inconclusive. Record the visible historical window and sampling notices rather than assuming complete retention. [Security Events](https://developers.cloudflare.com/waf/analytics/security-events/)

For each investigated incident, retain a sanitized record containing UTC timestamp, hostname, public path, HTTP status, action, matched service/rule, Ray ID when available, identity classification, latency when available and evidence source. Exclude cookies, authorization headers, secrets and unnecessary personal data. Group routine reviews by operator, verified identity, path, status and action. Compare allowed requests, blocks and challenges without presenting simulated probes as authentic crawler traffic.

The read-only zone API exposed traffic aggregates and individual sampled firewall events. The grouped firewall dataset and the edge TTFB percentile were denied. Detailed bot scoring and other Bot Management analytics depend on product entitlement. API access failures should remain **BLOCKED** or **NOT RUN** evidence, with the requested permission and dataset recorded. They do not prove zero crawler activity. [Bot plans](https://developers.cloudflare.com/bots/plans/)

The owner should review the dashboard after a reproduced retrieval failure and after policy changes. Scheduled repository probes provide independent availability monitoring. They do not substitute for verified crawler logs, search-console indexing evidence or live AI retrieval and citation tests. No Cloudflare-side analytics automation, external account integration or infrastructure mutation is claimed by this document.

## Sampled zone evidence

Read-only, host-scoped [Cloudflare GraphQL](https://developers.cloudflare.com/analytics/graphql-api/tutorials/end-customer-analytics/) queries on 14 December 2026 UTC. Results can be [sampled and plan-limited](https://developers.cloudflare.com/analytics/graphql-api/limits/). No visitor identifiers or private configuration are published.

- A verified search crawler identifying as OAI-SearchBot read robots.txt successfully. This gives no evidence about indexing.
- A verified AI Assistant identifying as ChatGPT-User received HTTP 200 on the specification, glossary, homepage and llms.txt. This corroborates the [direct retrieval test](verification.md).
- Two challenges affected requests identifying as PerplexityBot to the homepage and sitemap index. Source addresses matched published ranges. This finding is separate from the direct deep-link tests.
- A separate web tool reported an internal error without a correlated event. The origin of that failure remains unresolved.

For a repeatable query, use the authorized GraphQL client with a zone variable, the exact host and a bounded UTC interval. Use separate queries when the plan restricts a field. In the first result group by verified category before attributing an operator. Inspect only relevant public paths. Avoid retaining raw user agents or personal data in reports.

```graphql
query Activity($zone: String!, $from: Time!, $until: Time!) {
  viewer {
    zones(filter: { zoneTag: $zone }) {
      httpRequestsAdaptiveGroups(limit: 100, filter: {
        clientRequestHTTPHost: "dottape.dev", requestSource: "eyeball",
        datetime_geq: $from, datetime_lt: $until
      }) {
        count
        dimensions { edgeResponseStatus verifiedBotCategory }
      }
      firewallEventsAdaptive(limit: 50, filter: {
        clientRequestHTTPHost: "dottape.dev", datetime_geq: $from, datetime_lt: $until
      }) { datetime action source }
    }
  }
}
```

For the incident window filter to the public paths under investigation and add clientRequestPath. Inspect the declared operator only for correlation. Compare source addresses transiently with the current [PerplexityBot feed](https://www.perplexity.ai/perplexitybot.json) using CIDR membership. Do not persist addresses or turn the feed into a global allowlist. See [Perplexity verification](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) and [Cloudflare false positives](https://developers.cloudflare.com/bots/troubleshooting/false-positives/). No WAF Skip rule can selectively exempt this traffic from Free Bot Fight Mode. The owner escalation is in [the checklist](verification.md#owner-checklist).
