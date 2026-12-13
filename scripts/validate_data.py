"""Validate raw/curated PortWatch data. Exit 1 on any failure.
Usage: python -P scripts/validate_data.py [--raw data/raw] [--cur data/curated]
"""
import argparse, json, sys
from pathlib import Path
import duckdb

a = argparse.ArgumentParser(); a.add_argument("--raw", default="data/raw"); a.add_argument("--cur", default="data/curated")
a = a.parse_args(); R, C = Path(a.raw), Path(a.cur)
c = duckdb.connect()
for n in ("port_daily", "chokepoint_daily", "ports", "chokepoints"):
    c.execute(f"CREATE VIEW {n} AS SELECT * FROM '{(C/(n+'.parquet')).as_posix()}'")
for n in ("port_weekly", "port_monthly", "chokepoint_weekly", "chokepoint_monthly"):
    c.execute(f"CREATE VIEW {n} AS SELECT * FROM '{(C/(n+'.parquet')).as_posix()}'")
one = lambda s: c.sql(s).fetchall()[0][0]
man = json.loads((R / "manifest.json").read_text())["layers"]
T = lambda p, v: "".join(f"{p}_{x}+" for x in v)[:-1]
VT = ["container", "dry_bulk", "general_cargo", "roro", "tanker"]
checks = [
 ("raw rows == manifest (port_daily)", one("select count(*) from port_daily"), man["port_daily"]["rows"]),
 ("raw rows == manifest (chokepoint_daily)", one("select count(*) from chokepoint_daily"), man["chokepoint_daily"]["rows"]),
 ("no duplicate port-days", one("select count(*)-count(distinct (portid,date)) from port_daily"), 0),
 ("no duplicate chokepoint-days", one("select count(*)-count(distinct (portid,date)) from chokepoint_daily"), 0),
 ("daily portids all in ports", one("select count(distinct portid) from port_daily where portid not in (select portid from ports)"), 0),
 ("choke ids all in chokepoints", one("select count(distinct portid) from chokepoint_daily where portid not in (select portid from chokepoints)"), 0),
 ("no nulls in measures", one("select count(*)-count(portcalls)+count(*)-count(import)+count(*)-count(export) from port_daily"), 0),
 ("no negatives", one("select count(*) from port_daily where portcalls<0 or import<0 or export<0"), 0),
 ("calls: vessel types sum to total", one(f"select count(*) from port_daily where {T('portcalls',VT)}<>portcalls"), 0),
 ("import parts within 10 t of total", one(f"select count(*) from port_daily where abs({T('import',VT)}-import)>10"), 0),
 ("export parts within 10 t of total", one(f"select count(*) from port_daily where abs({T('export',VT)}-export)>10"), 0),
 ("weekly calls == daily calls", one("select (select sum(portcalls) from port_weekly)-(select sum(portcalls) from port_daily)"), 0),
 ("monthly calls == daily calls", one("select (select sum(portcalls) from port_monthly)-(select sum(portcalls) from port_daily)"), 0),
 ("monthly import == daily import", one("select (select sum(import) from port_monthly)-(select sum(import) from port_daily)"), 0),
 ("choke monthly transits == daily", one("select (select sum(n_total) from chokepoint_monthly)-(select sum(n_total) from chokepoint_daily)"), 0),
 ("ports table unique portid", one("select count(*)-count(distinct portid) from ports"), 0),
 ("no date gaps per port (days == span)", one("select count(*) from (select portid, count(*) n, max(date)-min(date)+1 s from port_daily group by 1) where n<>s"), 0),
]
bad = 0
for name, got, exp in checks:
    ok = got == exp; bad += not ok
    print(("PASS" if ok else "FAIL"), name, "" if ok else f"(got {got}, expected {exp})")
print("info:", one("select min(date)||' -> '||max(date) from port_daily"), "|",
      one("select count(distinct portid) from port_daily"), "ports |",
      one("select count(*) from ports where core_port"), "core ports |",
      one("select count(*) from port_weekly where not is_complete"), "partial weeks")
sys.exit(1 if bad else 0)
