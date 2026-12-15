> **HISTORICAL DOCUMENT.** Planning notes from 2026-12-13; costs, sizing and steps were the plan, not a record of the final configuration. It is kept as a record of how the project developed and is not a description of the current system. See README.md for the current architecture and status.

# Cloud plan v2 – 2026-12-13 (supersedes Cloud Run draft)

Basis: Dr. Olsen's guide (textbook ch. 25, "Running Your Own Malloyyo Server on Google Cloud") + Malloyyo docker.md. Billing account: "Billing Account for Education" (open, $50 credits). Prices below are estimates, not verified on Google's pricing pages.

## Architecture (instructor's route; replaces Cloud Run + Neon)
One Compute Engine VM (`e2-medium`, Ubuntu 24.04, 30 GB) in `us-west1-b` running Docker Compose: Postgres 17 + Malloyyo (built from a PINNED commit) + Caddy (HTTPS). Secrets live in VM metadata (OAuth id/secret entered by me via hidden prompt, never in chat/git). Parquet data in a public GCS bucket read over HTTPS by DuckDB. Postgres is in the compose stack, so Neon is not needed.

## Decisions / deviations from the guide
- Region `us-west1` (guide's default; Free-Tier e2-micro region; bucket co-located).
- HTTPS hostname: DuckDNS subdomain (see OAuth section); sslip.io fallback. Caddy then gets a Let's Encrypt cert automatically.
- Startup script edits: pin Malloyyo to a specific commit; `INSTANCE_NAME=Maritime Intelligence`, `INSTANCE_CODE=maritime`; `MALLOYYO_TELEMETRY_DISABLED=1` via `extra-env`.
- Firewall: 80/443 only (SSH via IAP/gcloud ssh); no other ports.
- Data bucket: 8 curated Parquet files (~27 MB): public read only (`allUsers: objectViewer`), no public write; no raw/temp files; `port_daily` excluded.

## Verified prices (Cloud Billing Catalog API, USD, list prices, us-west1; 730 h/month)
| Item | Rate | Per month |
|---|---|---|
| e2-medium (1 core-equiv + 4 GB: $0.021812/h + 4 x $0.002924/h) | $0.0335/h | $24.46 |
| e2-small (0.5 core + 2 GB) | $0.0168/h | $12.24 |
| e2-micro (SKU "Micro instance") | $0.0076/h | $5.55 -> $0 under Free Tier (1 instance, us-west1, 30 GB standard disk, 1 GB egress; per Google free-tier doc) |
| Boot disk 30 GB pd-balanced / pd-standard | $0.10 / $0.04 per GiB-mo | $3.00 / $1.20 |
| External IPv4 in use by a VM | $0.005/h | $3.65 |
| Reserved IPv4 NOT attached (e.g. VM stopped) | $0.010/h | $7.30 |
Correction to the earlier draft: a stopped VM with its reserved IP costs ~$8.50-10.30/mo, not ~$6. Free-Tier e2-micro does not cover the IP charge.

## Options (monthly, 24/7)
| Plan | Cost | $50 lasts |
|---|---|---|
| A. e2-medium + pd-balanced (guide default) | $31.11 | ~1.6 months |
| B. e2-small + pd-standard | $17.09 | ~2.9 months |
| C. **Build on e2-medium (1-2 days, ~$2), then downsize to Free-Tier e2-micro + pd-standard + 2 GB swap** | ~$3.65 (IP) | ~13 months |
Recommendation: C. Build needs 4 GB (guide: e2-micro build runs out of memory), but runtime is small (27 MB data). Stop-resize-start is supported; boot disk must be pd-standard from the start to qualify. Risk: 1 GB RAM may be slow/unstable under load -> measure; fallback to B (resize again). Portfolio permanence: also export static dashboards (`malloyyo dashboard bundle`) to GitHub Pages so something stays live at $0 after the VM is deleted.

## Budget alerts
One budget on the billing account's project, amount $50, `--credit-types-treatment=exclude-all-credits` (DEFAULT nets credits, so alerts would never fire while credits cover spend), thresholds 10% ($5), 20% ($10), 50% ($25), 80% ($40), 100%. Alerts only; they do not stop spend. Also: stop/delete resources by hand; check `gcloud compute instances list` + `addresses list` after every session.

## OAuth hostname compatibility (checked 2026-12-13)
Google rule (developers.google.com web-server OAuth doc): host cannot be a raw IP; host TLD must be in the Public Suffix List. `<ip>.sslip.io` (TLD `io` is in PSL; DNS resolves, tested) satisfies it, as does `name.duckdns.org`. Differences: sslip.io is NOT on the PSL, so every sslip.io user shares one Let's Encrypt limit (50 certs/registered domain/week) -> issuance can fail unpredictably; duckdns.org IS on the PSL (each subdomain separate). Recommendation: DuckDNS subdomain (free; you sign in to duckdns.org with your Google/GitHub and create e.g. `maritime-intel.duckdns.org`), sslip.io only as fallback. Final proof = creating the OAuth client with that redirect URI in Console (immediate accept/reject) after gate B, before creating the VM.

## Approval gates (nothing executed yet)
B. Project + billing link + budget:
```
gcloud projects create maritime-intel-<5 random digits> --name="Maritime Intelligence"
gcloud billing projects link <id> --billing-account=<BILLING_ACCOUNT_ID>
gcloud services enable billingbudgets.googleapis.com --project <id>
gcloud billing budgets create --billing-account=<BILLING_ACCOUNT_ID> --display-name="maritime-50usd-gross" \
  --budget-amount=50USD --filter-projects=projects/<id> --credit-types-treatment=exclude-all-credits \
  --threshold-rule=percent=0.1 --threshold-rule=percent=0.2 --threshold-rule=percent=0.5 \
  --threshold-rule=percent=0.8 --threshold-rule=percent=1.0
```
C. Bucket + data (needs gate B): `gcloud storage buckets create gs://<id>-data --location=us-west1 --uniform-bucket-level-access --public-access-prevention=inherited`; upload 8 files; `add-iam-policy-binding ... --member=allUsers --role=roles/storage.objectViewer`; verify anonymous GET and that anonymous write is refused.
D. Compute: reserve IP, firewall, VM, OAuth client (Console, me), publish.
