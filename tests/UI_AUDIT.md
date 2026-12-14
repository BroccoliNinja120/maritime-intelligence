# UI audit (rendered-content regression check)
1. `python -P scripts/build_dashboards.py` then `python -P scripts/preview_static.py` (serves http://localhost:4175, local Parquet; restart it after every rebuild).
2. Copy `tests/ui_audit_harness.html` into the preview `site` folder (the preview regenerates it on start) and open `/ui_audit_harness.html?src=overview.html&w=1366`.
3. In the page console run `await runAudit('overview.html',[1920,1440,1366,1024,768,390,375])` (repeat for chokepoints, ports, disruptions; each call must finish within the tool's time limit, or run it in the background and poll).
Each result lists `issues`; an empty list means: no page or chart overflow, no clipped text, no text below the SVG, ranking charts in descending order, temporal x axes with at least 3 labels (2 on phones), no legend without entries, no Infinity/NaN/undefined/null text, no error cards.
Filters: change a `<select>` value, wait ~4 s and call `issuesOf(frame.contentWindow.__miAudit())`.
Unit tests: `node tests/format_check.cjs` (formatters and ranking order/tie rule).

## Disruptions port-comparison table (v12 candidate)
`tests/disruptions_port_table_check.js` documents the event sweep (all 132 events: no-ports note / comparable table row count = min(40, Ports compared) / listed-but-not-comparable note) and the simulated delayed, failed, empty and out-of-order response scenarios (TEMP-only runtime hook described in the file; never committed).
