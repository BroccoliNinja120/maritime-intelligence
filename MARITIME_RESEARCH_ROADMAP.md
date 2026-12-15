> **HISTORICAL DOCUMENT.** Written at project start; the Cloud Run, Neon and staged plan it describes was superseded by the Compute Engine VM deployment. It is kept as a record of how the project developed and is not a description of the current system. See README.md for the current architecture and status.

# Maritime Intelligence – findings and roadmap
Dec 13, 2026

## Summary and recommendation

The project is feasible as proposed, with three adjustments: build the core on IMF PortWatch alone, host the Parquet data at a public HTTPS URL rather than inside the model repo, and treat Cloud Run as your own adaptation of Malloyyo's official Docker image, because Malloyyo documents only Vercel, Docker and local deployment.
- Core dataset: IMF PortWatch daily port activity (port calls and estimated import/export tonnes by vessel type), plus its ports reference table and daily chokepoint transits. It covers 2,065 ports, updates weekly, and supports every question in your brief without a cross-source join.
- Secondary dataset (Priority 2): UNCTAD's quarterly Port Liner Shipping Connectivity Index, joined only through a port crosswalk you build and check by hand for the main container ports.
- Comtrade: move to Priority 3. It measures customs value across all transport modes, while PortWatch estimates seaborne weight, so a naive join would compare different things.
- Infrastructure: official Malloyyo Docker image on Cloud Run, free Neon Postgres for Malloyyo's internal records, Google OAuth, secrets in Secret Manager, data as Parquet in a public Cloud Storage bucket read by Malloyyo's built-in DuckDB.
- Biggest technical finding: a published Malloy model cannot read data files from its own repo. Malloyyo sandboxes DuckDB so it reads only remote URLs (https, gs, s3), and publish archives are capped at 32 MB. The data therefore needs its own hosted location from day one.
Cloud Run not being an official path is useful for the assignment: it gives you a genuine "problem solved" story for the technical write-up.

## What the Malloyyo documentation says

Checked against the malloyyo repository at its latest commit (27 Nov 2026, server version 0.2.87). The published CLI on npm is also 0.2.87, the same version you used before.
Topic
What the docs say
What it means for you
Deployment paths
One-click Vercel, Docker self-hosting, or a local dev server (deploy.md)
No Cloud Run guide exists. We adapt the Docker path.
Docker image
Multi-stage node:24 build, about 450 MB, listens on port 3000, runs as non-root, stateless (docker.md)
Suits Cloud Run well. PORT can be overridden.
Required settings
DATABASE_URL, AUTH_SECRET, APP_BASE_URL; Google sign-in needs AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET; APP_ADMIN_EMAILS recommended
The container refuses to start without APP_BASE_URL, so the public URL must be known before the first real deploy.
Database setup
The schema creates and upgrades itself on boot; /api/health returns 503 if a migration fails
No manual migrations. The health endpoint is our deployment checkpoint.
OAuth
Redirect URI must be <APP_BASE_URL>/api/auth/callback/google
Two redirect URIs: one for localhost testing, one for Cloud Run.
MCP endpoint
/mcp, OAuth 2.1, tools list_sources, describe_source, query, open_share_link (architecture.md)
This is the connector URL your testers add in Claude.
Publishing
malloyyo login then malloyyo publish, with a target in malloy-config.json; admin only; API tokens for CI (developing-models.md)
Publishing can later run from GitHub Actions.
Data access
DuckDB is sandboxed: remote https, gs and s3 reads allowed, local files refused, including data files in the model's own repo
Data must live at a URL.
Limits
Publish archive capped at 32 MB
Another reason to keep Parquet out of the repo.
Telemetry
Anonymised usage events on by default; MALLOYYO_TELEMETRY_DISABLED=1 turns them off
Mention this choice in the write-up.

## Dataset evaluation

PortWatch is the only source that answers your core questions at port level and weekly frequency, so it should carry the platform on its own.
Source
Grain
Coverage and updates
Access
Role
PortWatch daily port activity
Port × day: port calls and estimated import/export tonnes, split into container, dry bulk, general cargo, Ro-Ro and tanker
2,065 ports; daily series since 2019; updated weekly on Tuesdays
CSV download and ArcGIS REST API (paged queries)
Core
PortWatch ports reference
One row per port: name, country, ISO3, coordinates, vessel counts, top industries
Same ports
Same
Core (map, regions)
PortWatch chokepoints
Chokepoint × day: transit calls and estimated transit tonnes
28 chokepoints, weekly updates
Same
Core (risk page)
PortWatch disruptions
Natural-disaster and other events, intersected with ports
Event-based
Same
Priority 2
UNCTAD port LSCI
Port × quarter, container shipping only
Over 1,300 ports; country LSCI covers 187 economies; published mid-March, June, September and November
UNCTADstat download
Priority 2
UN Comtrade
Reporter × partner × commodity × period, customs value in USD, all transport modes
Annual and monthly
Free account and API key; daily call and record limits apply
Priority 3

