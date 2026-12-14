# Public baseline and investigation

14 December 2026, from 18:03 UTC, before changes at `5e24de2`. The English source, project instructions, README, decisions, translation policy, local handoff and build configuration were reviewed. Measurements describe one network and one time window.

## Inventory and authority

The pnpm 12.25.1 workspace uses Node 24.22.1, Nx, Astro 7.5.1 and Starlight 0.43.3. Static pages ship via the manually deployed `dottape-docs` Worker and Static Assets on the apex. No pre-existing GitHub Actions workflow. The existing verify task runs Node tests, Astro checks, build and an artifact/link audit. The build already generates an XML sitemap. No alternative production host is declared.

The following 25 routes each exist at the root and under `/it/`, `/fr/` and `/es/`. Each has a Markdown representation under `/markdown/` (use `index.md` for the home and replace a trailing slash with `.md` elsewhere). The sitemap has exactly 100 HTML entries.

| Public paths | Authority and questions answered |
| --- | --- |
| / | Astro index, home and site translations. Purpose, intended audiences and project entry points. The headline alone did not identify the format. |
| /manifesto/, /principles/, /artists/, /curators/, /listeners/, /listen/ | Corresponding public docs. Why finite sides matter, who chooses the music and how a listener can try an implementation. |
| /spec/v0.1/ | Only `spec/v0.1/index.md` defines draft requirements. Localizations are informative. A public draft is intentional. Unpublished drafts are excluded. |
| /domain-model/, /glossary/ | Definitions and distinctions between recordings, editions and copies. |
| /playground/, /examples/ | Static instructions plus optional browser validator and audio, localized MDX and imported example/conformance files. Both Harbour Lights downloads are public. |
| /decisions/, /roadmap/, /governance/, /contributors/, /open-questions/ | Decision status, future work, review process, named creator and open issues. |
| /adr/0001/ through /adr/0003/, /rfc/0001/ through /rfc/0005/ | Mapped ADRs and review documents. Proposals do not override the draft. |

The precise paths come from `apps/docs/content.mjs`, the Astro pages and the four MDX entries. Translations mirror slugs under `translations/`. Public non-page surfaces include robots.txt, sitemap-index.xml, sitemap-0.xml, llms.txt, llms-full.txt, Markdown, the favicon, wordmark, cassette, generated drawings, hashed JS, CSS, search index and fixture resources. Static 404 is an error representation. Nothing under the operational docs, agent instructions, local context, CI or private notes belongs in these indexes.

## Transport evidence

- A records 104.21.92.42 and 172.67.186.52. AAAA records 2606:4700:3032::6815:5c2a and 2606:4700:3036::ac43:ba34. No visible apex CNAME. www returned NXDOMAIN. Local DS query refused, DNSSEC confirmed disabled by zone API.
- Verified Google Trust Services WE1 TLS certificate covering dottape.dev and its wildcard, 14 Dec 2026 through 12 Feb 2027. No certificate bypass. HTTP GET returned 301 to the HTTPS apex. Slashless spec returned 307 to /spec/v0.1/. Unknown path returned real 404.
- Home GET 200 with gzip and public, max-age=0, must-revalidate. TTFB 172 ms on IPv4 HTTP/1.1, 134 ms on IPv4 HTTP/2 and 137 ms on IPv6 HTTP/2. Spec GET 200 in 444 ms and HEAD 200 in 160 ms. Robots, llms and sitemap index returned 200, text/plain, text/plain and application/xml respectively.
- Both the direct Markdown and negotiated English v0.1 matched the canonical file byte for byte. HTML included the title, H1 and DT-01 without running scripts. Vary included Accept. No restrictive X-Robots-Tag or challenge header observed. All 100 built pages had canonical links. Four descriptions were each reused 22 times, 92 pages had og:title, zero had JSON-LD.
- Baseline lab sample in Chromium, 1366 × 840, English, cold navigation in one session, external frames blocked. Home / spec / Playground LCP in ms 460 / 232 / 184, layout shift sums 0.004 / 0 / 0.159. Encoded first-party JS bytes 5137 / 34196 / 25555 and CSS 2368 / 18770 / 3384. One render-blocking resource per page, no web fonts observed. One Tab event did not produce an INP sample. No field data.

## Access hypotheses

| Hypothesis | Finding on tested path |
| --- | --- |
| DNS or TLS failure, broken IPv4 or IPv6 | Excluded for these direct requests. Not proof for the remote browser network. |
| Authentication, 403, 429, 503, CAPTCHA or mandatory JS interstitial | Excluded on sampled responses. Anonymous clients read full HTML and Markdown. |
| Client-only content | Excluded for the specification. Interaction and validation need a browser, the draft does not. |
| Robots exclusion, managed robots overwrite or training opt-out | Excluded in the captured policy. Robots matched the repo. No conditional privileges. |
| AI blocking, WAF, Bot Fight Mode, rate limiting, geographic or ASN filtering | The public guidance covers each control. Bot Fight Mode caused selective challenges to PerplexityBot in follow-up testing. No event ties it to the original ChatGPT report. Geographic, ASN, other WAF and rate-limit effects on unobserved networks remain unverified. |
| Different content for crawler names | No difference in status, type or draft presence on the sampled GETs for Googlebot, bingbot, OAI-SearchBot, GPTBot, ChatGPT-User and ClaudeBot. These are simulations. |
| Retrieval tool failure | Confirmed as a symptom on the Codex web tool. It returned an internal error without an origin status or request identifier. A site-side cause is not established. |
| Search indexing, verified bot success or generated citations | Independent questions. A missing result cannot explain an HTTP failure. |

The [follow-up](verification.md) distinguishes working ChatGPT citations from the Codex web-tool failure and a separate [confirmed crawler challenge](cloudflare.md#sampled-zone-evidence). Priority order is to keep public reads working and obtain direct retrieval evidence, prevent accidental noindex or private publication, fix repeated metadata and language routing, stabilize citations and reduce layout shifts, then run continuous low-rate checks. No protection was weakened.

Reproduce with `dig dottape.dev A`, `dig dottape.dev AAAA`, `dig dottape.dev CNAME`, `dig +dnssec dottape.dev DS`, `dig www.dottape.dev A` and `openssl s_client -connect dottape.dev:443 -servername dottape.dev -verify_return_error </dev/null | openssl x509 -noout -subject -issuer -dates -ext subjectAltName`. Compare `curl -4 --http1.1 --compressed -sS -o /dev/null -w '%{http_code} %{time_starttransfer} %{size_download}' https://dottape.dev/` with `-4 --http2` and `-6 --http2`. Use GET and HEAD separately. Do not store raw cookie or authentication headers.
