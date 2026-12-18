# Changelog

## 26.12.1.3 — 2026-12-18

- Merge DATAflor DFDTMVISPOINT objects as standard 3D points and report the count per drawing.

## 26.12.1.2 — 2026-12-18

- Bind imported layers to the output drawing’s material and plot style to prevent handle collisions during merge.

## 26.12.1.1 — 2026-12-18

- Show signed segment grade in the 3D tooltip. Report unsupported entities without a layer during merge. Adopt year.month.major.subversion.

## 26.23.1 — 2026-12-17

- Show horizontal and spatial lengths and interpolated cursor elevation for 3D polylines. Preserve profile vertices in the result preview.

## 26.22.1 — 2026-12-16

- Compare and merge drawings, retain the viewport when toggling visibility and inspect DXF layer names, lengths and areas on hover.

## 26.21.2 — 2026-12-16

- Compare multiple DXFs in the viewer, switch between file selections and merge into one projected R2018 drawing.

## 26.21.1 — 2026-12-16

- Local XYZ control points, mean height offset and spatial Helmert fit with separate horizontal and vertical residuals.

## 26.20.2 — 2026-12-16

- Georeference local XY drawings with control pairs, a map overlay, independent check points and a registration report.

## 26.20.1 — 2026-12-16

- Map for spatial groups and outliers, adjustable coordinate grid in both viewers and more space beside layer counts.
- Interactive source and result viewer with drawing and map modes, ALKIS, layer filters, labels and fullscreen.
- Independent projected source and target, UTM zone changes, horizontal DB_REF and filename hints.

## 26.19.1 — 2026-11-02

- “About me” now describes DXF Coordinate Forge instead of Geodata Inspector & Cleaner (DE/EN).

## 26.18.3 — 2026-11-02

- Favicon: variant with a thicker stroke (more legible at 16 px).

## 26.18.2 — 2026-11-02

- Favicon now matches the header mark exactly: white tile with a light blue frame (radius 9/34 of the edge length) and the blue forge symbol of the light interface, instead of the former dark tile. Added `favicon-32.png` and `apple-touch-icon.png` (rendered from the SVG) and linked all three in `index.html`.

## 26.18.1 — 2026-11-02

- Look aligned with Geodata Inspector & Cleaner: header with framed mark, upper-case title with version and a short tagline, privacy chip; header actions in fixed order “About” (menu: About me, Copyright), help “(i)”, interface button, language button — all as quiet bordered buttons. The GitHub icon is gone from the header (source code stays linked in the footer).
- New “About me” dialog (same text as in Geodata Inspector & Cleaner); “Copyright” opens the license dialog, help “(i)” opens the help / bug report / contact dialog. All dialogs share the Cleaner layout (eyebrow, title, subtitle, OK button).
- Eyebrows, headings, panels and secondary buttons follow the Cleaner styles; the “Good to know” eyebrow is now translated.
- Font: Inter, self-hosted via `@fontsource-variable/inter` 5.3.0 (SIL OFL 1.1, © The Inter Project Authors) and bundled; Google Fonts (DM Sans, Manrope) removed, so no request goes to a font CDN any more. Listed in the license dialog and the third-party notices.
- “More apps”: MeasureMap now links to https://measuremap-viewer-editor.netlify.app/; Geoid Forge is renamed “Geoid-TIFF 2 PGM Converter” at https://geoid-tiff2pgm-converter.netlify.app/.
- Transformation, preflight and export are unchanged.

## 26.17.1 — 2026-11-02

- Version scheme changed from `YY.MM.feature.fix` (last 26.11.15.x/26.11.16.0) to `Jahr.Push.Iteration` (two-digit year · running number of the GitHub push to `main` in the year · iteration). The push counter is derived from the number of `main` commits in 2026 (16 so far, so this push is the 17th). The interim number 26.11.16.0 was never released.
- Unified look of Michael Radeck's public apps: the green colour scheme is replaced by the neutral grey/blue scheme (light and dark), including the app icon; status colours stay semantic (ok/warning/error).
- Interface button cycles automatic (follows the system setting) / light / dark; the choice is stored and applied before the first paint, so nothing flashes. A deliberately chosen dark theme or English UI from earlier versions is carried over.
- Language button shows a vector flag (DE black-red-gold, GB Union Jack) plus “DE”/“EN”; on first visit the browser language decides.
- Two footer bars: “More apps” (Geodata Inspector & Cleaner, GeoTIFF Inspector, MeasureMap, Geoid Forge, PointCloud Manager, GPS / UTM Converter, SkyCheck, michael-radeck.de) and author, year, version with OpenStreetMap, BeTA2007 (LDBV), source code, help / bug report / contact (dialog, version in the mail subject), licenses / copyright (dialog with link to the full notices), imprint and Ko-fi.
- Window title shows the version. Transformation, preflight and export are unchanged.

