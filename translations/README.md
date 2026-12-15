# Public translations

English is the source language. Only the Markdown in `spec/` defines the normative draft. Italian, French and Spanish translations are informative. Preserve every requirement identifier, example, field name, code block and decision status when updating them. Review all three translations whenever the source changes.

Mirror the page slugs from [the content map](../apps/docs/content.mjs) under each language directory. Keep root-relative page links in Markdown so the static build can localize them. The examples page uses MDX in the website content collection and imports the original fixtures. The site translates its own interface, never the artist’s lyrics, titles, credits, artwork or the contents of a signed file.

English keeps the existing URLs. Italian, French and Spanish use `/it/`, `/fr/` and `/es/`. Only HTML visits to `/` negotiate language. The Worker prefers the language selected on the site to the browser’s language settings. Use `/?lang=en` to open the English homepage explicitly. Localized URLs and internal paths keep their own language. The language switch links equivalent pages, with native links when scripting is off. Explicit legacy language queries still work. Only the shared error document needs a fallback to saved or browser preferences.

For [DotTape](../README.md) interface changes, check the [site dictionaries](../apps/docs/src/i18n/), [Studio strings](../apps/studio/src/copy.ts) and [portal views](../apps/docs/portals/). A change to a reporting rule also needs matching language in the [analytics guide](../docs/open-analytics.md) and [privacy notice](../docs/privacy.md). Run `mise run verify` from the repository root and inspect each affected locale.

Keep glossary entries in the same order as the English source. The build aligns each translated term with the English fragment identifier. Check the mapping when inserting, moving or renaming terms. Preserve DT identifiers verbatim.
