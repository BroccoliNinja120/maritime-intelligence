# Maritime Intelligence

AI-powered supply chain analytics over IMF PortWatch port and chokepoint data. A Malloy semantic model served by a self-hosted Malloyyo server, queryable from Claude through an MCP connector and viewable as dashboards.

**Status:** Stage 0 – project setup. See PROJECT_STATE.md.

## Planned stack
Python + DuckDB (pipeline) · Malloy (model) · Malloyyo on Google Cloud Run · Neon Postgres · Google OAuth · Parquet in Cloud Storage.

## Data
IMF PortWatch (port activity, ports, chokepoints). Trade figures are modelled estimates, not customs data.

## Security
No secrets or data files are committed. Configuration via environment variables / Secret Manager.

## Attribution
Source: International Monetary Fund, PortWatch (portwatch.imf.org); AIS data via UN Global Platform. Trade figures are estimates.

## Pipeline
```powershell
python -P scripts/extract_portwatch.py --full   # data/raw
python -P scripts/build_parquet.py              # data/curated (weekly/monthly)
python -P scripts/validate_data.py              # 17 checks
```

## Model and tests
```powershell
python -P scripts/make_config.py --local        # local connection (gitignored)
python -P tests/benchmark.py                    # 18 Malloy-vs-SQL checks
```
Model: `datasets/maritime/`. Tonnes are estimates, not customs statistics.
