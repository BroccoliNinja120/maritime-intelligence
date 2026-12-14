"""Write malloy-config.json (remote, committed) or malloy-config-local.json (local, gitignored).
Usage: python -P scripts/make_config.py --remote https://storage.googleapis.com/BUCKET/maritime
       python -P scripts/make_config.py --local          (uses data/curated)
Tables are exposed as views so the model never contains paths or URLs.
"""
import argparse, json
from pathlib import Path
TABLES = ["ports", "chokepoints", "disruptions", "port_monthly", "port_weekly",
          "chokepoint_monthly", "chokepoint_weekly", "chokepoint_daily",
          "data_meta", "country_monthly", "disruption_windows", "chokepoint_anomalies"]
a = argparse.ArgumentParser(); g = a.add_mutually_exclusive_group(required=True)
g.add_argument("--remote"); g.add_argument("--local", action="store_true"); a = a.parse_args()
root = Path(__file__).resolve().parent.parent
base = (root / "data/curated").as_posix() if a.local else a.remote.rstrip("/")
sql = " ".join(f"CREATE OR REPLACE VIEW {t} AS SELECT * FROM read_parquet('{base}/{t}.parquet');" for t in TABLES)
cfg = {"includeDefaultConnections": False, "connections": {"duckdb": {"is": "duckdb", "setupSQL": sql}}}
if not a.local:  # publish target (no secrets)
    cfg["malloyyo"] = {"targets": {"prod": {"url": "https://maritime-intelligence.duckdns.org",
                                            "dataset": "maritime", "repo": "BroccoliNinja120/maritime-intelligence"}}}
out = root / ("malloy-config-local.json" if a.local else "malloy-config.json")
out.write_text(json.dumps(cfg, indent=2) + "\n"); print("wrote", out.name)
