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
    r = subprocess.run(["node", "scripts/malloy_run.cjs", MODEL, q], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", timeout=300)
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
  "run: chokepoint_activity -> monthly_transits -> { where: chokepoint_name = 'Suez Canal' and period_start >= @2023-01-01 and period_start <= @2024-01-01 and month(period_start) = 1  select: period_start, transits  order_by: period_start }",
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

 # ---- Phase 1: country aggregation, baselines, anomalies, event windows, freshness (SQL written independently on RAW data)
 ("Q19 country_activity total calls == raw total (no double counting)",
  "run: country_activity -> { aggregate: calls }", "select sum(portcalls) from pd"),
 ("Q20 top 5 countries by calls 2024 (country_activity)",
  "run: country_activity -> { where: is_complete and period_year = 2024  group_by: country  aggregate: calls  order_by: calls desc  limit: 5 }",
  "select p.country, sum(d.portcalls) c from pd d join ports p using(portid) where d.year=2024 group by 1 order by c desc limit 5"),
 ("Q21 country est trade tonnes 2024, top 3 (country_activity)",
  "run: country_activity -> { where: is_complete and period_year = 2024  group_by: country  aggregate: est_trade_tonnes  order_by: est_trade_tonnes desc  limit: 3 }",
  "select p.country, sum(d.import)+sum(d.export) t from pd d join ports p using(portid) where d.year=2024 group by 1 order by t desc limit 3"),
 ("Q22 ports_in_country Japan, Jan 2024",
  "run: country_activity -> { where: country = 'Japan' and period_start = @2024-01-01  aggregate: ports_in_country }",
  "select count(*) from ports where country='Japan'"),
 ("Q23 China core-port calls YoY, Jun 2025 (country_trend)",
  "run: country_views -> country_trend -> { where: country = 'China' and period_start = @2025-06-01  select: period_start, calls_core, calls_yoy_pct }",
  "with m as (select date_trunc('month',d.date) mo, sum(d.portcalls) c from pd d join ports p using(portid) where p.country='China' and d.portid in (select portid from core) group by 1) "
  "select a.mo, a.c, a.c*1.0/b.c-1 from m a join m b on b.mo=a.mo-interval 1 year where a.mo=DATE '2025-06-01'"),
 ("Q24 country calls by vessel type, Germany 2024 tankers",
  "run: country_activity -> { where: is_complete and period_year = 2024 and country = 'Germany'  aggregate: calls_tanker }",
  "select sum(d.portcalls_tanker) from pd d join ports p using(portid) where d.year=2024 and p.country='Germany'"),
 ("Q25 index vs 2019 average, Jun 2025 (core ports)",
  "run: port_baseline -> index_vs_2019_core -> { where: period_start = @2025-06-01  select: period_start, calls_core, index_2019 }",
  "select date '2025-06-01', (select sum(portcalls) from pd where portid in (select portid from core) and date_trunc('month',date)=DATE '2025-06-01'), "
  "(select sum(portcalls) from pd where portid in (select portid from core) and year=2025 and month=6) * 100.0 / (select sum(portcalls)/12.0 from pd where portid in (select portid from core) and year=2019)"),
 ("Q26 Suez 7-day average transits, 2026-12-06 (per-chokepoint, filter in later stage)",
  "run: chokepoint_daily_trend -> transits_with_avg7 -> { where: chokepoint_name = 'Suez Canal' and period_start = @2026-12-06  select: period_start, transits, transits_avg7 }",
  "select date '2026-12-06', (select n_total from cd join chokes k using(portid) where k.portname='Suez Canal' and date=DATE '2026-12-06'), "
  "(select sum(n_total)/7.0 from cd join chokes k using(portid) where k.portname='Suez Canal' and date between DATE '2026-11-30' and DATE '2026-12-06')"),
 ("Q27 anomaly days 2024 (high/low), self-join recomputation",
  "run: chokepoint_anomalies -> { where: anomaly_year = 2024  aggregate: high_days, low_days, testable_days }",
  "with s as (select a.portid, a.date, a.n_total x, avg(b.n_total) mu, stddev_samp(b.n_total) sd, count(*) n from cd a join cd b on a.portid=b.portid and b.date between a.date - 28 and a.date - 1 "
  "where a.year=2024 group by a.portid, a.date, a.n_total), z as (select *, (x-mu)/greatest(sd,1.0) z from s where n=28) "
  "select count(*) filter (abs(z)>=3 and abs(x-mu)>=greatest(3,0.2*mu) and z>0), count(*) filter (abs(z)>=3 and abs(x-mu)>=greatest(3,0.2*mu) and z<0), count(*) from z"),
 ("Q28 event-port pairs and events with windows (ports only)",
  "run: disruption_windows -> { aggregate: event_port_pairs, events }",
  "with e as (select eventid, trim(unnest(string_split(affectedports,';'))) p from dis where affectedports is not null) "
  "select count(*), count(distinct eventid) from e where p in (select portid from ports)"),
 ("Q29 event vs prior-year rate (comparable pairs only)",
  "run: disruption_windows -> { aggregate: event_vs_prior_year }",
  "with e as (select eventid, trim(unnest(string_split(affectedports,';'))) p, fromdate f, todate t from dis where affectedports is not null), "
  "x as (select e.eventid, e.p, e.f, e.t, "
  "(select sum(portcalls) from pd where portid=e.p and date between e.f and e.t) ev, (select count(*) from pd where portid=e.p and date between e.f and e.t) evd, "
  "(select sum(portcalls) from pd where portid=e.p and date between e.f - interval 1 year and e.t - interval 1 year) py, "
  "(select count(*) from pd where portid=e.p and date between e.f - interval 1 year and e.t - interval 1 year) pyd from e where e.p in (select portid from ports)) "
  "select (sum(ev)*1.0/sum(evd)) / (sum(py)*1.0/sum(pyd)) - 1 from x where pyd = evd"),
 ("Q30 event vs 28-day-before rate (comparable pairs only)",
  "run: disruption_windows -> { aggregate: event_vs_pre28 }",
  "with e as (select eventid, trim(unnest(string_split(affectedports,';'))) p, fromdate f, todate t from dis where affectedports is not null), "
  "x as (select e.p, (select sum(portcalls) from pd where portid=e.p and date between e.f and e.t) ev, (select count(*) from pd where portid=e.p and date between e.f and e.t) evd, "
  "(select sum(portcalls) from pd where portid=e.p and date between e.f - 28 and e.f - 1) pre, "
  "(select count(*) from pd where portid=e.p and date between e.f - 28 and e.f - 1) pred from e where e.p in (select portid from ports)) "
  "select (sum(ev)*1.0/sum(evd)) / (sum(pre)*1.0/sum(pred)) - 1 from x where pred = 28"),
 ("Q31 data freshness: data end, last complete month, last complete week",
  "run: data_meta -> { select: port_data_end, last_complete_month, last_complete_week, chokepoint_data_end }",
  "select max(date), (select max(date_trunc('month',date)::date) from pd where date_trunc('month',date)::date + interval 1 month - interval 1 day <= (select max(date) from pd)), "
  "(select max(date_trunc('week',date)::date) from pd where date_trunc('week',date)::date + 6 <= (select max(date) from pd)), (select max(date) from cd) from pd"),
 ("Q32 disruption_ports counts ports only (chokepoint ids excluded)",
  "run: disruption_ports -> { aggregate: affected_ports }",
  "select count(distinct p) from (select trim(unnest(string_split(affectedports,';'))) p from dis where affectedports is not null) where p like 'port%'"),
 ("Q33 disruption_chokepoints distinct chokepoints",
  "run: disruption_chokepoints -> { aggregate: affected_chokepoints }",
  "select count(distinct p) from (select trim(unnest(string_split(affectedports,';'))) p from dis where affectedports is not null) where p like 'chokepoint%'"),
 # ---- Phase 2: grouped YoY (no cross-group leakage) and the exact queries used by dashboards
 ("Q34 YoY by region, Nov 2026, ALL regions at once (region_trend)",
  "run: port_activity -> region_trend -> { where: period_start = @2026-11-01  select: region, calls_core, calls_yoy_pct  order_by: region }",
  "with m as (select p.continent r, date_trunc('month',d.date) mo, sum(d.portcalls) c from pd d join ports p using(portid) where d.portid in (select portid from core) group by 1,2) "
  "select a.r, a.c, a.c*1.0/b.c-1 from m a join m b on b.r=a.r and b.mo=a.mo-interval 1 year where a.mo=DATE '2026-11-01' order by 1"),
 ("Q35 YoY by vessel type, Jan 2025, ALL types at once (vessel_trend)",
  "run: port_activity_vessel -> vessel_trend -> { where: period_start = @2025-01-01  select: vessel_type, calls_by_type, calls_yoy_pct  order_by: vessel_type }",
  "with m as (select 'container' t, date_trunc('month',date) mo, sum(portcalls_container) c from pd where portid in (select portid from core) group by 2 "
  "union all select 'dry_bulk', date_trunc('month',date), sum(portcalls_dry_bulk) from pd where portid in (select portid from core) group by 2 "
  "union all select 'general_cargo', date_trunc('month',date), sum(portcalls_general_cargo) from pd where portid in (select portid from core) group by 2 "
  "union all select 'roro', date_trunc('month',date), sum(portcalls_roro) from pd where portid in (select portid from core) group by 2 "
  "union all select 'tanker', date_trunc('month',date), sum(portcalls_tanker) from pd where portid in (select portid from core) group by 2) "
  "select a.t, a.c, a.c*1.0/b.c-1 from m a join m b on b.t=a.t and b.mo=a.mo-interval 1 year where a.mo=DATE '2025-01-01' order by 1"),
 ("Q36 YoY core calls for three countries at once, Jun 2025 (country_trend)",
  "run: country_views -> country_trend -> { where: period_start = @2025-06-01 and country in ('China','Germany','Japan')  select: country, calls_core, calls_yoy_pct  order_by: country }",
  "with m as (select p.country r, date_trunc('month',d.date) mo, sum(d.portcalls) c from pd d join ports p using(portid) where d.portid in (select portid from core) and p.country in ('China','Germany','Japan') group by 1,2) "
  "select a.r, a.c, a.c*1.0/b.c-1 from m a join m b on b.r=a.r and b.mo=a.mo-interval 1 year where a.mo=DATE '2025-06-01' order by 1"),
 ("Q37 YoY transits for three chokepoints at once, Nov 2026 (monthly_transits)",
  "run: chokepoint_activity -> monthly_transits -> { where: period_start = @2026-11-01 and chokepoint_name in ('Suez Canal','Panama Canal','Strait of Hormuz')  select: chokepoint_name, transits, transits_yoy_pct  order_by: chokepoint_name }",
  "with m as (select k.portname r, date_trunc('month',date) mo, sum(n_total) c from cd join chokes k using(portid) where k.portname in ('Suez Canal','Panama Canal','Strait of Hormuz') group by 1,2) "
  "select a.r, a.c, a.c*1.0/b.c-1 from m a join m b on b.r=a.r and b.mo=a.mo-interval 1 year where a.mo=DATE '2026-11-01' order by 1"),
 ("Q38 est trade tonnes YoY, core ports, Nov 2026 (yoy_trade_tonnes_core)",
  "run: port_activity -> { where: is_complete and period_start = @2026-11-01  aggregate: yoy_trade_tonnes_core }",
  "with m as (select date_trunc('month',date) mo, sum(import)+sum(export) c from pd where portid in (select portid from core) group by 1) "
  "select a.c*1.0/b.c-1 from m a join m b on b.mo=a.mo-interval 1 year where a.mo=DATE '2026-11-01'"),
 ("Q39 Overview dashboard query (Europe): latest row index, YoY calls, YoY tonnes",
  "run: port_baseline -> { where: is_complete and is_core_port and region = 'Europe'  group_by: period_start  aggregate: calls_core  aggregate: trade_core is est_import_tonnes_core + est_export_tonnes_core  aggregate: index_2019 is calls_core / (all(calls_core_2019) / 12) * 100  aggregate: calls_yoy_pct is yoy_calls_core, trade_yoy_pct is yoy_trade_tonnes_core  order_by: period_start desc  limit: 1 }",
  "with m as (select date_trunc('month',d.date) mo, sum(d.portcalls) c, sum(d.import)+sum(d.export) t from pd d join ports p using(portid) where d.portid in (select portid from core) and p.continent='Europe' and date_trunc('month',d.date)::date + interval 1 month - interval 1 day <= (select max(date) from pd) group by 1), "
  "b as (select sum(c)/12.0 base from m where year(mo)=2019) "
  "select a.mo, a.c, a.t, a.c/(select base from b)*100, a.c*1.0/p.c-1, a.t*1.0/p.t-1 from m a join m p on p.mo=a.mo-interval 1 year where a.mo=(select max(mo) from m)"),
 ("Q40 Chokepoint dashboard query: Suez Nov 2026 transits, index vs 2023, capacity YoY",
  "run: chokepoint_activity -> { where: is_complete and chokepoint_name = 'Suez Canal'  group_by: period_start  aggregate: transits, est_transit_capacity_tonnes  aggregate: index_2023 is transits / (all(transits_2023) / 12) * 100  aggregate: capacity_yoy_pct is yoy_capacity  order_by: period_start desc  limit: 1 }",
  "with m as (select date_trunc('month',date) mo, sum(n_total) t, sum(capacity) cap from cd join chokes k using(portid) where k.portname='Suez Canal' and date_trunc('month',date)::date + interval 1 month - interval 1 day <= (select max(date) from cd) group by 1) "
  "select a.mo, a.t, a.cap, a.t/(select sum(t)/12.0 from m where year(mo)=2023)*100, a.cap*1.0/p.cap-1 from m a join m p on p.mo=a.mo-interval 1 year where a.mo=(select max(mo) from m)"),
 ("Q41 Disruptions dashboard KPIs (all events): count, avg duration, events without ports, latest start",
  "run: disruptions -> { aggregate: event_count, avg_duration_days, events_without_ports, latest_event_start }",
  "select count(*), avg(todate - fromdate + 1), count(*) filter (coalesce(n_affectedports,0)=0), max(fromdate)::timestamp from dis"),
 ("Q42 Disruptions by year and type (cyclone, 2023) event count",
  "run: disruptions -> { where: event_year = 2023 and event_type = 'Tropical cyclone'  aggregate: event_count }",
  "select count(*) from dis where year(fromdate) = 2023 and eventtype = 'TC'"),
 ("Q43 Event window dashboard query, BAVI-26 (id 1001279): pooled rates and changes from raw daily data",
  "run: disruption_windows -> { where: eventid = 1001279  aggregate: event_port_pairs, calls_per_day_event, calls_per_day_prior_year, event_vs_prior_year, calls_per_day_pre28, event_vs_pre28 }",
  "with e as (select fromdate f, todate t from dis where eventid = 1001279), "
  "w as (select portid from read_parquet('" + (ROOT / "data/curated/disruption_windows.parquet").as_posix() + "') where eventid = 1001279), "
  "x as (select w.portid, "
  " count(*) filter (d.date between e.f and e.t) de, coalesce(sum(portcalls) filter (d.date between e.f and e.t),0) ce, "
  " count(*) filter (d.date between e.f - interval 1 year and e.t - interval 1 year) dp, coalesce(sum(portcalls) filter (d.date between e.f - interval 1 year and e.t - interval 1 year),0) cp, "
  " count(*) filter (d.date between e.f - 28 and e.f - 1) d28, coalesce(sum(portcalls) filter (d.date between e.f - 28 and e.f - 1),0) c28 "
  " from w cross join e join pd d on d.portid = w.portid and d.date between least(e.f - interval 1 year, e.f - 28) and e.t group by w.portid), "
  "ev as (select * from x) "
  "select (select count(*) from w), sum(ce)*1.0/sum(de), "
  " sum(cp) filter (dp = de)*1.0/sum(dp) filter (dp = de), "
  " (sum(ce) filter (dp = de)*1.0/sum(de) filter (dp = de)) / (sum(cp) filter (dp = de)*1.0/sum(dp) filter (dp = de)) - 1, "
  " sum(c28) filter (d28 = 28)*1.0/sum(d28) filter (d28 = 28), "
  " (sum(ce) filter (d28 = 28)*1.0/sum(de) filter (d28 = 28)) / (sum(c28) filter (d28 = 28)*1.0/sum(d28) filter (d28 = 28)) - 1 from ev"),
 ("Q44 Port Intelligence: Rotterdam index vs 2019 and YoY, latest complete month",
  "run: port_baseline -> { where: is_complete and port_name = 'Rotterdam'  group_by: period_start  aggregate: calls  aggregate: index_2019 is calls / (all(calls_2019) / 12) * 100  aggregate: calls_yoy_pct is yoy_calls  order_by: period_start desc  limit: 1 }",
  "with m as (select date_trunc('month',d.date) mo, sum(d.portcalls) c from pd d join ports p using(portid) where p.portname='Rotterdam' and date_trunc('month',d.date)::date + interval 1 month - interval 1 day <= (select max(date) from pd) group by 1) "
  "select a.mo, a.c, a.c/(select sum(c)/12.0 from m where year(mo)=2019)*100, a.c*1.0/p.c-1 from m a join m p on p.mo=a.mo-interval 1 year where a.mo=(select max(mo) from m)"),
 ("Q45 Port Intelligence peers: country ports' est. tonnes (last 12 months) sum equals country-level",
  "run: port_activity -> { where: is_complete and country = 'The Netherlands' and period_start >= @2025-12-01  aggregate: calls, est_trade_tonnes }",
  "select sum(portcalls), sum(import)+sum(export) from pd d join ports p using(portid) where p.country='The Netherlands' and d.date >= DATE '2025-12-01' and d.date <= DATE '2026-11-30'"),
 ("Q46 Events naming a country: Philippines (multi-country field split), and events with no country",
  "run: disruption_countries -> { where: country_name = 'Philippines' or country_name = 'Vietnam' or country_name = 'No country listed' group_by: country_name aggregate: events_naming order_by: country_name }",
  "with t as (select eventid, trim(unnest(regexp_split_to_array(coalesce(country,''),'[;,]'))) c from dis), n as (select eventid, case c when 'Viet Nam' then 'Vietnam' when '' then 'No country listed' else c end c from t) "
  "select c, count(distinct eventid) from n where c in ('Philippines','Vietnam','No country listed') group by 1 order by 1"),
 ("Q47 Disruptions dashboard country ranking (exact dashboard query, all types/years): top 10 = China 21, India 15, Philippines 13 ...",
  "run: disruption_countries -> { where: true  group_by: country_label is country_name  aggregate: event_count is events_naming  order_by: event_count desc, country_label  limit: 10 }",
  "with t as (select eventid, trim(unnest(regexp_split_to_array(coalesce(country,''),'[;,]'))) c from dis), "
  "n as (select eventid, case c when 'Viet Nam' then 'Vietnam' when 'Taiwan' then 'Taiwan Province of China' when 'Hong Kong Special Administrative Region' then 'Hong Kong SAR' when 'Macao Special Administrative Region' then 'Macao SAR' when 'Democratic Republic of Congo' then 'Democratic Republic of the Congo' when '' then 'No country listed' else c end c from t) "
  "select c, count(distinct eventid) n from n group by 1 order by n desc, c limit 10"),
 ("Q48 Disruptions dashboard country ranking filtered to tropical cyclones in 2023 (filters applied as the dashboard does)",
  "run: disruption_countries -> { where: true and event_type = 'Tropical cyclone' and event_year = 2023  group_by: country_label is country_name  aggregate: event_count is events_naming  order_by: event_count desc, country_label  limit: 10 }",
  "with d as (select eventid, country from dis where eventtype = 'TC' and year(fromdate) = 2023), t as (select eventid, trim(unnest(regexp_split_to_array(coalesce(country,''),'[;,]'))) c from d), "
  "n as (select eventid, case c when 'Viet Nam' then 'Vietnam' when 'Taiwan' then 'Taiwan Province of China' when 'Hong Kong Special Administrative Region' then 'Hong Kong SAR' when 'Macao Special Administrative Region' then 'Macao SAR' when 'Democratic Republic of Congo' then 'Democratic Republic of the Congo' when '' then 'No country listed' else c end c from t) "
  "select c, count(distinct eventid) n from n group by 1 order by n desc, c limit 10"),
 ("Q49 Accented place names are stored correctly (Réunion, Türkiye, Curaçao, Côte d'Ivoire): exact strings and port counts",
  "run: ports -> { where: country = 'R\u00e9union' or country = 'T\u00fcrkiye' or country = 'Cura\u00e7ao' or country = 'C\u00f4te d\\'Ivoire'  group_by: country  aggregate: n is count()  order_by: country }",
  "select country, count(*) from ports where country in (chr(233) || 'x', 'R' || chr(233) || 'union', 'T' || chr(252) || 'rkiye', 'Cura' || chr(231) || 'ao', 'C' || chr(244) || 'te d''Ivoire') and country <> chr(233) || 'x' group by 1 order by 1"),
 ("Q50 No Unicode replacement characters (U+FFFD) in any country or port name",
  "run: ports -> { where: country ~ r'\ufffd' or port_name ~ r'\ufffd'  aggregate: n is count() }",
  "select count(*) from ports where country like '%' || chr(65533) || '%' or portname like '%' || chr(65533) || '%'"),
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

# Malloy-vs-Malloy consistency: country and port groupings must agree exactly, every year (no double counting)
tot = len(Q)
for nm, mp, mc in [("C1 calls by year: port_activity == country_activity",
    "run: port_activity -> { group_by: period_year aggregate: calls, est_import_tonnes, est_export_tonnes order_by: period_year }",
    "run: country_activity -> { group_by: period_year aggregate: calls, est_import_tonnes, est_export_tonnes order_by: period_year }"),
   ("C2 core calls by region-year: port_activity == country_activity",
    "run: port_activity -> { group_by: region, period_year aggregate: calls_core order_by: region, period_year }",
    "run: country_activity -> { group_by: region, period_year aggregate: calls_core order_by: region, period_year }"),
   ("C3 per-country calls 2025: port_activity == country_activity",
    "run: port_activity -> { where: period_year = 2025  group_by: iso3 aggregate: calls order_by: iso3 }",
    "run: country_activity -> { where: period_year = 2025  group_by: iso3 aggregate: calls order_by: iso3 }")]:
    tot += 1
    try:
        a, b = rows(malloy(mp)), rows(malloy(mc)); ok = a == b and len(a) > 0
    except Exception as e:
        ok, a, b = False, f"ERR {e}", None
    bad += not ok; print("PASS" if ok else "FAIL", nm)
    if not ok: print("   port:", str(a)[:200], "\n   country:", str(b)[:200])
print(f"{tot-bad}/{tot} passed"); sys.exit(1 if bad else 0)
