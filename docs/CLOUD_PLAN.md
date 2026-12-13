# Cloud plan v2 – 2026-12-13 (supersedes Cloud Run draft)

Basis: Dr. Olsen's guide (textbook ch. 25, "Running Your Own Malloyyo Server on Google Cloud") + Malloyyo docker.md. Billing account: "Billing Account for Education" (open, $50 credits). Prices below are estimates, not verified on Google's pricing pages.

## Architecture (instructor's route; replaces Cloud Run + Neon)
One Compute Engine VM (`e2-medium`, Ubuntu 24.04, 30 GB) in `us-west1-b` running Docker Compose: Postgres 17 + Malloyyo (built from a PINNED commit) + Caddy (HTTPS). Secrets live in VM metadata (OAuth id/secret entered by me via hidden prompt, never in chat/git). Parquet data in a public GCS bucket read over HTTPS by DuckDB. Postgres is in the compose stack, so Neon is not needed.

## Decisions / deviations from the guide
- Region `us-west1` (guide's default; bucket co-located; Storage free-tier region).
- HTTPS hostname: Google OAuth rejects bare IPs and Claude connectors need a trusted cert, so use a hostname pointing at the static IP (try `<ip-dashed>.sslip.io` first, fallback duckdns.org). Caddy then gets a Let's Encrypt cert automatically.
- Startup script edits: pin Malloyyo to a specific commit; `INSTANCE_NAME=Maritime Intelligence`, `INSTANCE_CODE=maritime`; `MALLOYYO_TELEMETRY_DISABLED=1` via `extra-env`.
- Firewall: 80/443 only (SSH via IAP/gcloud ssh); no other ports.
- Data bucket: 8 curated Parquet files (~27 MB): public read only (`allUsers: objectViewer`), no public write; no raw/temp files; `port_daily` excluded.

## Cost estimate (running 24/7)
e2-medium ~$24/mo + 30 GB disk ~$2-3 + static IP ~$4 => ~$30/mo; stopped VM ~ $6/mo (disk+IP). $50 credits ~ 7 weeks if always on. Bucket < $0.10/mo. Controls: budget $35 with alerts 50/80/100% (alerts only, no auto-stop); stop VM when idle (`gcloud compute instances stop`); delete VM + IP + project after grading unless instructor wants it live.

## Approval gates (nothing executed yet)
B. Project + billing link + budget:
```
gcloud projects create maritime-intel-<5 random digits> --name="Maritime Intelligence"
gcloud billing projects link <id> --billing-account=<BILLING_ACCOUNT_ID>
gcloud services enable billingbudgets.googleapis.com --project <id>
gcloud billing budgets create --billing-account=<BILLING_ACCOUNT_ID> --display-name="maritime-35usd" \
  --budget-amount=35USD --filter-projects=projects/<id> \
  --threshold-rule=percent=0.5 --threshold-rule=percent=0.8 --threshold-rule=percent=1.0
```
C. Bucket + data (needs gate B): `gcloud storage buckets create gs://<id>-data --location=us-west1 --uniform-bucket-level-access --public-access-prevention=inherited`; upload 8 files; `add-iam-policy-binding ... --member=allUsers --role=roles/storage.objectViewer`; verify anonymous GET and that anonymous write is refused.
D. Compute: reserve IP, firewall, VM, OAuth client (Console, me), publish.
