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
for n in ("country_monthly", "disruption_windows", "chokepoint_anomalies", "data_meta"):
    c.execute(f"CREATE VIEW {n} AS SELECT * FROM '{(C/(n+'.parquet')).as_posix()}'")
c.execute(f"CREATE VIEW disruptions AS SELECT * FROM '{(R/'disruptions.parquet').as_posix()}'")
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
 ("country_monthly calls == port_monthly calls", one("select (select sum(portcalls) from country_monthly)-(select sum(portcalls) from port_monthly)"), 0),
 ("country_monthly tonnes == port_monthly tonnes", one("select (select sum(import)+sum(export) from country_monthly)-(select sum(import)+sum(export) from port_monthly)"), 0),
 ("country_monthly ports per month == port_monthly rows", one("select (select sum(n_ports) from country_monthly)-(select count(*) from port_monthly)"), 0),
 ("country_monthly core calls == port core calls", one("select (select sum(portcalls_core) from country_monthly)-(select sum(m.portcalls) from port_monthly m join ports using(portid) where core_port)"), 0),
 ("every port has an ISO3 country", one("select count(*) from ports where ISO3 is null"), 0),
 ("country_monthly: no month differs from port_monthly", one("select count(*) from (select month_start, sum(portcalls) c from country_monthly group by 1) a join (select month_start, sum(portcalls) c from port_monthly group by 1) b using(month_start) where a.c<>b.c"), 0),
 ("windows: unique event-port pairs", one("select count(*)-count(distinct (eventid,portid)) from disruption_windows"), 0),
 ("windows: all pairs are known ports", one("select count(*) from disruption_windows where portid not in (select portid from ports)"), 0),
 ("windows: pairs == raw event-port pairs that are ports", one("select (select count(*) from disruption_windows)-(select count(*) from (select trim(unnest(string_split(affectedports,';'))) p from disruptions where affectedports is not null) where p like 'port%')"), 0),
 ("anomalies: one row per chokepoint-day", one("select (select count(*) from chokepoint_anomalies)-(select count(*) from chokepoint_daily)"), 0),
 ("anomalies: flag values valid", one("select count(*) from chokepoint_anomalies where anomaly is not null and anomaly not in ('high','low')"), 0),
 ("anomalies: no flag without a full 28-day baseline", one("select count(*) from chokepoint_anomalies where anomaly is not null and baseline_days<>28"), 0),
 ("data_meta: single complete row", one("select count(*) from data_meta where port_data_end is null or last_complete_month is null or extracted_utc is null"), 0),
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
