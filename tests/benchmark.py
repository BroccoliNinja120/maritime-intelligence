"""Benchmark: Malloy model answers vs independent DuckDB SQL on RAW daily data (data/raw).
Usage: python -P tests/benchmark.py     (needs data/raw + data/curated; exit 1 on any mismatch)
SQL never touches the curated weekly/monthly tables, so it also checks the aggregation pipeline.
"""
import json, subprocess, sys, math
from pathlib import Path
import duckdb

ROOT = Path(__file__).resolve().parent.parent
R = (ROOT / "data/raw").as_posix()
MODEL = "datasets/maritime/index.malloy"
db = duckdb.connect()
db.execute(f"""CREATE VIEW pd AS SELECT * FROM '{R}/port_daily.parquet';
CREATE VIEW cd AS SELECT * FROM '{R}/chokepoint_daily.parquet';
CREATE VIEW ports AS SELECT * FROM '{R}/ports.parquet';
CREATE VIEW chokes AS SELECT * FROM '{R}/chokepoints.parquet';
CREATE VIEW dis AS SELECT * FROM '{R}/disruptions.parquet';
CREATE VIEW core AS SELECT portid FROM pd GROUP BY portid HAVING min(date) FILTER (portcalls > 0) <= DATE '2019-03-31';
""")

def malloy(q):
    r = subprocess.run(["node", "scripts/malloy_run.cjs", MODEL, q], cwd=ROOT, capture_output=True, text=True, timeout=300)
    if r.returncode: raise RuntimeError(r.stderr.strip()[:400])
    return json.loads(r.stdout)

def close(a, b):
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
    return str(a)[:10] == str(b)[:10] if a is not None and b is not None else a == b

