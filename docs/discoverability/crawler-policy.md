# Crawler policy and registry

Status: project policy; operator documentation checked on **2026-12-14**. Scope: public content on `https://dottape.dev`. This operational document is not part of the normative DotTape specification and is not a public-content export source.

## Project decision

DotTape permits search indexing, AI search, retrieval, user-directed browsing, social previews and proportionate monitoring of its public resources. The owner explicitly chose to permit AI training as well; this decision is **allowed**, not pending. Keep the training choice separate from search and retrieval when making future changes.

The intended content-use declaration is:

```text
Content-Signal: ai-train=yes, search=yes, ai-input=yes
```

The corresponding public crawling policy is `User-agent: *` with `Allow: /`, plus the canonical sitemap URL. Do not add a blanket AI-crawler disallow group or an edge-generated training prohibition that contradicts this decision. An allow policy expresses a preference; it neither changes the project's licenses nor authorizes disclosure of unpublished material.

| Activity | Decision | Scope and limitation |
| --- | --- | --- |
| Search indexing | Allow | Public canonical pages and their necessary assets. |
| AI search | Allow | Discovery, snippets and links to public sources. |
| AI retrieval / input | Allow | Public material retrieved as context for answers or agent tasks. |
| User-directed browsing | Allow | Ordinary public HTTP access; individual fetchers' robots behavior differs. |
| AI training | Allow | Preserve the owner's explicit choice independently of retrieval. |
| Social previews | Allow | Public metadata, preview images and linked pages. |
| Monitoring | Allow | Bounded public health checks; no automatic access to administrative endpoints. |

`search`, `ai-input` and `ai-train` are Content Signals usage categories, not three kinds of authenticated client. Content Signals are an extension, not directives defined by RFC 9309; consumer support varies. Cloudflare's documented managed policy can differ from the origin's policy, so inspect the actual production response after any edge change. [Cloudflare Content Signals documentation][content-signals]

## Registry

All rows below were checked against the linked official operator documentation on **2026-12-14**. All have project policy **Allow** on public content. “HTTP marker” means a documented identifier within the request's user-agent string, not an identity credential. Example versions may change; do not pin access rules to browser or bot versions.

| Token | Operator; purpose | HTTP marker or control type | robots.txt behavior | Identity evidence / official source |
| --- | --- | --- | --- | --- |
| `Googlebot` | Google; Search crawling, including Search features | `Googlebot/2.1` in desktop/mobile variants | Respects robots rules | Published common-crawler IP ranges or reverse + forward DNS; [Google registry][google], [verification][google-verify] |
| `Bingbot` | Microsoft; Bing search crawling | `bingbot/2.0` in changing browser variants | Respects robots rules | Published ranges or `.search.msn.com` reverse + forward DNS; [Bing verification][bing], [crawler documentation][bing-crawlers] |
| `OAI-SearchBot` | OpenAI; ChatGPT Search discovery | `OAI-SearchBot/1.4` example | Search crawler rules apply; updates can take about 24 hours | Its own published IP list; [OpenAI][openai] |
| `ChatGPT-User` | OpenAI; user-initiated page visits and actions | `ChatGPT-User/1.0` | User-directed requests may not follow robots rules; not Search eligibility control | Its own published IP list; [OpenAI][openai] |
| `GPTBot` | OpenAI; material potentially used for foundation-model training | `GPTBot/1.4` example | Training opt-out through robots | Its own published IP list; [OpenAI][openai] |
| `ClaudeBot` | Anthropic; model-training collection | `ClaudeBot` | Respects robots; supports nonstandard `Crawl-delay` | Anthropic's published ranges; [Anthropic][anthropic] |
| `Claude-SearchBot` | Anthropic; search quality and indexing | `Claude-SearchBot` | Respects robots | Anthropic's published ranges; [Anthropic][anthropic] |
| `Claude-User` | Anthropic; content fetched for user requests | `Claude-User` | Anthropic documents robots compliance for this agent too | Anthropic's published ranges; [Anthropic][anthropic] |
| `PerplexityBot` | Perplexity; search discovery, not foundation-model training | `PerplexityBot/1.0` example | Respects robots | Bot-specific published ranges; [Perplexity][perplexity] |
| `Perplexity-User` | Perplexity; user-directed retrieval, not model training | `Perplexity-User/1.0` example | Generally ignores robots for user-requested fetches | Separate user-fetcher ranges; [Perplexity][perplexity] |
| `Applebot` | Apple; search and other documented Apple content uses | `Applebot/<version>` inside a browser UA | Respects robots; falls back to Googlebot rules if Applebot is absent; no `Crawl-delay` support | Published ranges or `.applebot.apple.com` reverse + forward DNS; [Apple][apple] |
| `Applebot-Extended` | Apple; controls foundation-model training use of Applebot data | **Robots-only usage token; no HTTP crawler** | Disallow opts out of this training use without removing search eligibility | No independent IP ranges; underlying fetch is Applebot; [Apple][apple] |
| `Google-Extended` | Google; controls specified generative-model training and non-Search grounding | **Robots-only usage token; no HTTP crawler** | Records usage preferences for data fetched by existing Google agents; does not determine Search inclusion/ranking | Verify the actual fetching agent, not this token; [Google-Extended][google-extended] |
| `DuckAssistBot` | DuckDuckGo; real-time sources for AI answers, not model training | `DuckAssistBot/1.2` example | Respects robots; changes can take 72 hours | Published bot IP list; [DuckDuckGo][duck] |
| `CCBot` | Common Crawl; reusable public web-crawl archive | `CCBot/2.0` | Respects robots | Published IPv4/IPv6 ranges; `.crawl.commoncrawl.org` reverse + forward DNS for IPv4; [Common Crawl][commoncrawl] |
| `Meta-ExternalAgent` | Meta; foundation-model training and product indexing | `meta-externalagent/1.1` example | Robots controls documented | No dedicated IP feed identified in the cited page; use independently verified edge identity where available; [Meta][meta] |
| `Meta-ExternalFetcher` | Meta; individual user-requested links and agent actions | `meta-externalfetcher/1.1` example | May bypass robots for user-directed requests | No dedicated IP feed identified in the cited page; UA alone is insufficient; [Meta][meta] |

