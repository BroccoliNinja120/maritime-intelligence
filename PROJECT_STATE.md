# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 4 (data hosting) - local part done; WAITING for approval before any cloud action.

## Done
- Stages 0-3 committed (model passes 18/18 benchmarks).
- gcloud 595.0.0 installed (winget, official Google package); not authenticated; no project set. Path: %LOCALAPPDATA%\Google\Cloud SDK\google-cloud-sdk\bin
- Read Malloyyo deploy/docker docs; docs/CLOUD_PLAN.md drafted; .env.example (names only).
- Terms re-checked: IMF Data redistribution allowed with attribution; non-commercial.

## Blockers / needs you
1. Run `gcloud auth login` yourself (new terminal), then tell me; I will do read-only checks of projects/billing/credits.
2. Approve gates B and C in docs/CLOUD_PLAN.md (project+billing+budget; bucket+public read).
3. Instructor questions still open (Neon vs Cloud SQL, credits, deadline, uptime).

## Next action
After auth: list projects/billing (read-only), then propose exact commands for gates B and C.
