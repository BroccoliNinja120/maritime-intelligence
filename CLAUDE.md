# CLAUDE.md – Maritime Intelligence

Gonzaga MSBA final project (Dr. Olsen), Option 1 + selected Option 2/3 features.
Goal: Malloyyo server on a Google Compute Engine VM (Docker Compose; earlier Cloud Run plan superseded), serving a Malloy model over IMF PortWatch data, usable from Claude via MCP connector (`/mcp`) and dashboards.

## Constraints
- Windows 11, PowerShell, VS Code. Workspace: the repository root
- Do NOT modify the sibling folder flight-dashboard.
- Repo is PRIVATE until a pre-submission security review; then public.
- Ask approval before: destructive ops, cloud provisioning, paid resources, public deployment.
- Never print, commit or paste secrets (DB URLs, OAuth secrets, AUTH_SECRET). Use env vars / Secret Manager.
- Data (Parquet) is never committed; it is hosted at an https/gs URL (Malloyyo sandbox reads only remote URLs; publish archive cap 32 MB).

## Working style
- MVP end-to-end with sample data first; then full pipeline. Refresh automation, UNCTAD, advanced analytics come after core works.
- Verify real command output/files. Concise responses; no re-printing files.
- PortWatch figures are modelled estimates: label "estimated". Use fixed port sets for global totals. Describe changes, not causes.
- Pin Malloyyo to a specific version/commit (CLI 0.2.87 at start).

## Persistent files
CLAUDE.md (this), PROJECT_STATE.md (~1 screen), DECISIONS.md, README.md. Update at milestones.
Reference: ASSIGNMENT_REQUIREMENTS.md (local only, not in the repository), MARITIME_RESEARCH_ROADMAP.md (historical).
