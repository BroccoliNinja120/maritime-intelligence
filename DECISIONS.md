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

## Problems solved
- `python -I` hid user-site duckdb; scripts run with `python -P`.
- ArcGIS DateOnly fields arrive as ISO strings, Date fields as epoch ms; extractor handles both.
