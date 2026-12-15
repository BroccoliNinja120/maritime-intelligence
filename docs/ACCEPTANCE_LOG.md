# Final acceptance log (live v7, main@8ab6a7e)

Rollback points: tag `rollback-live-v6` (c21f7e4), `rollback-live-v2`. Checklist: docs/ACCEPTANCE_CHECKLIST.md.

## Automated, done 2026-12-14
- Server health ok; dataset version 7 compiled; 49/49 benchmarks pass against hosted data.
- Live connector parity vs v6: BAVI-26 window (37 ports, 2.7813, 4.3219, -35.65%, 3.9691, -29.93%) and regional YoY Nov 2026 identical.
- VM e2-micro running. CPU (15-min max, last 3 h): 23-65% in normal use; 125% and 199% peaks while I ran benchmarks/publishes (shared-core burst). Memory not measured (no agent; no SSH to avoid changing project SSH keys). Warm query latency 0.4-1 s.
- Note: unauthenticated GET of any dashboard URL, including a non-existent one, returns 307 (login), so URL probing cannot prove availability; manual check needed.

## Manual, pending (one dashboard at a time)
| Step | Area | Result | Issues found |
|---|---|---|---|
| 1 | Access, navigation, non-admin / map_check | | |
| 2 | Global Maritime Overview | | |
| 3 | Chokepoint Monitoring | | |
| 4 | Port Intelligence | | |
| 5 | Supply Chain Disruptions | | |
| 6 | Phone width pass (all four) | | |

## Issue priority scale
P1 blocks user testing or gives a wrong number; P2 confusing/unprofessional but usable; P3 polish.

## Findings from the admin's manual pass of live v7 (2026-12-14) and follow-up
Reported by the admin in Chrome: Chokepoint Monitoring, Port Intelligence, Supply Chain Disruptions and `map_check` (loading=false, ports=1500, error=none) render. NOT yet manually tested: Global Maritime Overview, non-admin access, filters and interactive behaviour on the live site.

### Verified by me (local static preview of the built dashboards, benchmarks, connector)
| # | Finding | Priority | Status |
|---|---|---|---|
| V1 | Country ranking data is correct: dashboard query == benchmark == connector (China 21, India 15, Philippines 13). Locally every bar is proportional (China 21 of an axis ending at 22). Could not reproduce a short China bar. | P1 (checked) | Data OK. Regression tests Q47 (all events) and Q48 (cyclones 2023) added. |
| V2 | Real layout defect that explains it: plot width was computed as card width - 100, so with wide left padding the plot overflowed its card by about 34 px and clipped the right end of axes and last tick on every bar chart. | P1 | Fixed in shared layer: plot width = card width minus padding. Needs re-check on live. |
| V3 | Vessel-type charts: chokepoint note said 'Share' while bars show absolute transits; port chart title ambiguous. | P2 | Fixed: titles/notes say bars are numbers of transits / port calls; tooltips give the share. Overview stacked chart note says 'not shares'. |
| V4 | Port Intelligence map showed a large part of the northern hemisphere for small countries (zoom was capped). | P2 | Fixed: regional fit (at least 14 x 8 degrees around the country, outlier ports trimmed); Netherlands now shows the Netherlands, North Sea, southern England. Embedded coastline, no network calls. |
| V5 | Map heights and whitespace; legends clipped/cut or showing '...4 entries', '0M'. | P2 | Fixed: world maps aspect 0.52 (capped), compact size legend (about 4 entries, 0 / 100M / 200M style), legends stack on narrow screens, titles no longer truncated. |
| V6 | Anomaly chart axis had 7 ticks; country names truncated. | P3 | Fixed: tick count adapts to plot width; wider label area on desktop (Taiwan Province of China fits). On phones very long names are still shortened with an ellipsis. |
| V7 | Chokepoint year-on-year table headers wrapped on two lines. | P3 | Fixed (no wrap, horizontal scroll only if the card is too narrow). |
| V8 | Disruptions event comparison opened on a one-port event (Ende, Indonesia: -100% on 2 calls) which reads as dramatic. | P2 | Fixed: opens on the event with the most ports; fewer than 5 ports adds a small-sample warning. Definitions unchanged. |
| V9 | Checked at 375 px (phone), about 1024 px and 1366 px (laptop): no sideways scroll, no error boxes, no 'Infinity/NaN/undefined/null' text, all four dashboards. | - | Local only; live to be confirmed. |
| V10 | Benchmarks: 51/51 pass locally (49 earlier + Q47, Q48). Hosted data unchanged since v7, so hosted run to be repeated after publishing v8. | - | |

### Still requires manual testing on the live site (after v8 is published, with your approval)
- Global Maritime Overview: all of docs/ACCEPTANCE_CHECKLIST.md section C.
- Non-admin account: sign-in, four dashboards listed, `map_check` not listed.
- Filters/selectors on all four (region, chokepoint, country/port, event type/year, event click).
- China bar on the live Disruptions chart reaches the right end of the plot (axis ends at 22).
- Phone check on a real phone.
- Tablet width (768) not checked at all.

### Remaining known issues (P3)
- Long country names on phones are ellipsised.
- Overview ports map in a half-width card is small (kept; 1,500 bubbles).
- (Withdrawn) Earlier note about garbled place names was a false alarm, see 'v8 deployment' below.

## v8 deployment (live, main@7202a6a, 2026-12-14) - automated checks
- Rollback tags: rollback-live-v2, rollback-live-v6, rollback-live-v7 (v7 = 8ab6a7e).
- Health ok; dataset version 8 compiled. 53/53 benchmarks pass against HOSTED data (51 earlier + Q49, Q50 below).
- Connector parity with v7: BAVI-26 window identical (37 ports, 2.7813, -35.65%, -29.93%).
- Dashboard country-ranking query on the live connector: China 21, India 15, Philippines 13, then Afghanistan, Mexico, Mozambique, Taiwan Province of China, Vietnam 9 each, United States 8, Madagascar 5. Matches Q47.
- VM e2-micro (CPU 5-min max, last hour): 21-44% in normal use; 107-114% for about 10 minutes while publish and benchmarks ran (shared-core burst); warm queries 0.05-0.4 s. No resources added.

