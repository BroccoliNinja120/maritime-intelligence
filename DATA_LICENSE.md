# Data, attribution and third-party licences

The MIT licence in `LICENSE` covers the original code and documentation in this repository only. It does **not** relicense the data or third-party material below.

## IMF PortWatch data

- **Source:** International Monetary Fund, PortWatch, https://portwatch.imf.org. Ship-tracking (AIS) data is credited by PortWatch to the UN Global Platform.
- **What this project uses:** port activity (daily port calls and estimated import/export tonnes by vessel type), port and chokepoint reference tables, chokepoint transit counts, and PortWatch disruption events.
- **Terms:** the PortWatch item licence points to the IMF terms of use (https://www.imf.org/external/terms.htm). Our reading, recorded in `docs/DATA_DICTIONARY.md` and `DECISIONS.md` (D-005): IMF data may be downloaded, derived from, published and distributed with attribution; commercial reuse needs the IMF's permission (copyright@imf.org); the IMF name and logo may not be used without permission. PortWatch's own page-level terms were not separately found. **This is a non-lawyer reading made for an academic, non-commercial project; check the IMF terms yourself before any other use.**
- **Required attribution wording:** "Source: International Monetary Fund, PortWatch (https://portwatch.imf.org)".
- **Redistribution here:** derived (curated and aggregated) Parquet files are served from a public-read cloud storage bucket so that the semantic model can read them. The repository itself contains no data files.
- **Estimates and derived figures:** import/export tonnes are modelled estimates, not customs statistics. Weekly and monthly tables, country totals, anomaly flags and event windows are our own derivations (see `docs/METHODOLOGY.md`) and are not published by the IMF. This project is not endorsed by the IMF.

## Map outlines

`assets/land-110m.topo.json` and `assets/land-50m.topo.json` are derived from Natural Earth (public domain) via the `world-atlas` 2.0.2 TopoJSON packages (ISC licence, Michael Bostock); the notices are in `assets/*.LICENSE.txt`.

## Software

Malloy and Malloyyo (Malloy Foundation, MIT-licensed) are used as tools and are not included in this repository; the server runs Malloyyo pinned at version 0.2.87. DuckDB (MIT) is used for the pipeline. Dashboards are generated for Malloyyo's React and Vega runtime.
