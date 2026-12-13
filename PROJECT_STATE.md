# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 2 (Pipeline) complete: full data pulled, curated, validated (17/17 checks pass). Next: Stage 3 (local Malloy model + benchmark questions).

## Done
- Stages 0-1 committed. Stage 2: scripts/extract_portwatch.py --full, build_parquet.py, validate_data.py.
- data/raw (gitignored): 5,995,545 port-days 2019-01-01..2026-12-04, 2,071 ports, 81,116 chokepoint-days.
- data/curated (gitignored, ~105 MB): port_/chokepoint_ daily, weekly, monthly Parquet + ports (first_call_date, core_port) + chokepoints + disruptions.

## Blockers
- gcloud, gh, docker not installed (needed Stage 4/6).
- Instructor questions unanswered (deadline, Cloud Run, Neon, credits, testers). Not blocking Stage 3.

## Next action
1. Stage 3: Malloy sources (ports, port_activity monthly/weekly, chokepoints), YoY and baseline measures, #(agent) descriptions.
2. 10-12 benchmark questions with independent DuckDB SQL answers.
