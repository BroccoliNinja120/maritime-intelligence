> Running development status log (newest entries at the bottom). Early entries describe earlier stages and superseded plans; README.md describes the current system.

# PROJECT_STATE
Updated: 2026-12-13

## Stage
Stage 4 (data hosting): plan v2.1: prices verified, plan C chosen (build e2-medium, run Free-Tier e2-micro), budget alerts $5/$10/$25/$40/$50 gross; gates B and C DONE; gate D steps 1-5 done: VM malloyyo (e2-medium, us-west1-b, pd-standard 30GB, static IP 34.187.164.132) running Malloyyo 0.2.87 @37c0e18; https://maritime-intelligence.duckdns.org/api/health = ok (valid Let's Encrypt cert). Burning ~$1.2/day. OAuth: client secret now in Secret Manager (malloyyo-google-client-secret); removed from VM metadata; VM runs as service account malloyyo-vm (accessor on that one secret); /api/me lists Google provider. Admin sign-in works. CLI logged in (via scripts/yo_login.ps1; Windows `start` truncates URL at &). Publish dry-run OK (1 dataset 'maritime', 22 files, 41 KB). Published dataset 'maritime' v1 (main@f135dfc); server compile OK (malloyyo status prod). Claude connector works (user) and my own MCP query matches local benchmark (Nov 2026 core calls 140,543, YoY -6.18%). VM downsized to e2-micro (free tier; ~$3.65/mo IP only); memory 506/953 MB used + 2 GB swap; first query after restart 44 s (cold), warm 2-4 s. GitHub: private repo BroccoliNinja120/maritime-intelligence (origin/main). NEXT: dashboards, 2-3 testers, README/write-up, video; security review before going public (commit email is real Gmail).

## Done
- gcloud authed; education billing account <BILLING_ACCOUNT_ID> open ($50 credits); 0 projects yet.
- Read instructor guide (textbook ch.25): VM + Docker Compose + Caddy route, not Cloud Run/Neon. docs/CLOUD_PLAN.md rewritten accordingly.

## Cloud resources (gate B, 2026-12-13)
Project maritime-intel-19870 (billed to education account; billingEnabled=true). Budget maritime-50usd-gross: $50, gross (credits excluded), alerts at $5/$10/$25/$40/$50. APIs enabled: billingbudgets only. Bucket gs://maritime-intel-19870-data (us-west1, uniform access): 8 Parquet files under maritime/ (26.8 MiB); allUsers = legacyObjectReader only (no listing, no write; anonymous GET 200, list 403, PUT/DELETE 403). malloy-config.json points to it; benchmark 18/18 on the hosted files. No VM/IP yet.

## Dashboards (2026-12-14)
docs/DASHBOARD_PLAN.md drafted (4 dashboards, architecture, perf, limits); WAITING for approval. Spike findings: shape_map = US states only; Phase 0 done: custom .jsx + VegaChart world dot-map WORKS in static bundle (hosted path unverified: pane blocks iframes). Phase 1 done locally: 4 summary tables, new model sources, benchmarks 36/36, validate_data all PASS, docs/METHODOLOGY.md + DATA_QUALITY.md, coastline embedded. Hosted map check PASSED (R1 resolved). 4 summary files uploaded, remote config updated, 36/36 benchmarks on hosted data, dataset v3 live (health ok; rollback tag rollback-live-v2). Next: P2 dashboards (Chokepoints + Overview first).

## Needs you
1. DuckDNS name: maritime-intelligence.duckdns.org (resolves; currently your home IP, to be pointed at the VM static IP later).
2. OAuth redirect URI https://maritime-intelligence.duckdns.org/api/auth/callback/google ACCEPTED by Google (2026-12-13). Secret stays in Console / hidden prompt only.
1b. Create a DuckDNS subdomain at duckdns.org (your login) - needed before the VM; I never see your token.
2. Later: OAuth client in Console (you), entering secret via hidden prompt.

## Next action
On approval: run gate B, verify project is billed to the education account, then propose gate C.

## Phase 2 (2026-12-14)
Built locally: Global Maritime Overview + Chokepoint Monitoring (responsive, tooltips, size legends, skeleton loaders, freshness chips, definitions, Claude prompts). Benchmarks 43/43. Found+fixed lag() cross-group bug (D-027). Published as v4 (main@e834606); health ok; hosted YoY by region matches local benchmark. Browser check of the two dashboards on the live server still to do (Chrome extension was not connected). Next: P3 Port Intelligence + Disruptions.

