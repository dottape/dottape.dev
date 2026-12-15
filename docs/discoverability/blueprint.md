# Blueprint composition

The interface follows the DotTape home page. The shared source is
[`blueprint.css`](../../apps/docs/src/styles/blueprint.css). The documentation and Studio import
it at build time. The portals serve the same source inside their CSS response. Each origin
serves its own assets and saves only its own theme preference. The reader and the file
format have no dependency on this stylesheet.

## Page anatomy

1. Use `.dt-frame` for the same page edges as the home page. Place the reel wordmark
   at the start of the header and navigation and preferences at the end. On narrow
   screens, move navigation to its own line. Keep the document navigation in Starlight.
2. Open with one heading. Use `.dt-spread` for a short introduction and its companion
   drawing, search or data. Start at 39 to 56 and adjust for the intrinsic width of the
   material. Use `.dt-workbench` for the more compact Studio and Playground introductions.
   Present a task and its controls together. Preserve source order on phones.
3. Give working sections a `.dt-section-title` with a `.dt-index`, a title that can
   wrap and an optional reading at the right. Align both sides of the editor and both
   panes of the inspector. Use a single rule between related content. Reserve solid ink
   for the primary action and short readings.
4. Place the Network diagram beside the explanation and its legend underneath. Follow
   with totals and the availability matrix. In the catalog, keep search above editions
   and pair credits with the selected edition. In Analytics, put the time range before
   the totals and chart, then provide the exact values and rankings.

## Drawings and checks

Use thin orthographic outlines, separate visible and hidden edges, hatching and indexed
labels for explanatory drawings. Use dimensions only when they convey information.
Keep actual labels and booklet covers in their original colors. Use the cassette front
without dimensions, paper textures or a placeholder booklet for a real edition.
Mermaid supplies the routes and translated text. `apps/docs/blueprint-diagrams.mjs`
adds the drawing details. Keep the diagram's text equivalent and reading order intact.

Run `mise run verify`, then `node scripts/blueprint-browser.mjs` with the local docs,
Studio and portals Workers on ports 8793, 8795 and 8818 and the demo registry available.
Use `PLAYWRIGHT_MODULE` for an external Playwright installation.
Compare the generated views in `output/playwright/blueprint/local/` at 375, 800 and
1240 px. Repeat with `--live` after an authorized release. The checks use disposable
browser contexts, inspect existing pages and exercise the theme switch without playing
audio, posting comments or downloading a registry edition.

## Select controls

Use a native select with class `dt-select`, a visible label or accessible name and the shared arrow gutter. Leave 2.5rem on the trailing edge for the chevron and inset the outer stroke by .9rem. The theme and language selectors supplied by Starlight keep their own icons. The picker uses paper, ink, thin rules, a check mark and the selected theme's accent where base-select is supported. Preserve platform controls in forced colors and native menus elsewhere. Check keyboard opening, option movement and Escape on desktop and a narrow dark screen using `scripts/blueprint-select-browser.mjs`.

### Observatory dashboards

Lead with the question a reader can answer. Compare repositories by repository, sites by hostname and daily audience by zone. Use a shared baseline in a ranking, mark gaps and distinguish unavailable data from zero. Keep the UTC range visible. Country maps use a hatched fallback and a separate table including unmapped territories. Keep advanced filters, exact series and provenance within keyboard-operated disclosures. All summaries and links work without JavaScript.