## Data-quality points to design around

- Estimates, not counts of cargo. PortWatch trade figures are modelled tonnes from ship signals and draught, not customs data. Label them "estimated" throughout the model and dashboards.
- Frequent revisions. The update log shows methodology or coverage revisions in February, April, July, August and November 2026. Each refresh should store the download date, and comparisons should use the latest full series rather than appending weeks.
- A growing port list. Ports were added in 2024, 2025 and 2026. Totals for "global" or "regional" activity must use a fixed set of ports, or growth will appear that is only new coverage.
- Port calls are not congestion. The data shows ships arriving, not waiting times or queues. A fall in calls can mean disruption, a holiday, rerouting or a data gap. The model should describe changes, not causes.
- Joins need a crosswalk. PortWatch uses its own port IDs (port123); UNCTAD uses its own port names and codes. Country-level joins through ISO3 codes are likely to work but must be checked for territories and special cases. Port-level joins need a hand-checked table for the ports you include.
- Size. About 2,000 ports over roughly 2,900 days gives several million daily rows. Pre-aggregated weekly and monthly tables keep queries fast on Cloud Run.

## Recommended architecture

Your proposed flow holds, with one change: the Parquet files sit in a public bucket that Malloyyo reads over HTTPS, instead of travelling with the model.
Claude, the browser and the publish command all reach the same Cloud Run service; only Postgres holds state, so the container can be rebuilt or redeployed freely. GitHub Pages becomes optional, because Malloyyo serves dashboards from the same model.

## Costs, limitations and risks

The whole stack can plausibly run inside free tiers for a class project, but a billing account is still required, so a budget alert comes first. Prices below are from general knowledge, not checked this session: we verify each on Google's and Neon's pricing pages before creating anything.
Component
Expected cost
Watch out for
Cloud Run (scale to zero)
Free tier likely covers demo traffic
Cold starts of several seconds with a 450 MB image. Keeping one instance always on costs money: your call.
Artifact Registry
Small free storage allowance
Old images pile up; keep only the latest few.
Cloud Build
Free build minutes each month
Lets you build without Docker Desktop on Windows.
Cloud Storage (Parquet)
A few hundred MB, likely within free storage
A public bucket exposes only open data; same region as Cloud Run.
Secret Manager
Small free allowance of secret versions
Four or five secrets in total.
Neon Postgres
Free plan
Database sleeps when idle; first request is slower.
Cloud SQL (alternative)
Monthly charge even when idle
Not recommended unless Dr. Olsen requires it.

## Technical risks

1.  Cloud Run is not an official path. Mitigation: run the same container locally first, pin Malloyyo to a specific commit, and document every setting.
2.  APP_BASE_URL before first start. Mitigation: Cloud Run URLs follow a predictable pattern; we confirm it in the console before the first real deploy, or map a custom domain.
3.  DuckDB memory inside Cloud Run. Mitigation: query pre-aggregated Parquet, start at 2 GiB memory and adjust after load tests.
4.  Testers cannot sign in. A Google OAuth app in "Testing" mode only admits listed test users, and Malloyyo also needs them granted access to the dataset (roles-and-access.md). Mitigation: list testers in both places before the session.
5.  Testers' Claude plans. Not verified: whether each tester's Claude plan lets them add a custom remote connector. Check before booking sessions.
6.  PortWatch API changes. The older Daily_Trade_Data service URL used in public tutorials no longer responds, so the current API address must be taken from the dataset's own API page.
7.  Misleading analysis. Mitigation: fixed port sets for totals, seasonal baselines, and model descriptions that tell Claude what the measures do and do not mean.

## Recommended scope

Priority 1 covers every assignment requirement on one dataset; Priorities 2 and 3 add portfolio value only once the connector works end to end.

### Priority 1: assignment requirements

- PortWatch daily port activity from 2019, the ports reference table and chokepoint transits, aggregated to weekly and monthly Parquet.
- A Malloy model with sources for ports, port activity and chokepoints; dimensions for port, country, region and vessel type; measures for port calls, estimated import and export tonnes, year-on-year change and change against a same-period baseline.
- Malloyyo on Cloud Run, Neon Postgres, Google OAuth, a working /mcp connector.
- 10 to 12 benchmark questions with answers computed independently in DuckDB SQL.
- Two or three testers, a screen recording, the demo video and both write-ups.

### Priority 2: portfolio depth

