# Maritime Intelligence

**An AI-powered supply-chain analytics platform: ask Claude questions about global port activity, shipping chokepoints and disruption events, and get answers computed from a governed semantic model.**

Gonzaga MSBA final project, Option 1 ("Build Something That Works for You"): a self-hosted [Malloyyo](https://github.com/malloydata/malloyyo) server on Google Cloud, serving a [Malloy](https://www.malloydata.dev/) semantic model over IMF PortWatch data.

> **Status (v13, feature freeze; deployed as commit `3669520`, which is `7288faf` after the history cleanup described in [docs/HISTORY_CLEANUP_PROPOSAL.md](docs/HISTORY_CLEANUP_PROPOSAL.md)):** deployed and passing all automated checks. Manual acceptance testing by the project admin is complete. Evaluation by real users is **ongoing and not complete**. See [Testing](#testing-what-has-and-has-not-been-verified).

| | |
|---|---|
| **Primary deliverable** | Claude MCP connector: `https://maritime-intelligence.duckdns.org/mcp` |
| **Live platform** | https://maritime-intelligence.duckdns.org (Google sign-in) |
| **Supplementary** | Four interactive dashboards (visual exploration and validation) |
| **Data** | IMF PortWatch (see [Data and attribution](#data-and-attribution)) |

## Business purpose

Port calls and chokepoint transits are an early signal of supply-chain health, but the raw data is large (about 6 million port-days) and easy to misread: coverage grows over time, partial periods look like declines, and trade volumes are modelled. This project lets an analyst ask plain-language questions in Claude and get answers that are:

- **Computed, not guessed.** Claude writes Malloy queries against a semantic model whose measures (calls, estimated tonnes, year-on-year change, anomalies, event windows) are defined once and checked against independent SQL.
- **Comparable.** Global and regional totals over time use a fixed set of 1,902 "core" ports so that newly added ports are not read as growth.
- **Honest about limits.** Tonnes are labelled *estimated*. The model describes changes and does not assert causes.

## Primary deliverable: the Claude MCP connector

The MCP connector exposes the Malloy model to Claude (tools: list sources, describe a source, run a query). Claude chooses the right source and measures, runs the query on the server, and explains the result.

### Connect

1. In Claude (claude.ai or Claude Desktop), open **Settings → Connectors** (some versions label it **Customize → Connectors**) and choose **Add custom connector**. Menu names vary by plan and app version; Team and Enterprise organisations may need an owner to add the connector first.
2. Use the URL `https://maritime-intelligence.duckdns.org/mcp`.
3. Sign in with Google when prompted and approve access.

Access notes: sign-in is Google only. The project is in a **temporary evaluation period** with an open admission policy, and the Google OAuth client is still in **Testing mode**. One external Google account has been tested successfully, but **you should not assume every Google account can sign in**. If sign-in fails, contact the project owner. New users receive non-admin access: they can query the `maritime` dataset and open its dashboards, but cannot publish, create datasets or manage users (see [Security](#security-and-operational-notes)).

### Example questions

- "How did global port calls (fixed core-port set) change in the latest complete month versus the same month last year? Which regions drove it?"
- "Compare the Suez Canal and Panama Canal: average daily transits over the last 12 months versus 2023, and flag unusual weeks."
- "Which chokepoints show anomalous transit counts recently, and how have they recovered?"
- "Compare Rotterdam and Antwerp: calls, estimated import and export tonnes, and container share, last 12 months."
- "For the largest recent disruption events, how did port calls in the affected ports change in the weeks around the event?"
- "Which countries had the most disruption events in the last five years, and of what type?"
- Edge cases we tested: asking for a comparison window with no data, for a cause of a change, or for a financial loss estimate (the connector should describe the data, state its limits, and decline to invent causes or figures).

## Supplementary: four dashboards

Reached after signing in at the platform URL (dataset `maritime`). They give a visual way to explore and cross-check what Claude reports:

| Dashboard | Shows |
|---|---|
| **Global Maritime Overview** | Global and regional port-call trends (fixed core-port set), vessel mix, headline KPIs |
| **Chokepoint Monitoring** | Daily/weekly/monthly transits for 28 chokepoints, 28-day anomaly flags |
| **Port Intelligence** | Country and port rankings, estimated trade tonnes, map, index versus the 2019 average |
| **Supply Chain Disruptions** | 132 PortWatch disruption events with affected countries, ports and before/after comparisons |

(`map_check` is an internal admin diagnostic page, hidden from non-admin users.)

## How it works (actual deployment)

```
IMF PortWatch (ArcGIS REST / portal CSV)
        │  scripts/extract_portwatch.py        (Python + DuckDB)
        ▼
 raw Parquet ─ scripts/build_parquet.py ─ scripts/build_summaries.py ─▶ curated Parquet (weekly/monthly + summaries)
                                                                         │ uploaded to a public-read GCS bucket
                                                                         ▼
 Malloy model (datasets/maritime/*.malloy) ── read by DuckDB over https ──┐
                                                                          ▼
 Google Compute Engine VM (e2-micro, Docker Compose): Caddy (HTTPS) → Malloyyo 0.2.87 → Postgres 17
        │  Google OAuth sign-in (client secret in Secret Manager)
        ├──▶ /mcp  ───────────▶ Claude (primary)
        └──▶ dashboards (React + Vega, built from dashboards_src/) (supplementary)
```

- **Data pipeline:** Python + DuckDB; daily port facts are the source of truth, weekly and monthly tables are exact sums of days. Method details: [docs/METHODOLOGY.md](docs/METHODOLOGY.md), data checks: [docs/DATA_QUALITY.md](docs/DATA_QUALITY.md), fields: [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md).
- **Semantic model:** [`datasets/maritime/`](datasets/maritime/) (sources such as `port_activity`, `chokepoint_activity`, `disruptions`, `disruption_ports`). The model contains no paths or URLs; `malloy-config.json` maps names to the hosted Parquet files.
- **Hosting:** one Compute Engine VM in `us-west1-b`, Malloyyo pinned to commit `37c0e18` (CLI/server 0.2.87). The earlier Cloud Run plus Neon plan was superseded (see [DECISIONS.md](DECISIONS.md)).
- **Data hosting:** curated Parquet (12 files) is public-read in a Google Cloud Storage bucket; no listing and no public write. Raw and curated data are never committed to git.

Dataset facts (as of the 2026-12-13 pull): 2019-01-01 to 2026-12-04, 2,071 ports (1,902 core), 28 chokepoints, 132 disruption events.

## Testing: what has and has not been verified

**Automated (scripts in this repo, run by the developer):**
- 53 Malloy-versus-independent-SQL benchmark checks (`tests/benchmark.py`) pass locally and against the hosted data.
- 45 unit checks (`tests/format_check.cjs`), a data-validation script (`scripts/validate_data.py`), and a rendered-content audit of the four dashboards at seven widths (`tests/UI_AUDIT.md`).

**Manual acceptance (project admin, on the live v13 deployment):**
- All four dashboards load and function; Google OAuth works; a non-admin account works and cannot see the internal page.
- Seven MCP scenarios passed: global metrics and year-on-year, multi-country disruption aggregation, chokepoint monitoring and recovery, port-level comparison (independently verified against raw Parquet), event-level analysis, missing data and invalid windows, and resistance to unsupported causal or financial claims.

**Real-user evaluation: ongoing, not complete.** One external Google account has signed in and loaded the dashboards. Broader user testing, MCP use by non-admin external users, real-device and tablet testing, and a pre-submission security review are not finished. Full logs: [docs/ACCEPTANCE_LOG.md](docs/ACCEPTANCE_LOG.md), checklist: [docs/ACCEPTANCE_CHECKLIST.md](docs/ACCEPTANCE_CHECKLIST.md).

## Known limitations

- **Estimated figures.** PortWatch trade volumes are modelled from AIS and vessel data, not customs statistics. Treat tonnes as estimates.
- **No causal claims.** The model describes changes; events and statistical anomalies are separate objects and are never joined.
- **No rate limiting.** There is no per-user quota or rate limit on queries.
- **Small VM.** The e2-micro has about 1 GB RAM (roughly 300 MB free, with swap in use) and bursts above 100% CPU under load. Many concurrent users could slow or interrupt the service.
- **Temporary open admission.** Any Google account that Google lets through can register (as a non-admin member) during the evaluation. This is intended to be reverted afterwards.
- **OAuth in Testing mode.** External access depends on Google's test-user rules.
- **Charts.** An empty ranking chart shows no bars and no message; very close ports on a country map may have hidden labels.
- **Not measured:** VM memory under load, hosted page-rendering performance, tablet and real-phone behaviour. The root cause of the one hosted empty-table report (v11) was never reproduced.

## Reproducibility

Requirements: Python 3.13 (`pip install -r requirements.txt`, DuckDB 2.0.0), Node 26 and the Malloyyo CLI `npm install -g @malloydata/malloyyo@0.2.87`. Commands (PowerShell shown; run from the repo root):

```powershell
python -P scripts/extract_portwatch.py --full   # data/raw (about 680 MB portal CSV)
python -P scripts/build_parquet.py              # data/curated (weekly/monthly)
python -P scripts/build_summaries.py            # summary tables
python -P scripts/validate_data.py              # data checks
python -P scripts/make_config.py --local        # local connection (gitignored)
python -P tests/benchmark.py                    # 53 Malloy-vs-SQL checks (needs data/raw + data/curated)
node tests/format_check.cjs                     # 45 unit checks
python -P scripts/build_dashboards.py           # regenerate dashboards from dashboards_src/
python -P scripts/preview_static.py             # local dashboard preview (http://localhost:4175)
```

To deploy your own instance: create a Compute Engine VM, set the instance metadata described in `scripts/vm/malloyyo-startup.sh` (base URL, Google OAuth client ID, admin email, and the Secret Manager secret name for the client secret), host the Parquet files at an https URL and point `scripts/make_config.py --remote` at them, then `malloyyo publish <target>` with your own target in `malloy-config.json`. [.env.example](.env.example) lists the server's environment variable names. Data refresh is manual (re-run the pipeline and re-upload).

## Security and operational notes

- No secrets or data files are committed; secrets live in Secret Manager and VM metadata. `.env.example` has names only.
- Sign-in is Google only. New users are non-admin (`MALLOYYO_USER`); only admins can create datasets, publish models or manage users. Open admission is a temporary, documented decision (D-043 in [DECISIONS.md](DECISIONS.md); rollback in the acceptance log).
- Repository history is being reviewed before any public release; see [docs/HISTORY_CLEANUP_PROPOSAL.md](docs/HISTORY_CLEANUP_PROPOSAL.md).

## Data and attribution

Source: International Monetary Fund, PortWatch (https://portwatch.imf.org), with AIS data via the UN Global Platform. Terms, attribution wording and what is redistributed: [DATA_LICENSE.md](DATA_LICENSE.md). Trade volumes are modelled estimates.

## Licence

Original project code (scripts, Malloy model, dashboards, tests, documentation): MIT, see [LICENSE](LICENSE). Third-party material (IMF PortWatch data, Natural Earth map outlines, Malloy and Malloyyo) keeps its own terms; see [DATA_LICENSE.md](DATA_LICENSE.md).

## Repository guide

`datasets/maritime/` Malloy model and generated dashboards · `dashboards_src/` dashboard sources · `scripts/` pipeline, build and VM scripts · `tests/` benchmarks and checks · `docs/` methodology, data quality, acceptance log · `PROJECT_STATE.md`, `DECISIONS.md` development log. Planning documents marked *historical* describe superseded plans.
