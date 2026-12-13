# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 4 (data hosting) - local part done; WAITING for approval before any cloud action.

## Done
- Stages 0-3 committed (model passes 18/18 benchmarks).
- gcloud 595.0.0 installed (winget, official Google package); not authenticated; no project set. Path: %LOCALAPPDATA%\Google\Cloud SDK\google-cloud-sdk\bin
- Read Malloyyo deploy/docker docs; docs/CLOUD_PLAN.md drafted; .env.example (names only).
- Terms re-checked: IMF Data redistribution allowed with attribution; non-commercial.

## Cloud account check (2026-12-13, read-only)
gcloud signed in as the user's personal Gmail account. 0 projects, 0 organizations, 0 billing accounts visible -> no free-trial/billing account yet.

## Blockers / needs you
1. Create billing account / activate free trial at console.cloud.google.com/billing (needs your card; I cannot enter payment details). Ask Dr. Olsen about education credits first (question 4).
2. Approve gates B and C in docs/CLOUD_PLAN.md (project+billing+budget; bucket+public read).
3. Instructor questions still open (Neon vs Cloud SQL, credits, deadline, uptime).

## Next action
After auth: list projects/billing (read-only), then propose exact commands for gates B and C.
