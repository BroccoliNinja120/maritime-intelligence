> **HISTORICAL DOCUMENT.** Dashboard design plan written before implementation; the built dashboards may differ. It is kept as a record of how the project developed and is not a description of the current system. See README.md for the current architecture and status.

# Dashboard plan (for approval) - 2026-12-14

Status: PROPOSAL. Nothing built, nothing published, no new cloud resources, $0 extra cost.

## 1. Findings that shape the plan
- **Malloyyo serves dashboards itself**: `datasets/maritime/dashboards/<name>.malloy` (query + filters via `given:` controls, `# colspan` grid, `# line_chart`/`# bar_chart`/`# big_value`/`# drill`), optional `<name>.jsx` for custom layout/theme (`@malloyyo/dashboard`: Controls, Panel, VegaChart, useQuery, useUrlState). The same model feeds the MCP connector, so dashboard tiles and Claude answers agree.
- **Maps (spiked locally, throwaway, deleted)**: built-in `# shape_map` is a **US-states** map only (country "Georgia" matched the US state: a trap, so do not use it for countries). `# point_map` did not render in my test. A custom `<VegaChart>` world dot-map (equal-earth projection, port lat/lon circles) mounted but I did not get data to render in the time-box; unresolved. See risk R1.
- **Data facts**: 2,071 ports in 180 countries, 5 regions, 1,902 core ports; monthly table 198,816 rows (5.8 MB), weekly 857,394 rows (19 MB), chokepoint daily 81k rows, 28 chokepoints. Disruptions: 132 events 2018-2026, 131 of 132 are alert level RED (so alert level is useless as a filter/KPI), 88 have affected ports (472 event-port pairs), newest event 2026-08-14 while port data runs to 2026-12-04 (show both dates).
- **e2-micro**: warm queries 2-4 s, cold ~44 s. Design for few, cheap queries per page.

## 2. Architecture and hosting
- **Primary**: dashboards published to the existing Malloyyo server (same dataset `maritime`, `malloyyo publish prod`): filters via givens, shareable URLs, `# drill` links between dashboards, Claude connector alongside. Additional cost $0.
- **Permanent mirror (optional, $0)**: `malloyyo dashboard bundle` -> static site on GitHub Pages (DuckDB-WASM in the browser reads Parquet), so the portfolio survives deleting the VM. Needs a PUBLIC repo (private-repo Pages is paid) => only after the security review. Bundle uses a DuckDB CDN by default.
- **Navigation**: shared header (4 tabs) in each dashboard's component; `# drill` on dimensions: port -> Port Intelligence, chokepoint -> Chokepoint Monitoring, event -> Disruptions, country/region -> Overview.
- **Shared givens** (declared once in `givens.malloy`): `REGION`, `COUNTRY`, `PORT`, `VESSEL_TYPE`, `PERIOD`, `CORE_ONLY` (default on).
- **Visual design**: deep-navy/teal maritime palette, one accent for "above baseline", one for "below", colour-blind-safe pair; large KPI tiles; consistent card grid (6 columns, responsive collapse). Fully custom theming needs `.jsx` components (risk R1); tag-only dashboards use the default dark theme.
- **Every dashboard shows**: (a) *Data through* date (port data end, last refresh time, disruptions end) from a tiny `data_meta` table; (b) a collapsible *Definitions* panel generated from the model's `#"` descriptions; (c) the standing caveats: tonnes are **estimated**, calls are not congestion, changes are described not explained, core-port set for growth.
- **Claude integration**: each dashboard footer has "Explore in Claude": the connector URL, 3 ready-to-paste prompts tied to that page, and the model's source name; tiles are named views so Claude can run the same query and return a share link.

