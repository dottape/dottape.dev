# Daily account and catalog stocks · policy 1

The scheduled producer takes one current reading per source per UTC day. A bucket labels the day of observation. Its collection timestamp gives the actual check time. These readings are neither midnight balances nor record creation dates. Use the latest published value and show its date. Never sum across days or substitute zero for a missing reading. Missed checks leave gaps. No historical records are recreated.

## Identity boundary

The identity query runs in the existing issuer's D1 binding (DB). The public report reads only released values in REGISTRY. No public filter reaches identity storage. The source must stay disabled until a separate privacy and deployment review approves setting `OBS_ACCOUNTS=enabled` in the intended environment. A missing or malformed credential or database is never a reason to use another identity store.

| Metric | Definition | Disclosure |
| --- | --- | --- |
| `accounts_registered` | Rows currently present in Better Auth's user table, including accounts without verified email | Lower bound in multiples of ten, withheld below the minimum |
| `accounts_email_verified` | Subset carrying the emailVerified flag | Lower bound in multiples of ten, withheld if either the flagged or unflagged group is below the minimum or a flag is invalid |

The minimum is the larger of ten and the configured OBS_THRESHOLD rounded up to a multiple of ten. Thresholding and rounding occur inside a single SQL statement. No identifiers, roles, domains, timestamps for individual records, linked provider counts, sessions, tokens or verification attempts leave DB. A wallet account can legitimately lack verified email. Do not label the complement as pending registration or use either series to infer distinct people. Subtracting these lower bounds cannot recover exact subgroup sizes. Do not compute a verified ratio or gross account creation and deletion flows from them.

The scheduler lease and previous successful collection time prevent multiple public readings within a day. Suppressed values leave no point. The same stored readings back every export and rollup. Do not rerun with alternative thresholds or add intersecting breakdowns. Rounding can reveal that a threshold was crossed and cannot guarantee anonymity against auxiliary knowledge. Keep disabled if this residual risk is unacceptable. Disabling collection does not erase previously published aggregates. Review retention and publication separately.

## Catalog boundary

`catalog_public_tapes` uses the unfiltered local public catalog handler against REGISTRY. It counts distinct eligible edition digests, even when multiple ready nodes serve them. The digest stays inside the collector. No network request is made. Eligibility includes the current pilot pins, track information, grants, verification and replica health. A successfully read empty catalog is an observed zero for listings. A failed read is unavailable. A drop can reflect an unavailable replica rather than withdrawal of an edition.

Catalog entries, archives, credited parties, authors, creator profiles and publishers are different units. Per-work reporting requires an explicit public publication decision, permission from the artist or publisher, an approved public identifier, sufficiently large non-overlapping cohorts and an assessment of residual disclosure. No per-work series, listener history, implied remuneration or ranking is derived here.

## Verification

Run `mise exec -- node --test scripts/observatory-stocks.test.mjs`. The tests use the repository's SQLite migrations, a local D1 interface and synthetic records. They exercise eligibility and suppression without contacting real accounts or production storage. Before release compare one approved aggregate snapshot with the corresponding source query at the same instant, then verify daily cadence, report freshness and access controls on the approved environment.
