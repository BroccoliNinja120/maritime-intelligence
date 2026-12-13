# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 4 (data hosting): plan v2.1: prices verified, plan C chosen (build e2-medium, run Free-Tier e2-micro), budget alerts $5/$10/$25/$40/$50 gross; gates B and C DONE; gate D steps 1-2 done (Compute API on, static IP 34.187.164.132 reserved, unattached = $0.01/h). WAITING: you set DuckDNS to that IP; then approve steps 4-5 (firewall + VM).

## Done
- gcloud authed; education billing account <BILLING_ACCOUNT_ID> open ($50 credits); 0 projects yet.
- Read instructor guide (textbook ch.25): VM + Docker Compose + Caddy route, not Cloud Run/Neon. docs/CLOUD_PLAN.md rewritten accordingly.

## Cloud resources (gate B, 2026-12-13)
Project maritime-intel-19870 (billed to education account; billingEnabled=true). Budget maritime-50usd-gross: $50, gross (credits excluded), alerts at $5/$10/$25/$40/$50. APIs enabled: billingbudgets only. Bucket gs://maritime-intel-19870-data (us-west1, uniform access): 8 Parquet files under maritime/ (26.8 MiB); allUsers = legacyObjectReader only (no listing, no write; anonymous GET 200, list 403, PUT/DELETE 403). malloy-config.json points to it; benchmark 18/18 on the hosted files. No VM/IP yet.

## Needs you
1. DuckDNS name: maritime-intelligence.duckdns.org (resolves; currently your home IP, to be pointed at the VM static IP later).
2. OAuth redirect URI https://maritime-intelligence.duckdns.org/api/auth/callback/google ACCEPTED by Google (2026-12-13). Secret stays in Console / hidden prompt only.
1b. Create a DuckDNS subdomain at duckdns.org (your login) - needed before the VM; I never see your token.
2. Later: OAuth client in Console (you), entering secret via hidden prompt.

## Next action
On approval: run gate B, verify project is billed to the education account, then propose gate C.