## 3. Dashboards
### 3.1 Global Maritime Overview
Users: supply-chain/logistics analysts, students, recruiters seeing the headline picture. Objective: "Is global port activity up or down, where, and in which vessel types?"
KPIs (core ports, latest complete month = Nov 2026): port calls (140,543); YoY % (-6.2%); estimated import+export tonnes; trailing-12-month calls vs prior 12 months; ports reporting.
Visuals: monthly calls + YoY line (`monthly_trend_core`), region lines (`region_trend`), vessel-type stacked trend (`vessel_trend`), annual bars (`annual_core`), top 15 countries bar, month x year seasonal heatmap (custom Vega) as a benchmark, anomaly marker where YoY is outside the historical YoY range.
Filters: REGION, VESSEL_TYPE, PERIOD, CORE_ONLY toggle.
Insights (descriptive only): which regions/vessel types account for the YoY change; seasonality; share of container vs tanker vs bulk calls.
Sources: `port_activity`, `port_activity_vessel`; **new** `country_monthly` summary view.

### 3.2 Port Intelligence
Users: port/terminal analysts, shippers comparing ports. Objective: "How is this port doing versus its own history and its peers?"
KPIs: calls and estimated import/export tonnes (last 12 complete months); YoY; rank among country ports and globally; dominant vessel type share.
Visuals: selected port monthly trend vs its own 2019 baseline index (2019 average = 100), vessel-mix stacked bars, estimated import vs export bars, peer table (same country top 10 with YoY, drill-able), last-26-weeks sparkline (weekly table, filtered).
Filters: PORT (typeahead), COUNTRY, REGION, VESSEL_TYPE, PERIOD.
Insights: peer rank movement, vessel-mix shift, import/export balance (estimates). Ports added after 2019 flagged ("coverage began <date>") so growth is not misread.
Sources: `port_activity`, `port_activity_vessel`, `port_activity_weekly`, `ports`; **new** measures: baseline index vs 2019, rank (window).

### 3.3 Chokepoint Monitoring
Users: risk managers, route planners. Objective: "How are transits through the 28 chokepoints trending, and what changed versus a stable baseline?"
KPIs (selected chokepoint, default Suez Canal): transits last complete month; YoY; 7-day average daily transits (latest); estimated transit capacity (tonnes); transits vs 2023 average (index, 2023 = 100).
Visuals: daily transits last 120 days with 7-day average and anomaly flags (days beyond mean +/- 2 SD of the prior 28 days), monthly YoY heat table for all 28 chokepoints, vessel-type split, index chart 2019-2026, chokepoint location dot-map (28 points) if maps resolve (R1) else ranked bars.
Filters: CHOKEPOINT, VESSEL_TYPE, PERIOD.
Insights: e.g. Suez fell from ~71 (Dec 2023) to ~36 (Dec 2024) daily transits in the data; we show the change and let the user read context, no cause stated.
Sources: `chokepoint_activity`, `chokepoint_daily_activity`; **new** measures: moving average, trailing-baseline flag, index vs 2023.

### 3.4 Supply Chain Disruptions
Users: risk/resilience analysts. Objective: "What disruption events has PortWatch recorded, which ports do they touch, and what did activity at those ports look like around them?"
KPIs: events (selected period); events by type (tropical cyclone 72 of 132); distinct ports touched; median event duration; latest event date (ends 2026-08-14, shown with port-data date). Not used: alert level (131/132 RED).
Visuals: events per year by type (stacked), event table (name, country, dates, duration, ports), event-centre dot-map (lat/long), selected-event panel: affected ports and **calls during the event window vs the same dates one year earlier and vs the 28 days before** (descriptive comparison, labelled "association, not impact"), top affected countries.
Filters: EVENT_TYPE, COUNTRY, PERIOD, EVENT (drill target).
Insights: which event types touch most ports; ports repeatedly touched; whether recorded activity in the window was above/below comparison windows. Caveats printed on the page: events and ports are intersected geographically; 44 events list no ports; weather, holidays, seasonality and data gaps are not separated; no causal claim.
Sources: `disruptions`, `disruption_ports`; **new** pre-computed `disruption_windows` Parquet (event x port: calls in window, same dates prior year, prior 28 days) built in the pipeline from raw daily data, since daily port data is not hosted.