## Phase 3 (2026-12-14)
Built locally: Port Intelligence and Supply Chain Disruptions dashboards (ports, disruptions); 48/48 benchmarks; desktop + phone checked in static preview. UI backlog in docs/UI_BACKLOG.md (final polish). NOT yet published (v5 pending approval). Next: P4 polish, P5 publish + hosted check, P6 Pages mirror after security review, demo video, written reports, user testing.

## Update (2026-12-14, later)
v5 published (main@238b80d): health ok, 48/48 benchmarks pass against hosted data, live connector matches local. Local since v5: country bridge (D-031), UI pass 1 (D-032), benchmarks 49/49. v6 publish pending approval. Hosted browser check of all four dashboards still outstanding (Chrome extension not connected).

## Update (2026-12-14, evening)
v6 live (main@c21f7e4): health ok, 49/49 benchmarks pass on hosted data. Local, unpublished (v7): coordinated UI pass (D-033) + docs/ACCEPTANCE_CHECKLIST.md for the manual live check. Hosted browser check and non-admin check pending (user). Warm query latency on the e2-micro ~0.7 s.

## Update (2026-12-14, night)
v7 live (main@8ab6a7e), rollback tag rollback-live-v6. Health ok, 49/49 hosted benchmarks, connector parity vs v6. Final acceptance in progress: docs/ACCEPTANCE_LOG.md (manual steps 1-6 pending, run by user).

## Update (2026-12-14, acceptance round 1)
Live is v7. Local v8 candidate (UI/map fixes, Q47/Q48; 51/51) committed, NOT published. Findings in docs/ACCEPTANCE_LOG.md. Waiting: admin approval to publish v8, then manual live checks (Overview, non-admin, filters).

## Update (2026-12-14, v8 live)
v8 live (main@7202a6a), tags rollback-live-v6/v7. 53/53 hosted benchmarks, connector parity, country ranking confirmed. Encoding check: no defect. Acceptance NOT complete: waiting for admin manual checks (four dashboards, filters, non-admin).

## Update (2026-12-14, v9 candidate)
Live = v8 (tag rollback-live-v8). v9 candidate (UI refinement, coordinated pass) committed locally, NOT published; awaiting admin approval. Root cause of chart clipping found (Vega pad autosize) and fixed with autosize fit. 53/53 benchmarks, 35/35 formatter checks, overflow audit clean. Acceptance NOT complete (hosted v9, non-admin, real devices pending).

## Update (2026-12-14, v9 LIVE)
v9 published (main@8467ecd); rollback tag rollback-live-v8. 53/53 hosted benchmarks, health ok, parity ok, responsive audit clean at 7 widths (local). Waiting for admin final review round (docs/ACCEPTANCE_CHECKLIST.md) incl. non-admin and real devices. Next phases: user testing, security review then public repo, demo video, written reports.

## Update (2026-12-14, v10 candidate)
Live = v9 (tag rollback-live-v9 = 8467ecd). v10 candidate (corrective: ranking order, explicit chart layout, legend, Chokepoint proportions, NaN text) committed, NOT published; awaiting admin approval. 53/53 benchmarks, 39/39 unit checks, rendered-content audit clean at 7 widths.

## Update (2026-12-14, v10 LIVE)
v10 published (main@dbe4dfe); rollback tag rollback-live-v9 (8467ecd) on origin. Health ok, 53/53 hosted benchmarks, connector parity ok, VM CPU 20-27% (46% during publish). Development frozen pending admin hosted visual confirmation (docs/ACCEPTANCE_CHECKLIST.md 'HOSTED v10 TARGETED CHECK'); non-admin, real devices and live console still pending. No v11 unless a functional/numerical/security/usability defect is found.

## Update (2026-12-14, v11 candidate)
Live = v10 (rollback tag rollback-live-v10 = dbe4dfe; rollback-live-v9 kept). v11 candidate committed and pushed, NOT published, awaiting approval: daily x-axis labels, stale-data guard, map label suppression, phone map legend padding. 53/53 benchmarks, 39/39 unit, audit 4x7 clean. Pending: hosted disruptions 2019, non-admin, real devices, live console, hosted performance.

## Update (2026-12-14, v11 LIVE)
v11 published (main@c255290). Rollback: git checkout rollback-live-v10 (dbe4dfe) then malloyyo publish prod (needs approval). Health ok, 53/53 hosted benchmarks, connector parity ok, CPU 21-25%. Development stopped pending admin hosted review; non-admin, real devices, live console, hosted performance still pending. No v12 without a material defect.

