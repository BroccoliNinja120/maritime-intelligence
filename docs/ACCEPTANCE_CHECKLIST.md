# Production acceptance checklist (live site)

## Status key (updated 2026-12-14, v9 candidate)
- **Verified by admin on hosted v8 (manual):** dashboards load; navigation; filters; tooltips; default KPI values (all four dashboards); world and country maps render; Unicode names; map_check loads (loading=false, ports=1500, error=none); BAVI-26 default event. Do not repeat; only regression-check after v9.
- **Fixed and verified locally (not hosted):** chart clipping (autosize fit), value labels, month-year axes, 0% formatting, Chokepoint layout, 50 m port-map coastline, compact peer-table numbers.
- **Automated:** 53/53 benchmarks, 35/35 formatter checks, iframe overflow audit (4 dashboards x 5-7 widths).
- **Pending hosted v9 verification:** every visual fix above, re-checked by the admin after publishing.
- **Pending non-admin verification:** second Google account; map_check hidden.
- **Pending real-device testing:** tablet and real phone. (Local 768/390/375 px emulation is NOT real-device testing.)

Site: https://maritime-intelligence.duckdns.org . Sign in with Google. Check in Chrome at desktop width and again at phone width (browser dev tools, 375 px wide).
Mark each box; note the dashboard and what you saw for any failure. First load of a dashboard after idle can take up to about 45 s on the small VM; later loads take a few seconds.

## A. Access and navigation
- [ ] Sign-in works; the home page lists exactly four dashboards: Global Maritime Overview, Chokepoint Monitoring, Port Intelligence, Supply Chain Disruptions.
- [ ] "Map check (internal)" is NOT visible when signed in as a non-admin user (use a second Google account that is not the admin). It is flagged admin-only.
- [ ] The dashboard menu at the top left switches between all four. Each page shows the same "Dashboards" line naming the current page in bold.
- [ ] Connector: in Claude, ask "How many ports are in the data?" and get 2,071.

## B. Every dashboard
- [ ] Title, one-sentence purpose, freshness chips (port data through 4 Dec 2026, last complete month Nov 2026, chokepoints through 6 Dec 2026, extracted 13 Dec 2026).
- [ ] Skeleton placeholders show while loading, then charts; no red error boxes.
- [ ] No text reading "Infinity", "NaN", "undefined" or "null"; missing comparisons read "n/a" or a plain sentence.
- [ ] Months read like "Nov 2026"; days like "14 Aug 2026"; percentages carry a sign and a % (+4.7%, −6.2%).
- [ ] Hovering a chart mark (line point, bar, heatmap cell, map bubble) shows a tooltip.
- [ ] Every map has a bubble-size legend; the map is not clipped.
- [ ] "Definitions and how to read this page" opens; the IMF source line says tonnes and capacity are modelled estimates.
- [ ] Phone width: no sideways scroll, no overlapping labels, legends fully visible, KPI cards in two columns.

## C. Global Maritime Overview
- [ ] KPIs (all regions): Nov 2026 core-port calls 140,543 (−6.2% vs same month last year); last 12 vs the 12 before −4.7%; index vs 2019 about 94; estimated tonnes about 1.92 bn.
- [ ] Region selector changes KPIs and charts (try Europe); the regional YoY chart still shows all regions.
- [ ] Year-by-month heatmap: no 2019 row; cells labelled with % on desktop, colours only on phones.

## D. Chokepoint Monitoring
- [ ] Suez Canal default: Nov 2026 transits 1,349 (+4.7% YoY); 7-day average 48; index vs 2023 about 60.
- [ ] Select Strait of Hormuz: KPIs and charts change; URL keeps the selection.
- [ ] Diamonds on the daily chart are labelled statistical flags, not confirmed events.
- [ ] Year-on-year table: clicking a row selects that chokepoint; the table does not scroll inside itself.

## E. Port Intelligence
- [ ] Default The Netherlands / Rotterdam: country and port selectors work; changing country resets the port.
- [ ] Rank KPI shows #1 in the country and the worldwide rank; peers table click selects another port.
- [ ] Pick a late-starting port (any port with a "Reporting began" chip): the amber notice appears and the 2019 index reads n/a.
- [ ] Map zooms to the country's ports; selected port is amber.

## F. Supply Chain Disruptions
- [ ] 132 events, 280 distinct ports listed, 44 events without ports; notice that the newest event (14 Aug 2026) is 112 days before port data ends.
- [ ] Event type and year filters change KPIs, charts and list; "Countries named in the most events" shows single countries (China, India, Philippines...), no "Philippines; Vietnam" bars, and says one event counts under each country it names.
- [ ] Click BAVI-26 in the events list: 37 ports compared; −35.6% vs same dates a year earlier; −29.9% vs the 28 days before; text says association, not impact.
- [ ] Click an event with no ports (e.g. HORMUZ-26): message explains nothing can be compared and names the chokepoint.
- [ ] The "Statistical anomalies (NOT confirmed events)" panel is visually separate (dashed border).

## G. Sign-off
- [ ] Anything failing above is listed in docs/UI_BACKLOG.md with dashboard and screen width.