## 4. Required additions (all free, local)
1. Pipeline: `data_meta.parquet`, `country_monthly.parquet`, `disruption_windows.parquet` (a few hundred KB total); validate, benchmark, upload to the same public bucket (same approval gate as before: only these 3 small files).
2. Model: new measures (baseline index, rank, moving average, trailing-baseline flag), expose event lat/long, `givens.malloy`; extend `tests/benchmark.py` (target 30+ checks, each against independent DuckDB SQL).
3. Dashboards `dashboards/{overview,port_intelligence,chokepoints,disruptions}.malloy` (+ `.jsx` if R1 resolves).

## 5. Performance strategy (e2-micro)
Dashboards read monthly/summary tables only (<=200k rows); weekly table only for one filtered tile; <=8 queries per page; pre-aggregated summaries; row limits (top-N); defaults pre-filtered (core ports, last 36 months); optional keep-warm ping from the VM's cron (no cost) before demos; load test and, only if needed, propose e2-small (~+$13/mo, needs your approval).

## 6. Limitations
Tonnes are modelled estimates, not customs data; port calls are not congestion or delay; PortWatch has no waiting times, cargo values or causes; data revisions possible (store refresh date); coverage grew (core set); disruptions are geographic intersections, thin recent coverage (ends Aug 2026) and 1/3 lack ports; no map of land borders unless R1 resolves; UNCTAD/Comtrade not included (Priority 2/3).

## 7. Risks
- **R1 custom components/maps**: unresolved in spike. Mitigation: Phase 0 time-boxed spike (1-2 h); fallback = tag-only dashboards (default theme, bar/line/table, no world map) which still meet the analysis goals.
- R2 cold start 44 s: keep-warm + message "warming up".
- R3 Pages mirror needs public repo: after security review.

## 8. Phases and approval gates
P0 spikes (maps, jsx, theme) -> P1 pipeline + model additions + benchmarks (local) -> P2 Chokepoints + Overview (strongest data) -> P3 Port Intelligence + Disruptions -> P4 polish: nav, definitions, freshness, mobile check, load test -> P5 publish to server (your OK) + upload 3 small files (your OK) -> P6 static mirror after security review + demo video script.

## 9. Phase 0 outcome (2026-12-14)
- **World dot-map WORKS** via a custom `dashboards/<name>.jsx`: `useQuery({query:"<named query>"})` then `<VegaChart spec data={rows}>` (equal-earth projection, 1,500 port lat/lon circles sized by calls, custom navy theme/background). Reference: `docs/spike_worldmap.jsx.txt`. Earlier failures were my misuse (`malloy=`/`query=` props vs the named-query pattern; the `useQuery` data lives in a nested `by_port` array).
- Verified in a static bundle (`malloyyo dashboard bundle`, DuckDB-WASM in the browser) reading Parquet over HTTP: first query ~15-20 s cold (WASM + Parquet download), then rendered. Custom React theming works.
- **Not verified**: the dev-server/hosted path. The Browser pane blocks the iframe Malloyyo uses (ERR_BLOCKED_BY_CLIENT), so it must be checked in a normal browser after publishing; same component code is used.
- **Gotchas**: static bundles need Parquet reachable by the page (CORS - my GCS bucket sends no CORS header, so the public Pages mirror needs bucket CORS or bundled copies of the files: decide at P6); `shape_map` stays US-only; no land outlines (no network for world topojson), so the map shows ports only unless I embed a simplified coastline (small, optional).
- Decision: custom `.jsx` dashboards (not tag-only) are viable; R1 downgraded to Medium (hosted check pending).

## 10. Phase 1 close-out (2026-12-14)
- **R1 RESOLVED:** the hosted private `map_check` dashboard renders in Chrome on the live server: coastline, 1,500 port markers, varying sizes, loading=false, error=none.
- Rollback point: git tag `rollback-live-v2` (the model live before Phase 1 sources); the 8 original Parquet files in the bucket were not touched (4 new files added only).
- 4 summary files uploaded (1.2 MB); anonymous read OK, PUT/DELETE/list 403, `port_daily` 404.
- 36/36 benchmarks pass against the hosted data (local config bypassed).
- Production dashboard requirements added: responsive layout, meaningful tooltips, bubble-size legends, consistent maritime styling, loading indicators; performance tuned for e2-micro with no new cloud resources.
