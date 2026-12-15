> **HISTORICAL DOCUMENT.** Checklist used during acceptance; current results are in docs/ACCEPTANCE_LOG.md and README.md. It is kept as a record of how the project developed and is not a description of the current system. See README.md for the current architecture and status.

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


## FINAL REVIEW ROUND (v9, live) - one pass, about 25 minutes
Admin account first, Chrome, desktop (>=1366 px). First load after idle may take ~45 s. Write "OK" or the dashboard + what you saw. Items already confirmed on v8 (KPI values, filters, tooltips, BAVI-26 default) only need a glance.
**1. Global Maritime Overview**
- [ ] KPIs 140,543 / -6.2% / -4.7% / 94 / 1.92 bn / -5.7%.
- [ ] "Port calls by vessel type": first and last bars fully visible; legend not cut off.
- [ ] Regional YoY chart: axis labels read like "Dec 2023", years visible; no "-0%" in the heatmap; no 2019 row.
- [ ] Top 15 countries: every bar complete, numbers at bar ends, axis ends beyond the longest bar, Türkiye shown correctly. Select Europe: chart and KPIs change.
- [ ] Map: whole map visible, both legends visible, no big blank gap, note says top 1,500 ports.
**2. Chokepoint Monitoring (Suez Canal)**
- [ ] KPIs 1,349 / +4.7% / 48 / 60 / 57.1 m / 1 unusual day.
- [ ] "Daily transits" y-axis title visible; legend title "Statistically unusual day" complete.
- [ ] Map is larger, with the vessel-type card and "Busiest chokepoints" list beside it; clicking a list row or table row changes the selection.
- [ ] YoY table full width, no empty gap beside the vessel-type chart.
**3. Port Intelligence (Rotterdam)**
- [ ] KPIs 29,927 / -0.9% / 342.6 m / -3.2% / 73% / #1 / #7 / 82.
- [ ] "Last 26 weeks" and monthly charts: left axis title visible, right end not cut.
- [ ] Peer table tonnes read like 342.6M / 55.0M / 265.8K (hover shows full value); click a row: KPIs and highlight update.
- [ ] Map shows a detailed coastline and labels; try Singapore, United States, France, Malta, Iceland. (Overlapping labels in Malta are a known minor limitation.)
**4. Supply Chain Disruptions**
- [ ] KPIs 132 / 280 / 18.3 d / 44 / 14 Aug 2026; BAVI-26 selected: 37 ports, 2.78, -35.6%, -29.9%.
- [ ] Countries chart: China 21 bar complete with label, axis reaches 25 (ticks 0-25), India 15, Philippines 13.
- [ ] Anomaly chart readable; event table scrolls; small-sample warning appears for events with <5 ports.
**5. Non-admin access (second Google account)**
- [ ] Signs in; exactly four dashboards listed; "Map check (internal)" NOT visible; all four load.
**6. Devices**
- [ ] Phone (real): no sideways scroll, KPIs two per row, heatmap cells colour only, map legends not cut.
- [ ] Tablet (real or portrait): layouts readable.
- [ ] Browser console (F12): no red errors on any dashboard.
When all boxes pass, tell me and I will mark acceptance complete; any failure: send dashboard, width, screenshot.


## HOSTED v10 TARGETED CHECK (desktop, admin; about 10 minutes)
1. **Ranking order** (largest at top, then descending; value labels at bar ends):
   - [ ] Overview: Top 15 countries (try region Europe, then back to All regions: still descending).
   - [ ] Chokepoints: Transits by vessel type (try another chokepoint).
   - [ ] Ports: Port calls by vessel type (try another country).
   - [ ] Disruptions: Countries named in the most events (China 21 first).
   - [ ] Disruptions: Statistical anomalies.
2. **Chokepoints monthly chart** (Suez Canal):
   - [ ] x-axis labels visible across 2019-2026 (e.g. Jan 2019, Jan 2020, ...), first and last not clipped.
3. **Anomaly legend** (daily chart):
   - [ ] Title "Statistically unusual day" with BOTH entries "Unusually low day" and "Unusually high day" (diamonds, amber and blue).
4. **Chokepoint layout:**
   - [ ] Map about 70% width; vessel-type chart and "Busiest chokepoints" list readable at about 30%; heatmap table full width below; no horizontal scroll.
