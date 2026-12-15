# PortWatch data dictionary (verified 2026-12-13)

Base: `https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/<service>/FeatureServer/0` (ArcGIS REST, no auth, `query` with `where`, `resultOffset`, `resultRecordCount`; JSON). Extraction: `scripts/extract_portwatch.py`.

| Layer (service) | Grain | Rows | Page size | Use |
|---|---|---|---|---|
| `Daily_Ports_Data` | port × day | 5,995,545 | 1,000 | core fact |
| `PortWatch_ports_database` | 1 row/port | 2,071 | 1,000 | port dimension (key `portid`) |
| `Daily_Chokepoints_Data` | chokepoint × day | 81,116 | 10,000 | chokepoint fact |
| `PortWatch_chokepoints_database` | 1 row/chokepoint | 28 | 1,000 | chokepoint dimension |
| `portwatch_disruptions_database` | event | 132 | 2,000 | disruptions (P2) |

## Daily_Ports_Data
`date` (DATE), `year/month/day` (int), `portid` (`portNNN`), `portname`, `country`, `ISO3`.
Measures, each split by vessel type `container | dry_bulk | general_cargo | roro | tanker` plus `_cargo` and total:
- `portcalls_*` (count) – total `portcalls` = `portcalls_cargo` + `portcalls_tanker`
- `import_*`, `export_*` – estimated tonnes (modelled, not customs); `import` = `import_cargo` + `import_tanker`
Key: (`portid`,`date`). Dimension join: `portid`; country join: `ISO3`.

## PortWatch_ports_database
`portid, portname, country, ISO3, continent` (5 values), `fullname, lat, lon, vessel_count_total/_container/_dry_bulk/_general_cargo/_RoRo/_tanker, industry_top1-3, share_country_maritime_import/export, LOCODE` (UN/LOCODE; 589 null), `pageid, countrynoaccents`. Likely join key to UNCTAD: `ISO3` (country) / `LOCODE` (port, partial).

## Daily_Chokepoints_Data
`date, year, month, day, portid` (`chokepointN`), `portname`, `n_container … n_tanker, n_cargo, n_total` (transit calls), `capacity_*`, `capacity` (estimated tonnes). Key (`portid`,`date`). Dimension: `PortWatch_chokepoints_database` (same columns as ports table; lat/lon, names).

## Disruptions
`eventid, eventtype, eventname, alertlevel, country, fromdate, todate` (epoch ms → dates), `severitytext, lat, long, affectedports` (`portNNN` list; 88/132 non-null), `n_affectedports, affectedpopulation`, polygon geometry (dropped in extraction).

## Profile of sample (ports in USA/CHN/NLD/SGP/EGY/PAN, 2025-01-01→2026-12-04; chokepoints 2025-01-01→2026-12-06)
- 189,107 port-day rows, 269 ports, 703 days each, 0 duplicates, 0 nulls in measures/ISO3; all `portid` exist in ports table; 0 negatives; 37% zero-call port-days (zero is real, not null).
- Identities: calls parts = total exactly; import/export parts = total within rounding (max 4 t abs diff; 4e-6 relative). Chokepoint capacity within 1 t.
- Data end ≈ 2 days behind download date. Ports table: 0 duplicate ids, 0 null coords/ISO3.
- Known event visible: Suez Canal mean daily transits 71 (Dec 2023) → 48 (Jan 2024) → 36 (Dec 2024) (Red Sea crisis). Describe, don't attribute cause in model.

## Terms
Item licence points to IMF terms (imf.org/external/terms.htm). IMF Data may be downloaded, derived from, published and distributed with attribution: "Source: International Monetary Fund, PortWatch, <link>". Commercial reuse needs permission (copyright@imf.org); no IMF logo without permission. Class project is non-commercial → public Parquet bucket OK with attribution; PortWatch also credits UN Global Platform AIS data. PortWatch's own (page-level) terms were not separately found.

## Stage 2 plan (historical; superseded by the implemented pipeline, see README.md)
Weekly + monthly Parquet from `Daily_Ports_Data` (full pull ≈ 6,000 requests at 1,000 rows; prefer filtering by ISO3/year, server-side `outStatistics` aggregation, or the CSV download from the dataset page – test in Stage 2). Minimal Malloy model (MVP): `ports` (dim) ⟕ `port_activity` (monthly), `chokepoints` ⟕ `chokepoint_activity`. Fixed port set for global totals (ports table lacks an "added date"; derive from first-observed date).
