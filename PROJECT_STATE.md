# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 3 (local Malloy model) complete: 18/18 benchmark queries match independent DuckDB SQL on raw daily data. Next: Stage 4 (data hosting) - needs GCP project + your approval.

## Done
- Stages 0-2 committed. Stage 3: datasets/maritime/{model,index}.malloy; tests/benchmark.py; scripts/malloy_run.cjs, make_config.py.
- Sources: ports, port_activity (monthly), port_activity_weekly, port_activity_vessel, chokepoint_activity (monthly), chokepoint_daily_activity, disruptions, disruption_ports. Core-port (fixed set) measures, partial-period flags, YoY views.
- Verified through malloyyo MCP (explore surface): list_sources, describe_source, query work on a single-dataset copy.

## Blockers
- gcloud, gh, docker not installed (Stage 4/6).
- Instructor questions unanswered. Remote config (malloy-config.json) has placeholder bucket URL BUCKET_TBD.
- Unverified: server-side sandbox with setupSQL views over https URLs (test in Stage 5). Fallback: inline https URLs in model.

## Next action
1. Stage 4: install gcloud, create GCS public bucket (needs approval + billing alert), upload data/curated, run make_config.py --remote.
2. Alternative before cloud: GitHub Release hosting.
