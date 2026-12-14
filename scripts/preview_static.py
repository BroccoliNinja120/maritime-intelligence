"""Build a static bundle of the dashboards against LOCAL Parquet for browser testing (no cloud, no network).
Usage: python -P scripts/preview_static.py [--out DIR] [--port 4175]; then open http://localhost:PORT/<dashboard>.html.
The bundle ignores connection setupSQL, so a temp copy of the model gets table references rewritten to the served files."""
import argparse, re, shutil, subprocess, sys
from pathlib import Path
TABLES = ["ports", "chokepoints", "disruptions", "port_monthly", "port_weekly", "chokepoint_monthly", "chokepoint_weekly", "chokepoint_daily",
          "data_meta", "country_monthly", "disruption_windows", "chokepoint_anomalies"]
a = argparse.ArgumentParser(); a.add_argument("--out", default=None); a.add_argument("--port", type=int, default=4175); a.add_argument("--stop", action="store_true"); a = a.parse_args()
root = Path(__file__).resolve().parent.parent
tmp = Path(a.out) if a.out else Path(__import__("tempfile").gettempdir()) / "mi_preview"
pidf = tmp / "server.pid"
if a.stop:
    if pidf.exists():
        import os, signal; os.kill(int(pidf.read_text()), signal.SIGTERM); print("stopped server", pidf.read_text())
    sys.exit(0)
if pidf.exists():
    try:
        import os, signal; os.kill(int(pidf.read_text()), signal.SIGTERM)
    except Exception: pass
shutil.rmtree(tmp, ignore_errors=True); work = tmp / "src"; (tmp / "site").mkdir(parents=True)
shutil.copytree(root / "datasets/maritime", work)
shutil.copy(root / "malloy-config.json", work / "malloy-config.json")
base = f"http://localhost:{a.port}/data/"
m = (work / "model.malloy").read_text(encoding="utf8")
m = re.sub(r"duckdb\.table\('(\w+)'\)", lambda x: f"duckdb.table('{base}{x.group(1)}.parquet')", m)
m = re.sub(r"\bFROM (" + "|".join(TABLES) + r")\b", lambda x: f"FROM read_parquet('{base}{x.group(1)}.parquet')", m)
(work / "model.malloy").write_text(m, encoding="utf8")
(tmp / "site" / "data").mkdir()
for t in TABLES: shutil.copy(root / f"data/curated/{t}.parquet", tmp / "site" / "data" / f"{t}.parquet")
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(a.port), "--bind", "127.0.0.1"], cwd=tmp / "site", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
pidf.write_text(str(srv.pid)); import time; time.sleep(2)
r = subprocess.run(["malloyyo", "dashboard", "bundle", "--out", str(tmp / "site"), "--no-serve", "--title", "Preview"], cwd=work, capture_output=True, text=True, shell=True, timeout=300)
print((r.stdout + r.stderr)[-700:])
print(f"serving http://localhost:{a.port}/  (pid {srv.pid}; stop with --stop)")