5. **Overview:**
   - [ ] Vessel-type chart: quarterly or six-month labels on a wide screen.
   - [ ] Map: the size legend (0 ... 40k) on one row.
6. **Disruptions 2019 fix:**
   - [ ] Set year to 2019: no "NaN" anywhere; the comparison cards say "No full prior-year window" / "No 28-day pre-period" or show numbers. Set back to All years: BAVI-26 default (37 ports, 2.78, -35.6%, -29.9%).
7. **Pending (not part of this check):** non-admin access, real phone/tablet, live browser console (F12) - tick separately.
If something fails, send the dashboard, browser width and a screenshot. Do not start v11 unless it is a functional, numerical, security or usability defect.


## HOSTED v11 TARGETED CHECK (v11 is published)
- [ ] Chokepoints daily chart: x labels are unique dates (e.g. 01 Sep, 01 Oct...), no repeats, anomalies diamonds, 7-day line unchanged.
- [ ] Ports: switch Netherlands -> Vietnam -> Netherlands quickly; no Rotterdam values next to Cai Mep (brief "n/a" is expected); final values: Cai Mep 4,761 / 46.7 m / 58% / #1 / 175.
- [ ] Ports map for Vietnam: Cai Mep labelled, Saigon label hidden (tooltip still works).
- [ ] Phone width (real device): Overview and Ports map legends, including 40k, fully visible.
- [ ] Still pending separately: Disruptions 2019 + reset, non-admin access (map_check hidden/denied), real devices, live console and network, hosted rendering performance.
- [ ] Disruptions, event type Other: events HORMUZ-26 / US PORTS STRIKE / RED SEA TENSIONS / RESTRICTIONS PANAMA CANAL read "Other event (country not listed)" (event note, row hover, map tooltip); no word "null" anywhere; a known event still reads e.g. "Earthquake in Japan"; a multi-country event keeps both names.


## FINAL ACCEPTANCE STATUS (after v12, 2026-12-14)
### VERIFIED
- [auto] Deployed commit cc4e521 (v12), health ok, 53/53 hosted benchmarks, MCP connector parity (China 21, India 15, Philippines 13; Nov 2026 calls 140,543, YoY -6.18%), hosted BAVI-26 query 37 rows, VM CPU 22-26% (61% peak at publish), rollback tags to v11.
- [auto/local] 45 unit checks, 4 dashboards x 7 widths audit, filter and rapid-selection regression, all 132 events table states, simulated delayed/failed/empty responses.
- [admin, hosted desktop, v10/v11 reviews] Overview, Chokepoints, Ports (incl. Cai Mep values, map labels, diagnostic ports=1500), Disruptions defaults, ranking order, axis labels, legends, layouts, Unicode, KPI values.
### PENDING (admin / user)
- [ ] Hosted v12: Disruptions BAVI-26 table shows 37 rows (Ningbo first); then check an event with no ports (note, no table) and the Network request for disruption_windows (status, time).
- [ ] Hosted Disruptions 2019 filter and reset to All years; event type Other wording ("country not listed").
- [ ] Non-admin Google account: navigation visibility and direct access to map_check (must be hidden/denied).
- [ ] Real phone and tablet (map legends incl. 40k, KPIs, legends, tables).
- [ ] Live browser console (F12) and failed network requests on all four dashboards.
- [ ] Hosted page-rendering performance (cold/warm).
- [ ] Pre-submission security review, then make repo public.
### ACCEPTED LIMITATIONS
Empty ranking charts show no bars/message; estimated PortWatch figures; VM memory not measured.


## STATUS AFTER MANUAL ACCEPTANCE (2026-12-15)
- [x] Hosted desktop review of all four dashboards [manual]. - [x] Google OAuth and non-admin access; map_check 404 [manual]. - [x] No JavaScript runtime errors; Vega warnings gone [manual]. - [x] MCP functional acceptance, 7/7 scenarios [manual]. - [x] Port-level figures verified against raw Parquet SQL [read-only check].
- [ ] Tablet (skipped by choice) and real phone. - [ ] Chrome Issues-panel form-field check on hosted. - [ ] Hosted page-rendering performance. - [ ] Real-user acceptance testing. - [ ] Pre-submission security review, then public repo. - [ ] Demo video, user-testing report, written reports.
