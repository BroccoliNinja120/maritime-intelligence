# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 4 (data hosting): plan v2.1: prices verified, plan C chosen (build e2-medium, run Free-Tier e2-micro), budget alerts $5/$10/$25/$40/$50 gross; WAITING for approval of gate B.

## Done
- gcloud authed; education billing account <BILLING_ACCOUNT_ID> open ($50 credits); 0 projects yet.
- Read instructor guide (textbook ch.25): VM + Docker Compose + Caddy route, not Cloud Run/Neon. docs/CLOUD_PLAN.md rewritten accordingly.

## Needs you
1. Approve gate B (commands in docs/CLOUD_PLAN.md), then gate C (bucket, public read).
1b. Create a DuckDNS subdomain at duckdns.org (your login) - needed before the VM; I never see your token.
2. Later: OAuth client in Console (you), entering secret via hidden prompt.

## Next action
On approval: run gate B, verify project is billed to the education account, then propose gate C.
