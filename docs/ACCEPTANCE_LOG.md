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
