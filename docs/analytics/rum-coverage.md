# Public browser coverage check

On 20 December 2026 at 06:47 UTC, Chromium and WebKit opened each public HTTPS root from one network location with fresh contexts. All 14 root responses were HTTP 200. Neither engine observed a Cloudflare beacon element, script request or RUM submission attempt. None of those responses contained the no-transform cache directive. The enforced policy observations agreed between engines.

| Root | External beacon script | Same-origin RUM submission |
| --- | --- | --- |
| dottape.dev | Allowed | Allowed |
| studio.dottape.dev | Blocked | Blocked |
| registry.dottape.dev | Blocked | Allowed |
| stats.dottape.dev | Blocked | Allowed |
| network.dottape.dev | Blocked | Allowed |
| community.dottape.dev | No enforced CSP observed | No enforced CSP observed |
| unstream.app | Blocked | Allowed |

The columns describe the observed content security policy (CSP) for the [standard Cloudflare script and proxied reporting destination](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/). An allowed source does not prove injection, successful execution or delivery. A blocked source describes the standard external script without a matching nonce or hash. A same-origin product event receiver has separate consent and may have a narrower connection policy. Changing that receiver does not establish RUM coverage.

## Reproduction

From the repository root, use an existing Playwright installation with Chromium and WebKit. Omit PLAYWRIGHT_MODULE when the package resolves directly.

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs mise exec -- node scripts/rum-coverage.mjs
```

The check opens only the seven root documents and permits a limited subset of page resources. It rejects non-GET traffic, API requests, RUM submissions, subframe navigation and third-party resources apart from the standard external beacon script. It blocks service workers. It neither signs in nor interacts with content. It counts matching script elements at load, requested script loads and blocked RUM submissions through page exit. Counts are diagnostic. Missing scripts are a possible coverage gap and carry no estimate of audience size. A failed navigation or duplicate script causes a nonzero exit. The CSP check handles the explicit source lists in this deployment. Review complex or changed policies manually.

## Interpretation and follow-up

Cloudflare [supports regional exclusions and site-specific setup](https://developers.cloudflare.com/web-analytics/get-started/). The observations cannot establish the setting used by the account or the cause of an absent script. Existing provider records can come from different dates, routes, browser policies or regions. A successful scheduled read verifies access to reports only.

1. With site-management access, review each site tag, regional exclusion and path rule. Keep authentication, private file views, recovery, account management and sensitive routes excluded. Check every subdomain sharing a tag.
2. Avoid a second snippet or a blanket CSP relaxation. Before any approved change, isolate static public pages and review query and referrer handling, consent and provider retention. Preserve Studio file isolation and player privacy.
3. Repeat from authorized in-scope and excluded regions. Test localized pages, route transitions and blocked-script behavior separately. Compare against an independently eligible closed UTC reporting window using the same host, site tag and allowlist. These probes cannot verify ingestion because submissions are intentionally blocked.

## Provider comparison

A read-only account GraphQL check of 15–19 December 2026 UTC found data on five dates for Docs and Stats, four for Community, Network and Registry, and one for Studio and Unstream respectively. These are counts of dates with at least one reported observation on the host. They are not percentages of traffic. Both existing site tags were verified. An exact replay using the production host, site and public path filters for 19 December yielded no publishable cells on the seven hosts.

The account RUM site management API returned 403. No global tag or whitelist was added. Do not relax player or account security to increase coverage. Audit regional exclusions and path rules with authorized site management access before changing injection. Aggregate telemetry for local exports and listening uses independent, explicit choices and is not RUM.
