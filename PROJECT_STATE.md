# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 1 (Data discovery) complete. Next: Stage 2 (pipeline) + minimal Malloy model on sample data.

## Done
- Stage 0 committed. Stage 1: API verified, sample pulled (scripts/extract_portwatch.py), profiled, docs/DATA_DICTIONARY.md written, terms checked (attribution required; non-commercial OK).
- Red Sea/Suez drop visible in chokepoint data (checkpoint met).

## Blockers
- gcloud, gh, docker not installed (defer until Stage 4/6).
- Instructor questions unanswered (deadline, Cloud Run, Neon, credits, testers). Not blocking Stage 2-3.
- Full Daily_Ports_Data pull = 6M rows / ~6,000 pages: choose approach in Stage 2.

## Next action
1. Stage 2: full/filtered pull, monthly+weekly Parquet, validation script.
2. Stage 3: minimal Malloy model + benchmark questions with DuckDB SQL answers.