### Encoding investigation (Reunion, Turkiye)
- Result: NO data defect. Raw, curated and hosted data hold correct UTF-8 (Reunion is bytes 52 C3 A9 75 6E 69 6F 6E); no U+FFFD replacement character exists in any text column of ports, disruptions or chokepoints; the hosted connector returns Türkiye (38 ports), Côte d'Ivoire (3), Curaçao (3), Réunion (1) correctly, and the Overview chart renders Türkiye correctly.
- Cause of my earlier false alarm: the Windows console (cp1252) displayed accented characters as the replacement symbol.
- Real bug found and fixed in the TEST HARNESS: tests/benchmark.py decoded Node's UTF-8 output with the Windows code page, so any non-ASCII comparison failed. It now decodes as UTF-8. Q49 (exact accented names and counts) and Q50 (no U+FFFD in country or port names) guard against a real problem in future.
- No data-processing change, no change to identifiers or aggregation, no re-upload needed.
- If the admin still sees garbled names in a browser, it is a browser/font issue; please send a screenshot and the dashboard name.

### Acceptance status
NOT COMPLETE. Awaiting the admin's manual verification of the hosted v8 dashboards (all four), interactive filters, and non-admin access (docs/ACCEPTANCE_CHECKLIST.md). Items in 'Still requires manual testing' above remain open; V2 (clipped axis end / China bar) must be re-checked on the live site.

## Admin manual review of hosted v8 (2026-12-14) - MANUALLY VERIFIED ON HOSTED v8
Reviewed by the admin in Chrome (desktop). All four dashboards and the internal map diagnostic were reviewed.
- All four production dashboards load and render successfully.
- Dashboard navigation works. Interactive filters work. Tooltips work.
- World maps and country-level maps render. Unicode names (Türkiye) display correctly in the reviewed charts.
- Internal `map_check` loads: loading=false, ports=1500, error=none.
- BAVI-26 is selected as the default disruption event under the unfiltered selection.
- Default KPI values visually confirmed and equal to the benchmarks:
  - Global Maritime Overview: Nov 2026 core-port calls 140,543; monthly YoY -6.2%; last 12 vs previous 12 -4.7%; index vs 2019 94; est. trade tonnes 1.92 bn; tonnes YoY -5.7%.
  - Chokepoint Monitoring (Suez Canal): Nov transits 1,349; YoY +4.7%; 7-day average 48; index vs 2023 60; est. capacity 57.1 million tonnes; unusual days 1.
  - Port Intelligence (Rotterdam): calls 29,927 (-0.9%); est. tonnes 342.6 million (-3.2%); import share 73%; rank #1 in country, #7 worldwide; index vs 2019 82.
  - Supply Chain Disruptions: 132 events; 280 distinct ports; average duration 18.3 days; 44 events without ports; latest event 14 Aug 2026; BAVI-26: 37 ports compared, 2.78 calls per port-day, -35.6% vs same dates a year earlier, -29.9% vs previous 28 days.

### Defects reported on hosted v8 (to fix in v9; NOT yet fixed or verified)
- Disruptions country-ranking chart still clipped on the hosted page: ticks visible only at 0, 5, 10, 15; China (21) appears to end near 19.5. Data is correct (benchmark Q47, connector). Same kind of clipping seen in Overview 'Port calls by vessel type' and Port Intelligence 'Last 26 weeks'.
- Overview regional YoY axis shows month names without year; heatmap cells can read -0%.
- Chokepoint Monitoring: world map small inside a wide card; vessel-type card stretched next to the tall table; anomaly legend title truncated.
- Port Intelligence: coastline coarse at country zoom; peer table mixes '342.6 m', '1.2 m', '265,827'.

## v9 candidate (working tree, NOT published) - local results, 2026-12-14
Status key: **[local]** verified locally in the static preview (Chrome-based browser pane, iframe at the stated widths); **[auto]** automated test; **[hosted-pending]** needs the admin on hosted v9; **[non-admin-pending]**; **[device-pending]** real tablet/phone.

### Root cause of the hosted chart clipping
- Vega "pad" autosize adds y-axis label width (and wide bottom legends) outside the declared padding, and the amount varied between loads. v8 sized the plot as "container minus padding", which cannot be exact; local pages looked fine because they were not rendered inside the hosted frame at the same widths. Reproduced by the new overflow audit: country chart SVG 628 px in a 489 px container.
- Fix: non-map charts use autosize "fit" (SVG = container width, axes and legends fitted inside); maps keep "pad". Left padding has a 40 px margin because Vega under-reserved the rotated axis-title width by about 13 px at 1920 px.
- "China looks like 19.5": the axis ended exactly at 21, so the last tick (20) was dropped. Ranking charts now have 6% headroom and end-of-bar value labels (labels inside the longest bars, outside the rest).
- Also found by the audit and fixed: heatmap year labels were 23 px outside the card; legends with explicit 3 columns overflowed at 375/390 px; the anomaly axis title overflowed at 375 px; the daily-transit y title was merged/truncated across layers.

### Changes [local]
- Value labels: country ranking (Overview, Disruptions), anomaly ranking, vessel-type charts (Chokepoints, Ports).
- Overview: month-year axis labels ("Dec 2023"); heatmap cells use "0%" instead of "-0%"; country chart sized by row count.
- Chokepoints: map + side column (vessel type, busiest chokepoints) in one row, full-width YoY table below (no stretched card); legend title "Statistically unusual day" fully visible; table cells use the same 0% rule.
- Ports: Natural Earth 50 m coastline (Ports page only), tighter regional frame, labels for selected + 3 largest ports, draw order (selected port on top), outside-frame count; peer table uses 342.6M / 1.2M / 265.8K with the exact value in the tooltip; last-26-weeks axis "dd Mon yy" with padding.
- Shared: KPI grid two columns below 560 px, KPI min height, legend columns by width, map legends side by side from 600 px, `window.__miAudit()` overflow checker (page overflow, chart overflow, clipped text, Infinity/NaN/undefined/null text, error cards).

