# Public translations

English is the source language. Only the Markdown in `spec/` defines the normative draft. Italian, French and Spanish translations are informative. Preserve every requirement identifier, example, field name, code block and decision status when updating them. Review all three translations whenever the source changes.

Mirror the page slugs from `apps/docs/content.mjs` under each language directory. Keep root-relative page links in Markdown so the static build can localize them. The examples page uses MDX in the website content collection and imports the original fixtures. The site translates its own interface, never the artist’s lyrics, titles, credits, artwork or the contents of a signed file.

English keeps the existing URLs. Italian, French and Spanish use `/it/`, `/fr/` and `/es/`. A language prefix always wins. On unprefixed pages the browser reads the saved manual choice, then checks the browser's ordered languages, including regional variants. English is the fallback. Without JavaScript each URL serves its static language directly.
