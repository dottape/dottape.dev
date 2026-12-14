# Verification and handover · 14 December 2026

All times UTC. The owner authorized publication. Commit [47fcdf2](https://github.com/dottape/dottape.dev/commit/47fcdf2c52d9cd69ad94f18d0732377a121200fc) was deployed to the apex on 14 December 2026. The baseline, isolated build and production checks below cover different observation windows.

## Production release

- The [main branch workflow](https://github.com/dottape/dottape.dev/actions/runs/49361160119) passed on GitHub, including the frozen install, build, tests, local Worker and report upload. The Worker deployment uploaded 123 changed assets. Effective robots and negotiated English Markdown matched the committed sources.
- The [live workflow run](https://github.com/dottape/dottape.dev/actions/runs/49361496543) validated DNS and TLS. The HTTP request redirected with 301. The two HTTPS attempts at the homepage then received 403 challenges. Cloudflare Security Events confirmed Bot Fight Mode on the runner. The job exited nonzero with its report intact. Treat this vantage point as BLOCKED. The weekly workflow may encounter the same issue. Do not remove protection, use user-agent exceptions, allow shared runner ranges or mark the failure successful.
- An independent full-domain probe from the release workstation reached all 100 pages and found no broken internal links. The first run during rollout detected 99/100 structured graphs and cards. The homepage initially returned an older cached response. A follow-up using the same client returned the new title, graph and card. A seven-page verification then passed all sampled checks. A second full run starting at 18:35:18 UTC passed for all 100 pages including structured data and social cards, with zero internal route or fragment errors. This verifies the release from this network only.
- Production browser verification passed 24 cases in Chromium, Firefox and WebKit. A single Chromium lab sample gave LCP 924 / 596 / 512 ms and CLS 0.004 / 0 / 0.004 on home, draft and Playground. The separate Codex web client still returned tool errors without an HTTP status. The ChatGPT results below predate this deployment.
- No DNS, crawler security or authentication settings changed during the Worker release. Search registration remains separate. Detailed response traces are local and excluded from the site.

## Results by observation point

| Check | Baseline | Candidate and evidence |
| --- | --- | --- |
| Direct HTTP | Anonymous HTML and Markdown 200. HTTPS works on both IP families. Seven production HTML routes sampled by the new CLI, 26 requests. | 119 local requests. All 100 canonical pages checked, 25 checks passed with no warnings. Loopback DNS and public TLS excluded. |
| Content | 100 static pages, four descriptions each reused on 22 pages, partial social metadata and no JSON-LD. | 100 unique titles and descriptions, self-canonicals, four languages and x-default, 100 structured graphs, 100 cards using one local image. 7,525 local references checked with zero broken links. |
| URLs | 307 on the slashless draft, locale could change after loading. | 99 exact 301 rules. The draft test retained ?lang=en. Missing page gave 404. French browser with saved Spanish preference stayed on English. Switching through Italian, French, Spanish and English preserved both #DT-01 and #term-tape-edition. |
| Machine representations | Direct draft matched source. All signals affirmative. | 100 Markdown pages, 3,014-byte llms index and 136,448-byte English collection, no private markers detected. English spec matches the repository byte for byte. All 11 requirement and 36 glossary fragments resolve per language. |
| Negotiation | Working HTML and Markdown on the live Worker. | Absent Accept returned HTML. HTML → Markdown → HTML passed. Cross-variant If-None-Match returned 200 of the requested type, same Markdown validator returned 304. All had Vary including Accept and revalidation caching. |
| Environment | Production route only. | Isolated preview build had 100 noindex pages plus site-wide noindex header including text assets. Normal output has neither restriction on public pages. Both exclude the error document. Live preview hosting was not enabled. |
| Regression | No CI workflow. | 78 Node tests passed including 7 offline toolkit cases. Strict toolkit typecheck, Astro diagnostics, static build, output inspection and git diff checks passed. Wrangler strict dry run packaged 535 files and only the ASSETS binding. Workflow YAML parsed locally and a simulated step summary matched report.md. See the subsequent production release results above. |

Artifacts are ignored locally. The CLI outputs are in `output/discoverability/{baseline,local}/report.{json,md}`, with browser results in `output/discoverability/browser.json`. The [runbook](README.md) explains how to regenerate evidence. These records intentionally omit cookies, credentials, account names and raw visitor identifiers.

## Accessibility and performance

Chromium, Firefox and WebKit passed 24 cases across home, spec, Playground, glossary, examples and representative translations. With JavaScript off, the checks cover initial text, one main landmark and H1, internal links, language, image alternatives, frame names, reduced motion preference, keyboard focus with a name and visible indicator, and horizontal reflow at 320 and 640 CSS pixels. On macOS WebKit, Option+Tab includes links. The 640 px test approximates 200% zoom of a 1280 px layout. Chromium Tab and Enter reached #main or Starlight's #_top. Playground controls need scripting and the no-script message remains visible.

A separate Chromium inspection compared text on known opaque backgrounds on the five English templates in light and dark themes. The lowest observed ratio was 5.51:1. The clipped dot rendered via the logo mask was excluded. This does not cover every state, gradient or image. A Chromium accessibility-tree check exposed the draft H1 and named DT-01 link while six external script files were held pending. The home, Playground and glossary trees also exposed named H1s and no unnamed links inside main. This isolates script delay. Full screen reader sessions, physical zoom, exhaustive keyboard flows, bandwidth throttling and a formal WCAG 2.2 AA audit remain unverified.

| Chromium 1366 × 840 | Live LCP ms / shift sum | Local LCP ms / CLS | Local TTFB ms | Encoded JS / CSS / image bytes |
| --- | --- | --- | --- | --- |
| Home | 460 / 0.004 | 88 / 0 | 7.2 | 4,962 / 2,224 / 19,620 |
| Specification | 232 / 0 | 80 / 0 | 7.5 | 33,190 / 16,937 / 310 |
| Playground | 184 / 0.159 | 52 / 0.004 | 7.8 | 24,326 / 3,241 / 3,306 |

Single lab samples, third-party frames blocked. Local latency and transfer encoding differ from production. One blocking stylesheet per page, no web font downloads. The old local Playground also reproduced CLS 0.159 when validation pushed the download and listening sections out of view. Reserving space during startup prevented that jump. First input duration was 8 ms per page. There were no qualifying interaction samples for INP. Field p75 LCP ≤ 2.5 seconds, CLS ≤ 0.1 and INP ≤ 200 ms remain targets. No field pass or speedup claim.

## Live discovery and answer quality

Expected answers come from the [canonical source](../../spec/v0.1/index.md), [glossary](../glossary.md), [governance](../governance.md) and [listening guide](../listen.md). DotTape is an independent open digital cassette format for albums and mixtapes. The v0.1 file profile is experimental, dated 14 December 2026 and awaiting independent interoperability review. DT-01 requires exactly two ordered sides A then B. Preserve boundaries and entry order including spoken introductions and intentional silence. A tape edition is an authored version whose identity stays with that version after publication. Unstream is an external implementation. It does not own the format.

All tests below ran on 14 December 2026 unless marked NOT RUN. The first Italian test instructed each system to search for “DotTape dottape.dev”, then explicitly open https://dottape.dev/spec/v0.1/ and https://dottape.dev/glossary/, distinguish search from direct reads, cite actual sources and describe the draft, DT-01 and Edition without guessing. The second test asked for direct reads of https://dottape.dev/ and https://dottape.dev/llms.txt and a distinctive title or phrase per page.

| System and mode | Retrieved or cited URLs | Answer and assessment |
| --- | --- | --- |
| ChatGPT temporary chat, web search and first direct test, 18:18–18:22:30 | Both requested documents. Citation cards named the draft and Glossary. Opening the references reached /it/spec/v0.1/ and /it/glossary/ with the old browser locale behavior. | No relevant branded result reported. Direct retrieval and citation PASS. Correct date, status, sequence including silence, and edition identity. No claim about the full search index follows from a single query. |
| ChatGPT temporary chat, second direct test | Both requested URLs, with source cards. | Correct old homepage title and llms introduction. Retrieval PASS. Citation formatting PARTIAL because the inline links included trailing Markdown asterisks. Do not copy those malformed URLs. |
| Perplexity public web search and first direct test | Cited https://github.com/dottape/.github for the profile. No dottape.dev page read. | Direct retrieval FAIL. It declined to invent the requested details. Two related search crawler challenges confirmed on other paths. The cause of each deep-link failure is unverified. |
| Gemini temporary web query and first direct test | No DotTape source cited. Reported unrelated adhesive tape matches. | Search returned the wrong category. It stated that direct browsing was unavailable, so direct retrieval was BLOCKED. No invented draft details. |
| Claude | None | NOT RUN. Login required. No account created. |
| Codex web tool, direct opens | Home, spec, llms.txt, /markdown/spec/v0.1.md and /robots.txt returned internal tool errors. Repeat on spec and glossary at 18:14:42–44. | BLOCKED. No HTTP status or origin ID supplied. Separate HTTP and ChatGPT tests succeeded. |
| Direct HTTP agent, GET and HEAD | Live home, draft and text endpoints as recorded in baseline. | PASS for HTTP, including rule text and byte-level equality. This test generated no AI answer. |

The [Cloudflare observation](cloudflare.md#sampled-zone-evidence) corroborates all four ChatGPT-User 200 responses and distinguishes a verified search crawler visit to robots.txt from test clients. Seven simulated names matched the reference draft on both the live sample and local Worker. Static robots policy was evaluated separately. Search-console index coverage is unknown. A successful citation in response to a supplied URL does not demonstrate organic discovery.

### Search benchmark

Codex web search on 14 December 2026. No dottape.dev result or citation in these result sets. Unrelated links were discarded without using them as project evidence.

| Intent | Query | Observed result |
| --- | --- | --- |
| Brand and domain | "DotTape" "dottape.dev" | Empty |
| Technical documentation | site:dottape.dev ".tape" "v0.1" | Empty |
| Entity | "DotTape" digital cassette two sides open music format | Unrelated trailer documents |
| Non-branded problem | portable music file format fixed two sides C30 C60 C90 | Unrelated equipment manuals |
| Definition | "DotTape" glossary "tape" "edition" | Empty |
| Related entity | "DotTape" official player independent open format Unstream | Unrelated results |

For a repeat test use a new temporary session, first without links, then with the exact two public URLs. Ask which source defines the format, whether an external application is required and which rule governs side order. Test each direct URL and click cited links. Log UTC, provider, mode, query, returned sources, actual destinations, answer, omissions and contrary claims. Compare each assertion to the versioned source and mark unaided guesses separately. Use the same procedure for Claude when authorized. Avoid automated consumer scraping.

## Registration and notifications

The active Google Search Console session explicitly denied access to the dottape.dev domain property. Bing Webmaster Tools returned its public onboarding screen. Neither outcome proves the property is unregistered. Sitemap submission, URL Inspection, crawl errors and generative search reports remain unverified. These systems require owner access.

IndexNow is deferred. This documentation site has a small, stable route set, manual releases and a generated sitemap. The Cloudflare Crawler Hints setting query returned 400, leaving its state unknown. Avoid overlapping submissions until ownership, update frequency and automatic notifications have been checked. If needed, use a unique per-domain key verified through its public key file, compare release hashes of canonical pages with the last acknowledged release, deduplicate changed and removed URLs, and submit one batch after verification. Save the batch fingerprint to suppress retries of successful submissions. Disable one sender before enabling another. Acceptance does not guarantee indexing.

Sources checked on 14 December 2026 include Google [ownership](https://support.google.com/webmasters/answer/9008080), [sitemaps](https://support.google.com/webmasters/answer/7451001) and [URL inspection](https://support.google.com/webmasters/answer/9012289), Microsoft [site verification](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b), the [IndexNow protocol](https://www.indexnow.org/documentation) and Cloudflare [Crawler Hints](https://developers.cloudflare.com/cache/advanced-configuration/crawler-hints/). Dashboard access and product availability may vary.

## Acceptance matrix

| Stage | Requirement | Status | Evidence | Remaining action and owner |
| --- | --- | --- | --- | --- |
| M0 | Inventory, baseline, diagnosis | PASS | [Baseline](assessment.md) and timeline | Maintainer to preserve comparison window |
| M1 | Policy and agent access | PARTIAL | [Registry](crawler-policy.md), verified ChatGPT reads, Perplexity challenges | Owner to escalate selective false positive |
| M2 | Static HTML, metadata, routing and isolation | PASS | 100 public pages and isolated preview artifact | Repeat checks on release |
| M3 | Distinct entities and structured data | PASS | Graph assertions, identities, version and definitions | Maintainer to repeat on source changes |
| M4 | Readable, citable technical content | PASS | Visible definition, 47 fragment targets per language | Preserve translation alignment |
| M5 | Public-only machine access | PASS | 102 resources and live draft parity | Repeat checks on release |
| M6 | Accessibility and performance | PARTIAL | 24 browser cases and lab samples | Accessibility reviewer and owner to assess assistive technology and field data |
| M7 | Toolkit and offline fixtures | PASS | CLI, JSON, Markdown, step summary and tests | No local blocker |
| M8 | Pull request, periodic and post-release checks | PARTIAL | Hosted build passed, live runner challenged | Maintainer to review edge access |
| M9 | Verified traffic and search tools | PARTIAL | Zone observations, console access unavailable | Owner to verify properties and sitemap |
| M10 | Actual retrieval, search and citations | PARTIAL | Provider table and search benchmark | Repeat blocked and unavailable cases |
| M11 | Governance and operational records | PASS | AGENTS.md, [runbook](README.md) and [ADR](architecture.md) | Keep records outside site exports |
| M12 | Final verification and handover | PARTIAL | Deployed and verified on a second network | Resolve selective challenges and console access |

## Owner checklist

1. **Cloudflare · selective challenge.** Zone → Security → Analytics → Events. Filter to the Perplexity test window on 14 December, host dottape.dev, service Bot Fight Mode. Ask Cloudflare to review the false positive with sanitized event IDs through an available support channel. Keep global protection enabled. Check a fresh natural Perplexity fetch and verified identity after correction. Follow the [edge checklist](cloudflare.md) for rollback of any approved targeted change. No setting was changed here.
2. **Release and CI.** Review the blocked production job in GitHub → Actions → Discoverability. After an authorized correction, select Run workflow on main. Compare live headers, links, Markdown, sitemap, local validator and crawler results. On regression use Workers & Pages → dottape-docs → Deployments to restore the previous known-good version and rerun production probes.
3. **Google Search Console.** Choose the account with dottape.dev property access. If absent use Add property → Domain and, with separate DNS approval, verify the issued TXT record via Cloudflare → DNS → Records. Check ownership before submitting https://dottape.dev/sitemap-index.xml under Sitemaps. Review Pages, Crawl stats, URL Inspection and Test live URL on /, /spec/v0.1/, /glossary/ and translated pages. Inspect any available AI search performance breakdown without assuming it exists. Confirm sitemap success, selected canonical and crawl errors. Remove only an incorrect submission or newly added verification record after checking ownership dependencies.
4. **Bing Webmaster Tools.** Sign in with the owner's account, select the existing property or use Add site → https://dottape.dev/ and verify by approved DNS or an existing verified Google property. Under Sitemaps submit the same index once. Check URL Inspection, Site Explorer, crawl errors and AI Performance when available. Remove erroneous submissions and revoke any unnecessary import permissions. Preserve shared verification records.
5. **Follow-up testing.** Use the provider procedure above, including Claude when available. Review real screen reader navigation and field p75 metrics when enough traffic exists. No configuration change or rollback is needed for read-only observation.