## 26.09.15.0 — 2026-10-01

- Step 04: removed duplicates appear as a fourth, highlighted tile “Object duplicates removed”; the partial-export notice no longer counts them and only appears when objects are really missing.
- Preflight object list: duplicate findings read “Object duplicate of #… – removed/kept” (German UI in German) instead of the technical English reason.

## 26.09.14.0 — 2026-09-30

- Transparency slider for the OSM background next to “Show OSM background” (default 50 %); changes apply without rebuilding the map.

## 26.09.13.0 — 2026-09-30

- Map and drawing preview show the effective DXF colours (object true colour, ACI or layer colour) instead of fixed magenta/purple; light colours are outlined on the map.

## 26.09.12.0 — 2026-09-30

- Output format selectable in step 03: DXF R2018 (default) or R2000 (AutoCAD 2000). For R2000 true colours are mapped to the nearest AutoCAD colour index and reported; MESH entities are omitted with a note instead of being dropped silently.

## 26.09.11.0 — 2026-09-30

- Exact duplicates (same layer and across layers) are removed from the export by default; the first object found stays. One button keeps them after all; the wording states what is removed.
- OpenStreetMap background is shown immediately with the transformed preview (can be switched off; privacy note kept).
- “Select all” renamed to “Reset selection”, since the reset keeps duplicates removed.

## 26.09.10.0 — 2026-09-30

- UTM32 → GK4 as second direction (same BeTA2007/NTv2 grid applied inversely); GK4 → UTM → GK4 round trip below 1 µm.
- Source system detected from coordinate ranges as in Geodata Inspector (GK4 with zone prefix 4, UTM32 without zone prefix); manual override in the preflight; objects in the other system flagged. Header, preview, sample table and file name (`_EPSG25832` / `_EPSG31468`) follow the direction.
- Preflight starts immediately after loading a file; the “Inspect file” button is gone.
- No acknowledgement checkboxes before download: limitations and omissions stay visible in step 04 and in the report, blockers still prevent export.

## 26.09.9.0 — 2026-09-30

- Tests workflow uses `actions/checkout`, `setup-node` and `setup-python` v7 (Node.js 24 runtime); removes the Node.js 20 deprecation warning. App behaviour unchanged.

## 26.09.8.0 — 2026-09-30

- Project permission allowlist for Claude Code (`.claude/settings.json`): tests, typecheck and read-only GitHub PR queries run without confirmation prompts. App behaviour unchanged.
- `CLAUDE.md`: the trigger “push” covers the full flow (version, CHANGELOG/README, checks, PR, merge after green Tests).

## 26.09.7.0 — 2026-09-30

- GitHub Actions workflow: build (typecheck), Python engine tests and Node/WebAssembly runtime tests on every pull request and push to `main`; no artifacts uploaded.

## 26.09.6.0 — 2026-09-30

- Exact duplicate detection in the preflight following Geodata Inspector & Cleaner: same-layer and cross-layer categories, A/B semantics, no tolerance, handles ignored; per-category “exclude all B” and per-object findings.

## 26.09.5.0 — 2026-09-30

- Optional conversion of QGIS symbol blocks (`symbolLayer<n>`) to POINTs at their insertion point, keeping Z, layer and colour; reported as a transformation note.
- Engine report version aligned with the app version (was still 26.09.2.0).

## 26.09.4.0 — 2026-09-30

- Preflight detects QGIS symbol blocks (`symbolLayer<n>`) from DXF exports with symbology, reports count and marker size, flags each reference and offers one-click exclusion plus the QGIS re-export recommendation (“No symbology”).

## 26.09.3.0 — 2026-09-30

- Linear workflow: step bar (01–04) with current state and a “next step” hint naming the exact button to click.
- Transformation settings (step 03) moved directly below the preflight (step 02), so steps follow reading order instead of alternating between columns.
- Placeholders explain when steps 02–04 become available; automatic scrolling to the preflight after inspection and to the preview after transformation.
- Grid option states that BeTA2007 is bundled with the app.

## 26.09.2.0 — 2026-09-22

- Local preflight before transformation: counts, spatial groups, GK4 plausibility, extent inflation and per-object findings.
- Explicit selection by area, layer/type and individual object; optional POINT exclusion preserving line/mesh vertices.
- Partial exports with a complete omission ledger, separate confirmation and atomic per-source rollback.
- Source recovery/audit findings reported; invalid units/grids and empty/invalid outputs remain blocked.
- Actual transformed DXF lines and points on an opt-in OSM background; hover metadata and explicit preview limits.
- DE/EN interface, dark/light styling, native engine tests, WebAssembly tests and worker consent regression tests.

## 26.09.1.0

- Initial local-first GK4 → UTM32 DXF converter with BeTA2007/custom NTv2, bilingual interface, previews and inspection reports.