- UNCTAD port and country LSCI through a checked crosswalk.
- A weekly GitHub Actions refresh after PortWatch's Tuesday update: download, validate, write Parquet, upload to the bucket.
- Dashboards served by Malloyyo itself (it has dashboard support, including composite dashboards and a GitHub Pages export), so the web views and Claude answers use the same model.
- A port map and the disruptions overlay.

### Priority 3: advanced features

- Anomaly flags against a seasonal baseline, checked against known events before being shown.
- Comtrade country-level comparisons, clearly labelled as value across all modes.
- Forecasting, only with a holdout test, as in your flight project.

## Development roadmap

Eleven stages, each ending in a checkpoint we verify from real output before moving on. Dates depend on your deadline, which is the first question for Dr. Olsen.
Stage
Goal
Deliverables
Depends on
Checkpoint
0. Setup
New project folder and repo, tools confirmed
maritime-intelligence repo, .gitignore, README stub; installed versions of Node, Python, Malloyyo CLI and gcloud recorded
Nothing
Versions printed and noted; no secrets tracked by Git
1. Data discovery
Know the real schema
Sample pulls from the current PortWatch API; data dictionary; profile of nulls, date range and port counts
0
Dictionary matches actual columns; a known disruption is visible in the data
2. Pipeline
Repeatable extraction
Python download with paging; DuckDB transforms; weekly and monthly Parquet; validation script
1
Vessel-type parts sum to totals; no duplicate port-days; row counts logged
3. Malloy model (local)
Trustworthy semantic layer
Sources, joins, measures, views and descriptions; benchmark questions with SQL answers
2
Every benchmark answer matches the SQL answer
4. Data hosting
Model reads data from a URL
Public bucket (or GitHub Release) with Parquet; model updated to HTTPS paths
3, GCP project
Local queries return the same numbers from the remote files
5. Local Malloyyo
Rehearse the server before the cloud
Neon database, OAuth client with localhost redirect, local server running
4
Sign-in works; model publishes; /api/health is healthy
6. Cloud Run
Hosted server
Image built from a pinned Malloyyo commit with Cloud Build; secrets in Secret Manager; service deployed; production redirect URI
5, your cost approval
Public /api/health is healthy; admin sign-in works
7. Publish and MCP
Connector working in Claude
malloyyo publish to production; connector added in Claude
6
Benchmark questions answered in Claude with matching numbers
8. User testing
Evidence of real use
Testers added to OAuth and Malloyyo access; observed sessions; screen recording; feedback log
7
Two or three completed sessions; issues logged and fixed
9. Priority 2 features
Portfolio depth
LSCI crosswalk; GitHub Actions refresh; dashboards and map
7
Crosswalk checked by hand; a scheduled refresh runs and the numbers update
10. Submission
Final package
Architecture write-up, problem-solved write-up, career reflection, 2–4 minute demo video
8

## Checklist against the assignment brief


## Questions for Dr. Olsen

1.  What is the final deadline, and are there interim check-ins?
2.  Malloyyo documents Vercel and Docker but not Cloud Run. Is a self-adapted Cloud Run deployment of the official image acceptable, and is Vercel an acceptable fallback if Cloud Run blocks progress?
3.  Does free Neon Postgres satisfy "configure PostgreSQL", or does it need to be Cloud SQL?
4.  Are Google Cloud education credits available for the class?
5.  Is a public Cloud Storage bucket acceptable for the data, or do you expect BigQuery or MotherDuck?
6.  Who can be testers, and do they need consent forms for the recording? Which Claude plans will they use?
7.  How long must the server stay live after grading?
8.  Is modelled data such as PortWatch's estimated tonnes acceptable, given it is not official customs data?
9.  How much credit goes to Option 2 and 3 features compared with the core requirements?
10.  Is there a class convention for instance names, or a Malloyyo version to pin?

## Verified and still to verify

Verified this session: Malloyyo deployment, Docker, architecture and model-development docs and the DuckDB sandbox and archive-limit code; PortWatch's dataset list, update schedule, port and chokepoint counts and 2024–2026 revision log; UNCTAD LSCI coverage and release timing; Comtrade access tiers (secondary sources disagree on exact limits).
Still to verify in Stage 1 or before provisioning: PortWatch's current API address and exact column names (taken here from a World Bank tutorial and OpenBB documentation); PortWatch's licence terms page; UNCTAD's port identifiers; every Google Cloud and Neon price; how Cloud Run handles the 450 MB image's cold start; testers' Claude plan support for custom connectors.

## Sources

- Malloyyo repository and its deploy, Docker and architecture docs
- IMF PortWatch: Data & Methodology
- World Bank: PortWatch port calls trends monitor
- OpenBB: port volume fields
- UNCTADstat: port connectivity insights
- UNCTAD: LSCI review
- UN Comtrade: subscription tiers