### Results
- [auto] 53/53 benchmarks pass (local data); model files, dashboard .malloy queries and data unchanged (git diff empty), so numbers are identical to v8. Hosted rerun happens after publish.
- [auto] tests/format_check.cjs: 35/35 (negative zero, null/NaN/Infinity -> "n/a", compact numbers).
- [local] Overflow audit, 4 dashboards x widths 1920/1440/1366/1024/768/390/375 (final code: 1920/1440/1100/768/375): no page overflow, no chart overflow, no clipped text, no error cards, no Infinity/NaN/undefined/null. 1366 and 1024 passed on the previous build and share the same layout rules; re-run on the final build at those two widths is recommended before sign-off.
- [local] Default values after the changes equal the admin-confirmed v8 values: Overview 140,543 / -4.7% / 94 / 1.92 bn; Chokepoints 1,349 (+4.7%) / 48 / 60 / 57.1 m / 1; Ports Rotterdam 29,927 / 342.6 m / 73% / #1 / 82; Disruptions 132 / 280 / 18.3 d / 44 / 14 Aug 2026 / BAVI-26 37 ports, 2.78, -35.6%, -29.9%.
- [local] Interactions: Overview region filter (Europe: 35,476 / -4.0% / 83 / 294.2 m), tooltip on country bar, Ports peer-row selection (Amsterdam: 7,739 / 55.0 m / 58% / #2 / 81, row highlighted), country switch for United States, France, Japan, Iceland, Malta, Chile without errors.
- Bundle size (dashboard source, bytes / gzip): Overview 83,749/31,556 -> 90,254/33,696; Chokepoints 84,668/32,195 -> 92,034/34,524; Disruptions 85,138/32,300 -> 91,820/34,505; Ports 85,441/32,387 -> 583,371/182,993 (50 m coastline, +~150 KB gzip on that page only). Publish archive stays far below the 32 MB cap.
- No new cloud resources, dependencies or runtime network calls (the 50 m outline is embedded; downloaded once at build time from the public world-atlas package).
- Console: no errors on the final build (older entries in the pane belong to an intermediate build and a missing harness file).

### Known limitations
- Co-located ports (e.g. Valletta/Marsaxlokk) have overlapping labels on the country map.
- Tablet (768 px) and phone checks are emulated widths only; real-device testing is NOT done.
- Hosted rendering of v9, non-admin sign-in and map_check visibility remain untested. Full acceptance is NOT complete.
- Server performance of v9 not measured (not published); the only server-side change is a larger Ports page (+~150 KB gzip).

## v9 PUBLISHED (main@8467ecd, 55 files, 612 KB archive, 2026-12-14) - post-publish checks
**Automated / scripted (not manual):**
- Deployment: `malloyyo publish prod` -> "maritime v9". Health `{"status":"ok","postgres":"ok","version":"0.2.87"}` (0.13-0.48 s). Rollback tags rollback-live-v2/v6/v7/v8 exist locally and on origin.
- 53/53 benchmarks pass against HOSTED data.
- Connector parity with v8: country ranking China 21, India 15, Philippines 13, Afghanistan 9, Mexico 9; Nov 2026 core-port calls 140,543, YoY -6.18% (= -6.2%). BAVI-26 comparison covered by the benchmarks.
- Responsive audit (local static preview of the published commit, iframe widths) 1366/1024/390 px, all four dashboards: no page overflow, no chart overflow, no clipped text, no error cards, no Infinity/NaN/undefined/null. Together with the earlier 1920/1440/1100/768/375 run, all seven requested widths are covered (local emulation only).
- Load timing (local preview, local data, 1366 px, time to all charts drawn): Overview 1.6 s, Port Intelligence 1.8 s (cold and repeat). The 50 m coastline costs roughly 0.2 s of extra client work locally. HOSTED cold/warm page timing is NOT measured (pages need a Google sign-in and Claude in Chrome is not connected); warm hosted query latency 0.12-0.7 s via the connector.
- VM e2-micro CPU (5-min max, Cloud Monitoring, read only): 22-25% idle/normal; 48% during publish and the 53-benchmark run at about 12:00 UTC (no burst above 100% this time). Memory is not measurable without SSH (not used, to leave project SSH keys untouched).
- Console: no errors on the final build in the local preview (older pane entries belong to intermediate builds and a missing test harness file).

**Still open:** manual hosted visual verification of v9 (admin), non-admin sign-in and map_check hidden, real tablet/phone, hosted page timings. Full acceptance is NOT complete.

## Admin desktop visual review of hosted v9 (2026-12-14) - MANUAL, screenshots only
Overall much better than v8. Looked correct: KPI values, chart boundaries, number formatting, Unicode, map coastline, value labels.
Regressions found (all to be fixed in v10, not yet fixed or verified):
1. Ranking charts sorted alphabetically instead of by value: Overview top-15 countries; Chokepoints vessel type; Ports vessel type; Disruptions countries and anomalies.
2. Chokepoints "Monthly transits indexed to 2023": no visible x-axis labels.
3. Chokepoints daily chart: legend title shown but entries (Unusually low / high day) missing.
4. Chokepoints layout: map about 85% of width, side column too narrow (target about 70:30).
5. Overview (minor): vessel-type time axis only annual ticks on wide screens; map size legend wraps (40k entry); blank space under the country ranking.
Why automated checks missed these: the overflow audit measured sizes only, not axis labels, legend entries or sort order. v10 adds checks for these.
Still PENDING: non-admin access, real-device testing, live browser console verification. Full acceptance NOT complete. Tag rollback-live-v9 = 8467ecd (the deployed v9 commit) pushed.

## v10 candidate (NOT published) - local results, 2026-12-14
Labels: [local] local static preview; [auto] automated; [hosted-pending]; [non-admin-pending]; [device-pending]; [console-pending] live browser console.
### Root causes
1. Alphabetical ranking order: `sort: "-x"` on layered bar+text specs sorts by the wrong field. Fix: explicit category order (value descending, name ascending for ties) shared by all layers. [auto: unit test incl. ties] [local: all 5 ranking charts descending; Overview under 5 regions, Disruptions under 9 years, Chokepoints under 6 selections, Ports under 4 countries]
2. Missing x-axis labels and legend entries on hosted: Vega autosize "fit" (v9) under-reserved bottom/left space, so axes and legends were drawn outside the SVG (reproduced locally by the new audit: labels 17 px below the SVG). Fix: autosize "none" with padding computed from label text, axis titles and legend rows; explicit temporal-axis settings; explicit legend (title above, two entries, diamond markers). I could not see the hosted failure myself, so hosted confirmation of this fix is essential. [hosted-pending]
3. Layout proportions 7fr:3fr with a 320 px minimum side column (measured 71:29 at 1366). Overview: up to 12 time ticks on wide cards (quarterly at 1920, six-month at 1366/1100 expected); map size legend on one row from 480 px (0-40k on one row verified at 1920, 1366, 1100).
4. Extra defect found by the new text check: "NaN calls per port-day" in the Disruptions comparison when the selected event had no comparison value (e.g. year 2019). Now "No full prior-year window"/"No 28-day pre-period". No metric definition changed.
### Tests [auto]/[local]
- 53/53 benchmarks (local data); 39/39 formatter and ranking checks; git diff on model.malloy, index.malloy and dashboard .malloy files is empty (no model, query or data change).
- New rendered-content audit (tests/ui_audit_harness.html, tests/UI_AUDIT.md): 4 dashboards x 7 widths (1920/1440/1366/1024/768/390/375) all clean on the final build: no overflow, no clipped text, no text below the SVG, ranking order, x labels, legend entries, no bad text, no error cards.
- Defaults unchanged: Disruptions 132/280/18.3 d/44/14 Aug 2026/37/2.78/-35.6%/-29.9% with BAVI-26; Ports Rotterdam 29,927/342.6 m/73%/#1/82.
- Local console: no errors. Bundle size gzip: Overview 34.9 KB, Chokepoints 35.8 KB, Disruptions 35.7 KB, Ports 184.2 KB (v9: 33.7/34.5/34.5/183.0).
### Still pending
Hosted v10 verification (all visual fixes), non-admin access, real devices, live browser console. Empty ranking charts (e.g. anomalies for 2018) show no bars and no message (limitation). Full acceptance NOT complete.

## v10 PUBLISHED (main@dbe4dfe, 57 files, 623 KB archive, 2026-12-14 ~20:45 UTC) - post-publish checks
**Automated / scripted (not manual):**
- Deployment: `malloyyo publish prod` output "maritime v10", repo ref main@dbe4dfe = the approved commit. Health `{"status":"ok","postgres":"ok","version":"0.2.87"}` (0.47 s).
- 53/53 benchmarks pass against HOSTED data.
- Connector parity with v9: China 21, India 15, Philippines 13, Afghanistan 9, Mexico 9; Nov 2026 core-port calls 140,543, YoY -6.18%.
- Hosted query latency (connector, warm): 0.3 s (country ranking), 1.0 s (core-port aggregate).
- VM e2-micro CPU (5-min max, read-only Cloud Monitoring): 20-27% normal; 46% during publish and the benchmark run; no burst above 100%. Memory not measured (no SSH).
- Rollback tags rollback-live-v2/v6/v7/v8/v9 exist locally and on origin (v9 = 8467ecd).
**Documented limitations accepted for this release:** empty ranking charts (e.g. anomalies for year 2018) show no bars and no message; labels of co-located ports overlap on the country map.
**Still PENDING (not verified):** hosted visual verification of v10 by the admin (checklist below), non-admin access, real-device testing, live browser console check. Full acceptance is NOT complete.

## Admin hosted v10 desktop review (recorded 2026-12-14) [admin manual, hosted]
Confirmed OK on hosted v10: Overview default KPIs, descending country ranking (China 6.41B first), quarterly vessel-type labels, heatmap year labels/legends, one-row size legend; Chokepoints KPIs, monthly x labels 2019-2026, both anomaly legend entries, sorted vessel types, ~70:30 layout, readable heatmap; Disruptions KPIs, China 21/India 15/Philippines 13, sorted anomalies, BAVI-26 defaults; Ports Rotterdam defaults, sorted vessel types, peer-table formats, Vietnam/Cai Mep values (4,761 calls, +22.2%, 46.7M, +12.0%, 58%, #1/#105, index 175; vessel mix sums to 4,761), map diagnostic loading=false ports=1500 error=none.
Open items raised: A) Chokepoint daily x-axis repeated month-year labels; B) Ports transient mix of old/new data after a country switch (settled state correct); C) Cai Mep/Saigon label overlap.