## Update (2026-12-14, v12 candidate)
Live = v11 (c255290; rollback tag rollback-live-v10 kept). v12 candidate (Disruptions port table states only) committed and pushed, NOT published, awaiting approval. Hosted BAVI-26 empty-table symptom not reproduced locally; hosted network check pending.

## Update (2026-12-14, v12 LIVE)
v12 published (main@cc4e521). Rollback: git checkout rollback-live-v11 (c255290) then malloyyo publish prod (needs approval). Health ok, 53/53 hosted benchmarks, parity ok, BAVI-26 query 37 rows. Feature freeze; waiting for admin hosted review (see FINAL ACCEPTANCE STATUS in docs/ACCEPTANCE_CHECKLIST.md). No v13 unless a material defect is confirmed.

## Update (2026-12-15, v13 LIVE)
v13 published (main@3669520): Vega axis-format conflict fixed, id/name on selects. Rollback: git checkout rollback-live-v12 then malloyyo publish prod (approval needed). Health ok, 53/53 hosted benchmarks, parity ok. Admin reported non-admin access OK, map_check 404, no JS errors; tablet skipped. Awaiting admin confirmation of console warnings/form-field issues.

## Update (2026-12-15, ACCEPTANCE MILESTONE)
**Final release candidate: v13, main@3669520 (live).** Rollback: git checkout rollback-live-v12, then malloyyo publish prod (needs approval).
- Dashboard development: COMPLETE (feature freeze). MCP functional acceptance: COMPLETE, 7/7 manual scenarios passed [manual, admin]. Hosted desktop testing, OAuth/non-admin access and map_check 404 confirmed [manual]; Vega warnings gone [manual]. Port-level MCP figures independently verified against raw Parquet SQL [read-only check].
- Automated (separate from manual): 53/53 hosted benchmarks, 45 unit checks, 4x7 rendered-content audit.
- NOT complete: real-user acceptance testing, final submission (user-testing report, demo video, written reports, docs), pre-submission security review, then make the repo public. Tablet skipped; real phone, hosted performance and VM memory not verified.
- Known limitations: see docs/ACCEPTANCE_LOG.md ("Known limitations and items not verified").
- Next phase: real-user acceptance testing and final submission preparation. Documentation changes only unless a material defect is confirmed.

## Update (2026-12-15, real-user testing)
- External user's sign-in error diagnosed from app log: PKCE `invalid_grant` after a double-started sign-in; retry pending.
- Access policy is TEMPORARILY `open` (approved; D-043). New users: MALLOYYO_USER only. Rollback: set policy to `invite` (see docs/ACCEPTANCE_LOG.md). Still to verify with a real new account: auto-active, non-admin, dashboards + MCP work, admin and map_check refused.
- v13 (3669520) remains the final release candidate; no code change or publish.
- (2026-12-15 01:24 UTC) Open policy verified for admission: new Google account became active member, MALLOYYO_USER only, no approval, 0 auth errors; dashboards loaded; no state changes. Pending: new-user MCP check; direct admin/map_check refusal check; load with several concurrent testers. Open policy remains temporary.
- (2026-12-15) Repository readiness pass (docs only): README rewritten, MIT LICENSE + DATA_LICENSE.md, assignment file untracked, IDs redacted, manifests added, historical docs marked, history-cleanup proposal written (not applied). Repo stays private. Pending decisions: history cleanup option, noreply author email, open-policy end date, Google OAuth publishing status.
- (2026-12-15) History cleanup (Option B) applied and force-pushed to the PRIVATE repo: assignment file, billing id, test-user id, personal name and machine paths removed; noreply author email; v13 3669520 = 7288faf; rollback tags re-created. Backup bundle and SHA map are kept privately outside the repo. Repo still private; public release awaits explicit approval. Open items: open-policy end date, Google OAuth publishing status, second-scanner run, GitHub secret scanning after going public.
- (2026-12-15) Repository release: new independent repo https://github.com/BroccoliNinja120/maritime-intelligence is PUBLIC (sanitised history, 8 rollback tags). Old repo renamed maritime-intelligence-archive, private, keep forever with the backup. Open: enable secret scanning + push protection (repo settings), open-policy review after evaluation.
- (2026-12-15) GitHub Secret Protection and push protection verified ENABLED by the admin (manual). Repository security and public release phase COMPLETE. v13 frozen; limitations retained (no rate limiting, small VM, temporary open admission policy, OAuth Testing mode). Remaining: real-user evaluation, MCP demo video, final submission materials, open-policy review after evaluation.
