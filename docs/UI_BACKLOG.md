> **HISTORICAL DOCUMENT.** Polish backlog from the UI refinement phase; items were addressed or closed in later releases (see docs/ACCEPTANCE_LOG.md). It is kept as a record of how the project developed and is not a description of the current system. See README.md for the current architecture and status.

# UI polish backlog (final polishing phase)
Raised 2026-12-14 after the hosted check of Overview and Chokepoint dashboards. Not blockers.
- [ ] Axis label and legend readability (font size, contrast, wrapped legends).
- [ ] Check every chart for clipped axis labels at desktop, tablet and phone widths (left padding is currently fixed per chart).
- [ ] Heatmap colour contrast (Overview year-by-month, Chokepoint table) and clearer percentage units (show % in cells/legend).
- [ ] Chokepoint year-on-year table: review nested scrolling (table scrolls inside a scrolling page).
- [ ] Hide or remove the internal `map_check` dashboard before the public release (it is `private`, admin only).
- [ ] Phone width: month labels on the heatmap overlap.
- [ ] Phone width: bottom legends and right-edge axis titles/ticks are cut (Ports: "Estimated exports" legend; Disruptions: anomaly bar chart axis title and year-chart last label "2026").
- [ ] Long multi-country event names in the Disruptions country chart are truncated (PortWatch lists several countries in one field).

## Status update 2026-12-14 (first UI refinement pass, presentation only; no metric definitions changed)
- Done: larger axis/legend fonts and lighter muted text; right padding and single-column legends on narrow screens (legend clipping fixed on phones); Overview heatmap now labels each cell with its % and clips non-finite values (2019 has no prior year); Chokepoint table cells show signed % with stronger contrast, nested scroll removed; larger headings.
- Done: `map_check` is already flagged `private` (admin-only), so it is not shown to other users; it is kept for development. Still to confirm with a non-admin test account.
- Open: right-edge x-axis label clipping on the last tick of time charts (e.g. "2026"), anomaly bar-chart axis title on phones, heatmap month labels on phones, truncated long labels, hosted browser check of all four dashboards (Chrome extension was not connected).

## Status update 2026-12-14 (coordinated design pass, presentation only)
- Done: one set of formatters (ok/fmtInt/fmtBig/fmtPct/fmtNum, fmtMonth/fmtDay) and a sanitiser so non-finite values never reach charts or text; KPI sub-lines say 'No comparison available' instead of 'n/a vs ...'; dates read 'Nov 2026' / '14 Aug 2026'; 'Dashboards' line on every page; switcher descriptions rewritten; last x tick no longer clipped (labelFlush); heatmap cell text hidden on phones; '|z| >=' replaced by plain words.
- Open: hosted browser check (Chrome extension not connected; user to run docs/ACCEPTANCE_CHECKLIST.md); non-admin visibility of map_check; in-page links between dashboards are not possible without a verified iframe navigation route, so the platform menu is used.