## v11 candidate (NOT published) - local results, 2026-12-14
Live = v10 (main@dbe4dfe, tag rollback-live-v10 on origin). Labels: [local] [auto] [hosted-pending] [non-admin-pending] [device-pending] [console-pending].
### Root causes and minimal changes
A. The daily axis used the shared temporal format "%b %Y" with ticks denser than months, so labels repeated. Fix: daily chart axis format "%d %b" (day and month; ticks are unique dates, density still adapts to width). Data, anomaly markers, 7-day average, monthly chart untouched. [local: unique labels at 1920/1366/1024/768/390, e.g. 01 Sep|01 Oct|01 Nov|01 Dec at 1366; auto check "REPEATED x labels" added to the audit]
B. REPRODUCED [local]: the query hook kept returning the previous query's rows until the new response arrived. On a Netherlands->Vietnam switch the old values were shown with the new selection (table/map new, KPIs and charts old). Fix (useQ in _shared.jsx): rows are returned only when they belong to the current query text; until then the value is null, so cards show their existing skeleton/"n/a". Query text, models and data unchanged; no overlay added. Sampling every 60 ms after a switch (Vietnam, then Netherlands) found 0 samples showing the previous port's values with the new table; cards fill in progressively (a KPI may read "n/a" for a fraction of a second before its own query returns). Rapid successive switches are resolved by the same rule (a response is only used if it matches the current query). [auto: tests/ui_audit_harness.html switchConsistency] The hook is shared, so all four dashboards get the guard; filters were re-tested.
C. Map labels: the selected port is always labelled; the other top-3 ports are labelled only when not within a small distance (about 12% of map width / 10% of height) of an already placed label. Vietnam now shows Cai Mep and Dung Quat; Saigon's label is suppressed (still in tooltip). Co-located labels in other countries are handled by the same rule. No map redesign.
D. Found by the stricter audit: on a direct load at 390/375 px the Overview/Ports map size legend wrapped to two rows and "40k" fell below the chart. Fix: map bottom padding 54 px below 480 px. Earlier audits resized a wide page; the harness now loads each width fresh. This may also have affected hosted v10 on phones [device-pending].
### Tests [auto]/[local]
- 53/53 benchmarks, 39/39 unit checks; git diff of model/index/dashboard .malloy files empty.
- Audit 4 dashboards x 7 widths (fresh load per width) all clean, including ranking order, unique x labels, legend entries, text below SVG, bad text, error cards.
- Ranking order retested under filters earlier (Overview 5 regions, Disruptions 9 years, Chokepoints 6, Ports 4 countries); default KPIs unchanged (checked in the audit run and Ports defaults 29,927/342.6 m/73%/#1/82).
### Still PENDING (not verified)
Hosted v11 visual check; hosted Disruptions 2019 filter and reset to All years; non-admin access (navigation and direct map_check); real phone/tablet; live browser console and failed network requests; hosted page-rendering performance. Full acceptance NOT complete.

## v11 final candidate - missing-country wording fix [local]
Found by the final shared-hook regression pass on 6ea39f1: Disruptions events with no country in the source showed "Other in null" (event note, map tooltip, row tooltip); present since earlier versions. Presentation-only fix (evWhere in disruptions.src.jsx): known country "Earthquake in Japan"; missing/blank/"null" country "Other event (country not listed)"; multi-country values unchanged (e.g. "Tropical cyclone in Madagascar, Mozambique"). No data, query or model change.
Local results: unit checks 45/45 (6 new for the wording); 53/53 benchmarks; audit 4 dashboards x 7 widths clean (fresh load); sweep of all 8 event types: row tooltips known=240, multi-country=16, not-listed=8, no null/undefined/NaN/Infinity in page text or tooltips; event note for a not-listed event reads "Other event (country not listed), 1 Mar 2026 to n/a"; 2019 fallback text and reset to defaults verified; 0 errors. Final regression on shared hook (6ea39f1): all filters of Overview (6), Chokepoints (28), Disruptions (8 types, 10 years), Ports countries/ports, rapid sequences end in the same full-page state as slow selection (no stale values), row highlight and a real-mouse chart tooltip work.
Not verified locally: a real-mouse map tooltip on a missing-country event (covered by unit test of the shared tooltip function and the row-title check).

## v11 PUBLISHED (main@c255290, 57 files, 629 KB, 2026-12-14 ~21:35 UTC) - post-publish checks
**Automated/scripted (not manual):** "maritime v11" at main@c255290 = pushed origin/main; health {"status":"ok","postgres":"ok","version":"0.2.87"} (0.9 s); 53/53 benchmarks on HOSTED data; connector parity with v10 (China 21, India 15, Philippines 13, Afghanistan 9, Mexico 9; Nov 2026 calls 140,543, YoY -6.18%; warm queries 0.6 s and 1.1 s); VM CPU 21-25%, 55% peak during publish/benchmarks (5-min max); rollback tags v2/v6/v7/v8/v9/v10 on origin (rollback-live-v10 = dbe4dfe). Memory not measured.
**Still PENDING:** hosted visual check of v11 (checklist below); hosted Disruptions 2019 filter + reset; non-admin access incl. direct map_check; real phone/tablet; live browser console and failed network requests; hosted page-rendering performance. Full acceptance NOT complete. Accepted limitation: empty ranking charts show no bars/message.

## v12 CANDIDATE (NOT published) - Disruptions port-comparison table only [local]
Live = v11 (main@c255290). Trigger: admin saw the BAVI-26 port table with headers but no rows on hosted v11 while the KPI cards were correct. Investigation (no code change): hosted query for BAVI-26 returns the expected 37 rows (0.14 s, connector); local v11 and v10 both render 37 rows; the hosted symptom was NOT reproduced locally.
Findings: (1) KPI cards (qWinAll) and table (qWin) are separate queries and the table had no loading or error state, so a slower table query, or a failed one, showed headers only [mechanism for the hosted case unverified; hosted network check pending]; (2) pre-existing in v10 and v11: events with no listed ports showed "Ports compared 0" and an empty table instead of the intended "PortWatch lists no ports" note (verified locally in v10 and v11).
Change (disruptions.src.jsx only): table shows a skeleton while loading, a "Could not load the port-level comparison: ..." line on failure, and a message if the query returns no rows although ports were expected; an event with 0 listed ports shows the existing no-ports note; an event with listed ports but 0 comparable ports shows "PortWatch lists N port(s) for this event, but none has comparable port-call data in this dataset". Query text, model, data, other dashboards and the v11 query guard unchanged.
Local results: sweep of all 132 confirmed events: 44 no-ports note (= the 44 events-without-ports KPI), 85 comparable with table rows = min(40, Ports compared), 3 listed-but-not-comparable, 0 mismatches or stuck states. BAVI-26: 37 rows (Ningbo first), KPIs 37/2.78/-35.6%/-29.9% unchanged. Simulated (TEMP-only hook): delayed response shows a skeleton (no stale rows) then the correct rows; failed response shows the error line and no table; empty response shows the message; recovery works; out-of-order responses (slow earlier request, fast later request) never overwrite the latest selection, with and without ports; rapid mixed switching ends in the correct state; 0 errors. 53/53 benchmarks; 45/45 unit checks; audit 4 dashboards x 7 widths clean; git diff of model/index/dashboard .malloy files empty.
Limitations: the original hosted BAVI-26 symptom is not resolved or verified: only the failure modes are now visible instead of silent. Hosted verification, non-admin access, real devices, live console/network and hosted performance remain pending.

## v12 PUBLISHED (main@cc4e521, 58 files, 633 KB, 2026-12-14 ~23:10 UTC) - post-publish checks
**Before publish:** rollback-live-v11 created and pushed (c255290); working tree clean; local HEAD = origin/main = cc4e521.
**Automated/scripted (not manual):** "maritime v12" at main@cc4e521; health {"status":"ok","postgres":"ok","version":"0.2.87"} (0.4 s); 53/53 benchmarks on HOSTED data; connector parity with v11 (China 21, India 15, Philippines 13, Afghanistan 9, Mexico 9; Nov 2026 core-port calls 140,543, YoY -6.18%; queries 0.6 s and 2.0 s); hosted BAVI-26 port-table query returns 37 rows (1.0 s); VM CPU 22-26%, 61% peak during publish and benchmark run (5-min max); no deployment errors; rollback tags v2/v6/v7/v8/v9/v10/v11 on origin. Memory not measured.
**Not possible from here:** hosted table RENDERING (dashboard URLs redirect unauthenticated requests to Google sign-in; no signed-in browser available), so the hosted BAVI-26 table display is NOT verified.
**Still PENDING:** hosted v12 visual check incl. BAVI-26 table (37 rows, Ningbo first) and the Network request for disruption_windows; hosted Disruptions 2019 filter + reset; non-admin access incl. direct map_check; real phone/tablet; live browser console and failed network requests; hosted page-rendering performance. Full acceptance NOT complete.

## v13 (console-warning and form-field hygiene) - admin hosted review of v12 + local fix, 2026-12-14
Admin hosted v12 review [admin manual]: all four dashboards load and work; Google OAuth and non-admin access work; filters and interactions work; map_check returns 404 (correct); tablet intentionally skipped; no JavaScript runtime errors. Reported: six Vega warnings on Chokepoint Monitoring: Conflicting axis property "format" ("%d %b" and "%b %Y").
Root cause (reproduced locally on the unfixed v12 build: exactly 6 warnings): the daily chart is layered; v11 set the "%d %b" format on one layer, while the shared temporal-axis default ("%b %Y") was added to the other layers. Fix at source (_shared.jsx): the default format now reuses any explicit x-axis format found in the spec, so all layers agree. Chart design, data, ticks and interactions unchanged. Result [local]: 0 new warnings on all four dashboards.
Chrome form-field issue (investigated): the only form fields on the pages are the dashboard dropdowns, all written by our code (Select in _shared.jsx, and the Port select in ports.src.jsx); the Malloyyo shell adds none to these pages. They had an aria-label and a wrapping label but no id or name attribute (Chrome: "form field should have an id or name"). Added id/name derived from the label (mi-region, mi-chokepoint, mi-country, mi-port, mi-event-type, mi-year). Not verified in Chrome's Issues panel [admin pending].
Local checks: 53/53 benchmarks (numbers unchanged), 45/45 unit checks, validate_data.py passes, no repo linter exists (none configured), audit 4 dashboards x 7 widths clean with a new assertion that every form field has id and name; model/index/dashboard .malloy diff empty.

## v13 PUBLISHED (main@3669520, 58 files, 636 KB, 2026-12-15 ~00:00 UTC) - post-publish checks
**Automated/scripted:** "maritime v13" at main@3669520 = origin/main; health ok (0.5 s); 53/53 benchmarks on HOSTED data (numbers unchanged); connector parity (China 21, India 15, Philippines 13; Nov 2026 calls 140,543, YoY -6.18%); rollback tags v2/v6/v7/v8/v9/v10/v11/v12 on origin (rollback-live-v12 -> b42de61, same deployed content as cc4e521 plus docs).
**VM CPU (5-min max, read-only):** 83%, 92% (23:50, 23:55), 127% (00:00, e2-micro burst above its baseline), then 26%, 43%, 43% (publish and benchmark window). Higher than earlier peaks (46-61%); cause not determined (overlaps admin manual hosted testing, the publish and the benchmark run); returned to normal afterwards. Memory not measured. Worth watching, not treated as a regression.
**Pending (admin):** confirm in hosted Chrome that the six Vega warnings are gone on Chokepoint Monitoring and the form-field issues are gone in the Issues panel; non-admin and tablet remain as reported (non-admin OK per admin; tablet skipped, real phone not reported).

## v13 FINAL RELEASE CANDIDATE - manual acceptance results (recorded 2026-12-15)
Release: v13, main@3669520 (live). Later commits are documentation only. No application code, model, query or data changes after 3669520.
Legend: [manual] performed by the admin in a browser or the Claude MCP connector; [auto] scripted benchmark or audit run by Claude Code; [read-only check] Claude Code verification without changes.

### Manual hosted browser testing [manual, admin]
- All four dashboards load and function correctly; filters and interactions work.
- Google OAuth sign-in and non-admin access work; the diagnostic map_check URL correctly returns 404.
- No JavaScript runtime errors observed.
- The earlier six Vega "Conflicting axis property format" warnings on Chokepoint Monitoring are no longer present in hosted Chrome.
- Tablet testing was intentionally skipped.

### Manual MCP functional acceptance (v13) [manual, admin, via the Claude connector] - all 7 scenarios PASSED
1. Global metrics and year-on-year calculations.
2. Multi-country disruption aggregation.
3. Chokepoint monitoring and recovery assessment.
4. Port-level comparison (Cai Mep, Rotterdam, Vietnam, Netherlands), independently verified against raw Parquet data with SQL.
5. Event-level disruption analysis.
6. Missing-data and invalid-comparison-window handling.
7. Resistance to unsupported causal claims and fabricated financial estimates.

### Independent verification of the port-level figures [read-only check, 2026-12-15]
Hosted model and raw SQL on the Parquet files agree: Cai Mep 4,761 calls, 46.7M estimated tonnes, 39.5% container call share (1,882), #1 in Vietnam by tonnes and #3 by calls; Rotterdam 29,927 calls, 342.6M tonnes, 21.2% container share (6,341), #1 in the Netherlands by tonnes and calls; Vietnam 18 ports (16 core); Netherlands 9 ports (all core). Dashboard KPI meaning: 58% / 73% = estimated import share of tonnes (last 12 months), 175 / 82 = November 2026 monthly calls over the 2019 monthly average x 100 (not container share, not rank); "#1" = rank by estimated tonnes within the country (Cai Mep #105 and Rotterdam #7 worldwide by raw SQL). No inconsistency between dashboard, semantic model and MCP. Immaterial observation: port-level total tonnes differ from the sum of vessel-type rows by under 0.001% (786 and 1,216 tonnes), cause not investigated (likely rounding).

### Automated results for v13 [auto]
53/53 benchmarks on hosted data; connector parity with earlier releases; health ok; 45/45 unit checks; 4 dashboards x 7 widths rendered-content audit clean (local); rollback tags v2/v6/v7/v8/v9/v10/v11/v12 on origin. These are separate from the manual results above.

### STATUS
- Dashboard development: COMPLETE (feature freeze; v13 3669520 is the final release candidate).
- MCP functional acceptance testing: COMPLETE (7/7 manual scenarios passed).
- Full project acceptance: NOT yet complete. Remaining phase: real-user acceptance testing and final submission preparation (user testing report, demo video, written reports, documentation), plus the pre-submission security review before the repository is made public.

### Known limitations and items not verified (retained)
- Empty ranking charts (for example anomalies for a year with none) show no bars and no message.
- Where several ports sit very close together on a country map, secondary labels are hidden (tooltips still work); other co-located labels may overlap on the global map.
- PortWatch figures are modelled estimates; changes are described, not explained; disruption events are separate from statistical anomalies; the original v11 hosted BAVI-26 empty-table symptom was never reproduced (v12 added loading, error and empty states; the cause remains a hypothesis).
- Tablet testing skipped; real-phone testing not reported; the Chrome "form field needs id or name" Issues-panel check on hosted pages is not reported as confirmed (id/name were added in v13); hosted page-rendering performance not measured; VM memory not measured; VM CPU peaked at 127% (e2-micro burst, 5-minute maximum) around the v13 publish, cause undetermined.
- Local audits run in a local static preview, not on the hosted site or a real device.

## Real-user testing: auth incident and TEMPORARY open admission policy (2026-12-15)

### Incident: external user saw /api/auth/error?error=Configuration (16:52:53 PT, 14 Dec = 00:52:53 UTC 15 Dec)
- Read-only SSH diagnostics (existing key already in project metadata; project metadata fingerprint unchanged; nothing restarted or edited).
- App log: two `POST /api/auth/signin/google` 3 s apart from the same client, then the callback failed in the token exchange: `invalid_grant "Invalid code verifier"` (PKCE). Auth.js shows any non-client error as "Configuration". It is the only `[auth][error]` in ~17 h of log.
- Not a configuration, database, policy or OAuth-publishing fault: Google issued a code; no user row was created; the new-user path had worked earlier (test account 23:40 UTC 14 Dec). Probable trigger: sign-in started twice (double click or two tabs); this is inference, the log cannot show which cookie held which verifier.
- Action: user asked to retry once in a fresh private window with a single click. Outcome: PENDING (not yet reported).

### Configuration change [approved by admin 2026-12-15]
- Access policy `invite` -> `open`, TEMPORARY, for real-user testing and academic evaluation. To be reviewed after evaluation.
- How: one row upserted in `instance_settings` (instance_code `maritime`, access_policy `open`), equivalent to the app's own `setAccessPolicy` (the admin API needs an admin browser session, which was not available to the assistant). No restart, no code change, no publish; v13 (3669520) remains the final release candidate; health ok afterwards.
- Unchanged: Google is the only sign-in provider; `default_roles` unset so new users get only MALLOYYO_USER (the server never grants MALLOYYO_ADMIN as a default); dataset `maritime` grants MALLOYYO_USER only; no env or OAuth changes.
- Baseline before the change (2026-12-15 01:06 UTC): memory 953 MB total, 288 MB available; swap 1,004 of 2,047 MB used; load 0.09; containers: app 270 MB / caddy 22 MB / postgres 16 MB; CPU 5-min max 22-65% over the previous 30 min; users 2 (1 owner/admin, 1 active member); 0 open invitations; `instance_settings` had 0 rows.
- Checks done [auto/read-only]: after the change the table shows maritime/open/default_roles empty (code falls back to MALLOYYO_USER and filters out MALLOYYO_ADMIN); user counts unchanged; unauthenticated requests to /admin/users and /dashboards/map_check redirect to sign-in; unauthenticated POST to the access-policy API returns 403.
- NOT yet verified (needs a real new Google account, [manual]): a newly registered user becomes `active` with MALLOYYO_USER only and no approval; dashboards and MCP work for them; admin pages and map_check are refused for them. By the source, the open branch sets status active and default roles; this is code reading, not an observed result.

### Risks accepted while open
Any Google account can register; no per-user rate limit or quota was found in Caddy or the app; the e2-micro has little headroom (about 290 MB available, 1 GB swap in use). Watch user count, CPU, memory and swap during the evaluation window.

### Rollback (to run when evaluation ends, or at once if abuse or slowdown appears)
1. Set the policy back to `invite`: Admin -> Users access policy control, or `POST /api/admin/access-policy {"policy":"invite"}` with an admin session, or `update instance_settings set access_policy='invite' where instance_code='maritime'`. Takes effect for the next new sign-in; no restart.
2. Users admitted while open stay active. Review Admin -> Users; disable any not wanted (effective on their next request).
3. Verify: health ok; a new account lands `pending`; user counts by status.

### Open-policy verification with a new external Google account (read-only check, 2026-12-15 01:24 UTC)
Reported by the admin [manual]: a new Google account signed in and reached the platform with no manual approval. Verified from the server [read-only]:
- **Admission:** a third user row (user id masked) was created at 01:21:53 UTC: status `active`, role `member`, is_admin false, roles `MALLOYYO_USER` only. Policy row: `open`, default_roles empty. No invitation was used (0 invitations). 3 Google accounts, 3 users (1 owner/admin, 2 members).
- **Sign-in log:** sign-in started once (POST /api/auth/signin/google 01:21:00), callback 01:21:51 succeeded; 0 `[auth][error]` lines since 01:10, no warnings or errors in the log window. The earlier double-start failure did not recur.
- **Activity of the new user:** 74 info-level requests: home, `maritime` dataset page, the Ports, Disruptions, Chokepoints and Overview dashboards, the questions page, plus single requests to /admin and the map_check dashboard. No MCP calls by this user in the window, so **MCP access for a new non-admin user is not yet verified** (the earlier non-admin MCP scenarios used the first member account).
- **No state change by the new user:** datasets 1, repos 1, roles 2, api_tokens 0, saved_queries 0, draft_dashboards 0, invitations 0 unchanged; the user owns 0 datasets, 0 API tokens, 0 OAuth tokens; dataset `maritime` roles still `{MALLOYYO_USER}`.
- **Admin and map_check refusal:** the new user requested /admin and map_check once each; the application log does not record HTTP status codes, so refusal is **not proven from the log**. Evidence that exists: no admin-type change occurred (above); unauthenticated requests to map_check and the dashboard frame URLs are redirected (307) or refused (401); the admin earlier confirmed map_check returns 404 for a non-admin. A direct visual or status check by the new account remains the way to close this. Note: the log also shows a `map_check/frame` request with no user id at 01:22:32; unauthenticated requests to that URL return 401 now, so it is most likely a signed-in request without the id field, not an anonymous success (not proven).
- **Resources at 01:24 UTC (versus baseline 01:06):** memory available 282 MB (288); swap used 1,025 MB (1,004); load average 1.39 (0.09) after the page loads; app container 278 MB (270), Postgres 38 MB (16), CPU at the moment of sampling 0.2-0.7% per container; Cloud Monitoring 5-min max CPU over the last hour: 40, 98, 65, 49, 58, 27, 65, 47, 41, 21, 23, 46% (98% occurred around 00:35 UTC, before the policy change, during VM housekeeping). Health ok.
- **Conclusion:** the open policy works as intended for admission (active, non-admin, MALLOYYO_USER only, no approval) and dashboards load. Still open: new-user MCP check, direct confirmation that admin pages and map_check are refused for a new account, and resource behaviour with more than one concurrent tester. The policy remains TEMPORARY. Observed traffic came from the same IP as the admin's own session, so this tested a second account, not a second network location.

## Repository readiness work (2026-12-15, documentation only)
Pre-submission review found no credentials, keys, tokens, user data or data files in the tracked files or any of the 48 commits [auto, pattern-based; no dedicated scanner]. Readiness changes made in this commit: README rewritten (MCP connector primary, dashboards supplementary, actual architecture, testing separated into automated / manual acceptance / ongoing real-user evaluation, limitations, reproducibility); MIT LICENSE for original code and DATA_LICENSE.md for IMF PortWatch attribution and third-party terms; ASSIGNMENT_REQUIREMENTS.md untracked (kept locally, git-ignored); billing id, test-user id and a personal name redacted from the current tree; .env.example updated to the real deployment; superseded planning documents marked historical; requirements.txt (duckdb 2.0.0) and package.json (Malloyyo CLI 0.2.87) added with the versions already in use (no upgrades). A history-cleanup proposal is in docs/HISTORY_CLEANUP_PROPOSAL.md (NOT applied). No application code, production setting, credential, deployment or repository visibility was changed; v13 (3669520) remains the final release candidate; the repository stays private; the open admission policy remains temporary. Author email for future commits is not yet configured (awaiting confirmation).

### History rewrite (applied to the private repository)
Option B approved and applied (private repository only; still private). Assignment file removed from all commits; billing id, test-user id, a personal name and machine-specific paths redacted; noreply author email. Original deployed v13 `3669520` = rewritten `7288faf` (40 application files identical; the deployed server archive matched the original v13 tree file by file). Rollback tags re-created on the equivalent commits. The old-to-new SHA map and the pre-rewrite backup bundle are kept outside the repository. Details: docs/HISTORY_CLEANUP_PROPOSAL.md.

### Final repository release (2026-12-15)
- **Public repository:** https://github.com/BroccoliNinja120/maritime-intelligence (public, created 2026-12-15 as a new, empty, non-fork repository; `main` plus the 8 `rollback-live-v*` tags; 53 commits at release, noreply author identity). The pre-rewrite repository was renamed `maritime-intelligence-archive` and remains private (unauthenticated requests return 404). The archive and the local backup are not to be deleted or published.
- **Checks before release [auto, read-only]:** `detect-secrets` (27 detectors) over all 285 unique blobs and every commit message: no secrets (one false positive: the name of the Secret Manager secret in `scripts/vm/set_oauth.ps1`; a planted canary was detected); 53/53 benchmarks on the final checkout; none of the 50 pre-rewrite commit SHAs can be fetched from the new repository, authenticated or not; no assignment text, billing id, test-user id, personal name, machine path or personal email in any commit; no backups, data files, SHA maps or credentials tracked; README, MIT licence (Chan Hao Nham, 2026), DATA_LICENSE.md and manifests present.
- **Live platform after release:** health ok; MCP endpoint answers 401 with the OAuth challenge and discovery metadata; v13 not redeployed; open admission policy unchanged and still temporary.
- **Not verified:** the README's Claude menu wording was checked against Anthropic's help pages but not clicked through; GitHub secret scanning / push protection status requires the repository admin page.
- **Release status:** repository public; live application v13 unchanged; real-user evaluation still ongoing.

### GitHub security settings and phase status (2026-12-15) [manual, repository admin]
- **Verified manually by the admin in the GitHub repository settings:** Secret Protection (secret scanning) is enabled; push protection is enabled; no additional AI-based scanning features are required. These settings were not independently checked by the assistant (they need repository admin access).
- **Status: repository security and public release phase COMPLETE.** Public repository: https://github.com/BroccoliNinja120/maritime-intelligence (sanitised history, 8 rollback tags, MIT licence, IMF data terms in DATA_LICENSE.md). Archive repository private and retained, with the private backup.
- **Retained limitations (unchanged):** no per-user rate limiting; small e2-micro VM (about 1 GB RAM, swap in use, CPU bursts above 100%); temporary open admission policy, to be reviewed after academic evaluation; Google OAuth in Testing mode, so not every external account is guaranteed to sign in; estimated PortWatch figures; GitHub may hold old objects only in the private archive repository.
- **Unchanged and frozen:** v13 (original `3669520`, now `7288faf`), application code, production configuration, infrastructure and deployment.
- **Remaining work:** real-user evaluation (ongoing), MCP demonstration video, final submission materials, and the post-evaluation review of the open admission policy.
