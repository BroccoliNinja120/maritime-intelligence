# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 4 (data hosting): plan v2.1: prices verified, plan C chosen (build e2-medium, run Free-Tier e2-micro), budget alerts $5/$10/$25/$40/$50 gross; gate B DONE; WAITING for approval of gate C (bucket + public read).

## Done
- gcloud authed; education billing account <BILLING_ACCOUNT_ID> open ($50 credits); 0 projects yet.
- Read instructor guide (textbook ch.25): VM + Docker Compose + Caddy route, not Cloud Run/Neon. docs/CLOUD_PLAN.md rewritten accordingly.

## Cloud resources (gate B, 2026-12-13)
Project maritime-intel-19870 (billed to education account; billingEnabled=true). Budget maritime-50usd-gross: $50, gross (credits excluded), alerts at $5/$10/$25/$40/$50. APIs enabled: billingbudgets only. No bucket/VM/IP yet.

## Needs you
1. Approve gate C (bucket + public read of 8 Parquet files).
1b. Create a DuckDNS subdomain at duckdns.org (your login) - needed before the VM; I never see your token.
2. Later: OAuth client in Console (you), entering secret via hidden prompt.

## Next action
On approval: run gate B, verify project is billed to the education account, then propose gate C.
