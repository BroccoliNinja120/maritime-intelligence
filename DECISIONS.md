# DECISIONS

## D-001 Environment (2026-12-13)
git 2.56.1, Node 26.14.0, npm 11.21.3, Python 3.13.14, pip 26.1.2, duckdb (py) 2.0.0, malloyyo CLI 0.2.87.
Missing: gcloud, gh, docker. Note: roadmap cites Malloyyo image on node:24; local Node 26 differs – verify CLI works with it (CLI runs, version prints).

## D-002 Data hosting
Parquet in a public bucket / HTTPS URL, not in repo (DuckDB sandbox + 32 MB archive cap).

## D-003 Scope order
PortWatch-only core first; UNCTAD (P2), Comtrade (P3). Cloud Run = own adaptation of official Docker image.

## D-004 Source endpoints (2026-12-13)
ArcGIS org services9 `weJ1QsnbMYJlCHdG`: Daily_Ports_Data, PortWatch_ports_database, Daily_Chokepoints_Data, PortWatch_chokepoints_database, portwatch_disruptions_database. Old Daily_Trade_Data* names are not used. Details: docs/DATA_DICTIONARY.md.

## D-005 Terms
IMF terms allow redistribution/derivatives of Data with attribution; commercial reuse needs permission. Public Parquet bucket acceptable for this class project; include attribution in README/model.

## D-006 Full pull via portal CSV (2026-12-13)
Paging Daily_Ports_Data = ~6,000 requests at ~3.7 s. The portal CSV download (680 MB, <60 s) returned exactly the API row count (5,995,545). `extract_portwatch.py --full` uses it; small layers use the API.

## D-007 Curated grains
Weeks start Monday; each weekly/monthly row has n_days + is_complete (first/last periods partial: 4,142 partial weeks). `core_port` = first call on/before 2019-03-31 (1,902 ports) for fixed-set global totals. Import/export parts differ from totals by rounding only (tolerance 10 t).

## Problems solved
- `python -I` hid user-site duckdb; scripts run with `python -P`.
- ArcGIS DateOnly fields arrive as ISO strings, Date fields as epoch ms; extractor handles both.
- CSV has quoted port names with commas (e.g. "Jimenez, Ozamis"): DuckDB needs explicit quote='"'.