The registry is deliberately broader than training bots. Common Crawl is an archive operator, and downstream consumers may use its public data for different purposes. A robots control token should not be sent as a fabricated HTTP user agent and then reported as an authentic crawler test.

Additional relevant Meta identifiers are `Meta-WebIndexer` for AI search and `facebookexternalhit` for social previews. The wildcard allow policy covers them too. Meta documents that social-preview security/integrity checks can bypass robots. Do not conflate these clients with `Meta-ExternalAgent`. [Meta][meta]

### Official identification feeds

Fetch current operator data when evaluating identity; this document intentionally does not copy IP ranges into permanent configuration. Validate updates before use, retain a last-known-good copy when appropriate, and never broaden a rule to an entire cloud-provider ASN merely because a feed is unavailable.

| Operator / actual client | Official feed or verification mechanism |
| --- | --- |
| Google common crawlers | [common-crawlers.json](https://developers.google.com/static/crawling/ipranges/common-crawlers.json); [reverse + forward DNS instructions][google-verify] |
| Bingbot | [bingbot.json](https://www.bing.com/toolbox/bingbot.json); [Verify Bingbot tool](https://www.bing.com/toolbox/verify-bingbot); [verification instructions][bing] recommend refreshing the list daily |
| OAI-SearchBot | [searchbot.json](https://openai.com/searchbot.json) |
| GPTBot | [gptbot.json](https://openai.com/gptbot.json) |
| ChatGPT-User | [chatgpt-user.json](https://openai.com/chatgpt-user.json) |
| Anthropic crawlers | [bots.json](https://claude.com/crawling/bots.json), linked by the [official crawler article][anthropic] |
| PerplexityBot | [perplexitybot.json](https://www.perplexity.ai/perplexitybot.json) |
| Perplexity-User | [perplexity-user.json](https://www.perplexity.ai/perplexity-user.json) |
| Applebot | [applebot.json](https://search.developer.apple.com/applebot.json) |
| DuckAssistBot | [duckassistbot.json](https://duckduckgo.com/duckassistbot.json) |
| CCBot | [ccbot.json](https://index.commoncrawl.org/ccbot.json); Common Crawl currently documents no IPv6 reverse DNS support |
| Meta clients | Role-specific feed not established from the official page reviewed; record identity as unverified unless independently established |

For reverse DNS checks, require an exact documented hostname suffix at a label boundary and resolve the returned hostname forward to the original IP. Do not accept a matching-looking substring or a PTR result alone. Google documents separate identity categories for common crawlers, special crawlers and user-triggered fetchers; use the relevant category, not an aggregate allowlist. [Google verification][google-verify]

## Security and policy enforcement

Public access does not require a bot identity exception by default. Keep WAF, DDoS mitigation, rate limiting, authentication and private-origin protection enabled. Investigate a demonstrated public-content false positive before creating any narrowly scoped exception. Never authenticate a client solely by its user-agent string.

Where an exception is needed, constrain it to the canonical public hostname, necessary public paths and read-only methods, and use the platform's verified identity or current official verification evidence. Do not exempt private routes or unrelated security rules. A user-agent simulation demonstrates response behavior from the test's IP; it does not prove access by the operator's real infrastructure.

RFC 9309 defines crawler preferences, not authorization. Serve `robots.txt` at the origin root as UTF-8 `text/plain`. A matching specific group takes precedence over the wildcard fallback; matching groups for the same product token are combined. Unsupported extension records must not prevent parsing the standard rules. Keep private information out of public build inputs rather than listing its location in robots. [RFC 9309][rfc]

Do not treat `Content-Signal`, robots allowances, Markdown endpoints or `llms.txt` as guarantees of crawling, indexing, training, AI retrieval or citation. Measure each separately.

## Change and verification procedure

1. Record any owner-approved policy change here, keeping training separate from indexing and retrieval.
2. Update the existing application-owned robots/header sources; avoid duplicate hand-maintained copies.
3. Check all specific robots groups as well as `*` for contradictions. Check response headers, meta robots and preview isolation independently.
4. Compare the deployed `robots.txt` body and Content Signals with the generated artifact. Cloudflare-managed rules must not silently replace the declared policy.
5. Run representative user-agent simulations, labeled **simulated**, including GET and HEAD. Do not simulate `Google-Extended` or `Applebot-Extended` as independent crawlers.
6. Confirm actual operator access only from verified request identity in available edge/origin evidence. Search indexing and AI answer citations require their own observations.
7. Recheck operator documentation when changing policy or identity rules, and at least quarterly. Update this document's verification date only after rechecking the affected entries.

## Source governance and limitations

All linked operator sources are official documentation; no third-party crawler database is used as identity authority. This registry records documented behavior, not an audit of every operator's actual compliance.

- **OpenAI:** the requested `developers.openai.com/api/docs/bots` URL was accessible and documents independent search/training controls plus user-directed fetching. UA examples include changing versions and optional robots-request markers.
- **Anthropic:** the retrieved article is dated 2026-11-04 and now links official IP data. Historical advice stating that Anthropic publishes no ranges is outdated. The article distinguishes these crawlers from hosted browser agents. It also describes a newer training-preference mechanism; do not assume universal adoption of that separate draft mechanism.
- **Google:** current documentation uses the Crawling Infrastructure paths linked below. `Google-Extended` applies to the uses specified by Google, with exceptions; it is not a universal control over every Google AI feature. Current docs distinguish Search generative-AI controls in Search Console from this token. [Google controls][google-controls]
- **Apple:** the English support article was read using direct HTTP because the browsing tool could not open that page. Its contents include identity guidance and the distinction between Applebot and Applebot-Extended.
- **Bing:** the page is delivered through an application shell in the browsing tool; the official indexed article supplied its verification instructions. Do not mistake that rendering limitation for a failure of Bing's identity mechanism.
- **Content Signals:** `https://contentsignals.org/` returned no readable content through the browsing tool and HTTP 403 to a direct client during this check. Category semantics were verified in Cloudflare's official documentation instead. This is a limitation of that source check, not evidence about dottape.dev.
- **Standards:** use IETF **RFC 9309 (September 2022)** as the Robots Exclusion Protocol reference. The supplied `https://www.w3.org/TR/robots/` returned HTTP **404** on 2026-12-14 and is not a usable normative source.
- **Identity feeds:** links above are official published sources, not a claim that every address was audited or that authentic requests from every crawler were observed. IP lists and product behaviors can change independently of this file.

[openai]: https://developers.openai.com/api/docs/bots
[anthropic]: https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler
[perplexity]: https://docs.perplexity.ai/docs/resources/perplexity-crawlers
[google]: https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers
[google-verify]: https://developers.google.com/crawling/docs/crawlers-fetchers/verify-google-requests
[google-extended]: https://developers.google.com/crawling/docs/google-extended
[google-controls]: https://developers.google.com/search/docs/fundamentals/gen-ai-controls
[bing]: https://www.bing.com/webmasters/help/how-to-verify-bingbot-3905dc26
[bing-crawlers]: https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0
[apple]: https://support.apple.com/en-us/119829
[duck]: https://duckduckgo.com/duckduckgo-help-pages/results/duckassistbot
[commoncrawl]: https://commoncrawl.org/ccbot
[meta]: https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers
[content-signals]: https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/
[rfc]: https://www.rfc-editor.org/rfc/rfc9309
