# Cloud plan (draft for approval) – 2026-12-13

Sources: Malloyyo docs deploy.md / docker.md (read 2026-12-13). Prices NOT yet verified on Google's pricing pages; confirm in console before enabling billing.

## Facts from the Malloyyo docs
- Image: multi-stage `node:24`, ~450 MB, port 3000 (override with `PORT`), non-root, stateless; no build secrets.
- Required env: `DATABASE_URL`, `AUTH_SECRET`, `APP_BASE_URL` (container refuses to start without it). Sign-in: `AUTH_GOOGLE_ID/SECRET`. Also `APP_ADMIN_EMAILS`, `INSTANCE_NAME/INSTANCE_CODE`, optional `GITHUB_WEBHOOK_SECRET`, `MALLOYYO_TELEMETRY_DISABLED=1`.
- Schema migrates on boot; `/api/health` is 503 if migration fails. Redirect URI `<APP_BASE_URL>/api/auth/callback/google`.
- Cloud Run is not a documented path (adaptation of the Docker path).

## Recommended setup
| Item | Choice | Why |
|---|---|---|
| Project | new dedicated `maritime-intel-<suffix>` | isolates billing, IAM, cleanup (delete project = everything gone) |
| Region | `us-central1` | Cloud Run + Storage free-tier region; bucket and service co-located (no in-region egress) |
| Bucket | `gs://<project>-data`, Standard, us-central1, uniform bucket-level access | simple IAM |
| Public access | `allUsers: roles/storage.objectViewer` on THIS bucket only; no write roles for allUsers/allAuthenticatedUsers; writes only by my account | read-only open data |
| Bucket content | 8 curated Parquet files (~25 MB): ports, chokepoints, disruptions, port_/chokepoint_ monthly+weekly, chokepoint_daily. NOT port_daily (79 MB, unused), no raw/temp files | minimal public surface |
| Image build | Cloud Build from pinned Malloyyo commit -> Artifact Registry (keep last 2 images) | no Docker Desktop needed |
| Cloud Run | 1 vCPU, 2 GiB, min instances 0, max instances 2, request-based billing, public invoker (app does its own OAuth) | scale to zero; cap blast radius |
| Secrets | Secret Manager: DATABASE_URL, AUTH_SECRET, AUTH_GOOGLE_SECRET (+ID); mounted as env | none in git/chat |
| Postgres | Neon free (needs instructor OK, question 3) | no idle charge |

## Estimated monthly cost (to verify)
Storage 25 MB and demo-level Cloud Run traffic should fit free tiers: likely $0–2/month. Risks: Artifact Registry/Cloud Build overages (small), public-bucket egress if the files are scraped (25 MB x downloads; internet egress ~ $0.12/GB beyond free allowance), min-instances>0 (~$10-20/mo, avoid). Cloud SQL would be ~$10+/mo: not used.

## Cost controls
1. Budget $10/month on the billing account, alerts at 50/90/100% to my email. Budgets alert only; they do not stop spend.
2. Cloud Run max instances 2, min 0; delete old images; delete project after grading unless instructor wants it live (question 7).
3. Review billing report weekly during the project; stop the service (`gcloud run services delete`) if costs surprise.

## Approval gates (nothing below has been done)
A. You: `gcloud auth login` (browser, your own Google account); then I read-only check projects/billing.
B. Approve: create project, link billing, create budget.
C. Approve: create bucket, upload 8 files, grant public read.
D. Later (Stage 6): Cloud Run, Artifact Registry, Secret Manager, OAuth client.