# (name, malloy query, sql, key columns count)  rows compared in order after both sorted by the stated query order
Q = [
 ("Q01 total calls 2024 (all ports)",
  "run: port_activity -> { where: is_complete and period_year = 2024  aggregate: calls }",
  "select sum(portcalls) from pd where year=2024"),
 ("Q02 Rotterdam est import tonnes 2024",
  "run: port_activity -> { where: is_complete and period_year = 2024 and port_name = 'Rotterdam'  aggregate: est_import_tonnes }",
  "select sum(import) from pd where year=2024 and portname='Rotterdam'"),
 ("Q03 top 5 ports by est trade tonnes 2024",
  "run: port_activity -> { where: is_complete and period_year = 2024  group_by: port_name  aggregate: est_trade_tonnes  order_by: est_trade_tonnes desc  limit: 5 }",
  "select portname, sum(import)+sum(export) t from pd where year=2024 group by 1 order by t desc limit 5"),
 ("Q04 top 5 countries by calls 2023",
  "run: port_activity -> { where: is_complete and period_year = 2023  group_by: country  aggregate: calls  order_by: calls desc  limit: 5 }",
  "select country, sum(portcalls) c from pd where year=2023 group by 1 order by c desc limit 5"),
 ("Q05 core-port annual calls 2022-2024",
  "run: port_activity -> annual_core -> { where: period_year >= 2022 and period_year <= 2024  select: period_year, calls_core  order_by: period_year }",
  "select year, sum(portcalls) from pd where portid in (select portid from core) and year between 2022 and 2024 group by 1 order by 1"),
 ("Q06 core-port YoY Mar 2025 (monthly_trend_core)",
  "run: port_activity -> monthly_trend_core -> { where: period_start = @2025-03-01  select: period_start, calls_core, calls_yoy_pct }",
  "with m as (select date_trunc('month',date) mo, sum(portcalls) c from pd where portid in (select portid from core) group by 1) "
  "select a.mo, a.c, a.c*1.0/b.c-1 from m a join m b on b.mo=a.mo-interval 1 year where a.mo=DATE '2025-03-01'"),
 ("Q07 Europe core calls by month, 2025 H1 w/ YoY",
  "run: port_activity -> region_trend -> { where: region = 'Europe' and period_start >= @2025-01-01 and period_start <= @2025-06-01  select: period_start, calls_core, calls_yoy_pct  order_by: period_start }",
  "with m as (select date_trunc('month',date) mo, sum(portcalls) c from pd join ports using(portid) where continent='Europe' and portid in (select portid from core) group by 1) "
  "select a.mo, a.c, a.c*1.0/b.c-1 from m a join m b on b.mo=a.mo-interval 1 year where a.mo between DATE '2025-01-01' and DATE '2025-06-01' order by 1"),
 ("Q08 Singapore container calls 2024 (vessel source)",
  "run: port_activity_vessel -> { where: is_complete and period_year = 2024 and port_name = 'Singapore' and vessel_type = 'container'  aggregate: calls_by_type }",
  "select sum(portcalls_container) from pd where year=2024 and portname='Singapore'"),
 ("Q09 est export tonnes by vessel type 2024 (core ports)",
  "run: port_activity_vessel -> tonnes_by_type_year -> { where: period_year = 2024  select: vessel_type, est_export_tonnes  order_by: vessel_type }",
  "select t, sum(v) from (select 'container' t, export_container v, portid, year from pd union all select 'dry_bulk', export_dry_bulk, portid, year from pd "
  "union all select 'general_cargo', export_general_cargo, portid, year from pd union all select 'roro', export_roro, portid, year from pd "
  "union all select 'tanker', export_tanker, portid, year from pd) where year=2024 and portid in (select portid from core) group by 1 order by 1"),
 ("Q10 Suez transits Jan 2023 vs Jan 2024 (+YoY)",
  "run: chokepoint_activity -> monthly_transits -> { where: chokepoint_name = 'Suez Canal' and period_start >= @2023-01-01 and period_start <= @2024-01-01 and month(period_start) = 1  select: period_start, transits }",
  "select date_trunc('month',date), sum(n_total) from cd join chokes k using(portid) where k.portname='Suez Canal' and month=1 and year in (2023,2024) group by 1 order by 1"),
 ("Q11 busiest 3 chokepoints by transits 2025",
  "run: chokepoint_activity -> { where: is_complete and period_start >= @2025-01-01 and period_start <= @2025-12-01  group_by: chokepoint_name  aggregate: transits  order_by: transits desc  limit: 3 }",
  "select k.portname, sum(n_total) t from cd join chokes k using(portid) where year=2025 group by 1 order by t desc limit 3"),
 ("Q12 weekly calls, week of 2026-11-23 (complete)",
  "run: port_activity_weekly -> { where: is_complete and period_start = @2026-11-23  aggregate: calls }",
  "select sum(portcalls) from pd where date between DATE '2026-11-23' and DATE '2026-11-29'"),
 ("Q13 events by type",
  "run: disruptions -> { group_by: event_type  aggregate: event_count  order_by: event_count desc, event_type }",
  "select case eventtype when 'TC' then 'Tropical cyclone' when 'EQ' then 'Earthquake' when 'FL' then 'Flood' when 'WF' then 'Wildfire' when 'DR' then 'Drought' when 'VO' then 'Volcano' else 'Other' end t, count(*) c from dis group by 1 order by c desc, t"),
 ("Q14 distinct ports hit by tropical cyclones",
  "run: disruption_ports -> { where: event_type = 'Tropical cyclone'  aggregate: affected_ports }",
  "select count(distinct trim(p)) from (select unnest(string_split(affectedports,';')) p from dis where eventtype='TC' and affectedports is not null)"),
 ("Q15 no fan-out: model calls == raw calls (all ports, all months incl. partial)",
  "run: port_activity -> { aggregate: calls }",
  "select sum(portcalls) from pd"),
 ("Q16 port count",
  "run: ports -> { aggregate: port_count }", "select count(*) from ports"),
 ("Q17 trend excludes partial month: last month of monthly_trend",
  "run: port_activity -> monthly_trend -> { select: period_start  order_by: period_start desc  limit: 1 }",
  "select DATE '2026-11-01'"),
 ("Q18 tanker core calls YoY Jan 2025 (vessel_trend partitions by type)",
  "run: port_activity_vessel -> vessel_trend -> { where: vessel_type = 'tanker' and period_start = @2025-01-01  select: period_start, calls_by_type, calls_yoy_pct }",
  "with m as (select date_trunc('month',date) mo, sum(portcalls_tanker) c from pd where portid in (select portid from core) group by 1) "
  "select a.mo, a.c, a.c*1.0/b.c-1 from m a join m b on b.mo=a.mo-interval 1 year where a.mo=DATE '2025-01-01'"),
]

def rows(res): return [list(r.values()) for r in res]
bad = 0
for name, mq, sql in Q:
    try:
        m = rows(malloy(mq)); s = [list(r) for r in db.sql(sql).fetchall()]
        ok = len(m) == len(s) and all(len(a) == len(b) and all(close(x, y) for x, y in zip(a, b)) for a, b in zip(m, s))
    except Exception as e:
        ok, m, s = False, f"ERR {e}", None
    bad += not ok
    print("PASS" if ok else "FAIL", name)
    if not ok: print("   malloy:", str(m)[:300], "\n   sql:   ", str(s)[:300])
print(f"{len(Q)-bad}/{len(Q)} passed"); sys.exit(1 if bad else 0)
