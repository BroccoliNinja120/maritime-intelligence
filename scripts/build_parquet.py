"""Build curated weekly/monthly Parquet from data/raw (run after extract_portwatch.py --full).
Usage: python -P scripts/build_parquet.py [--raw data/raw] [--out data/curated]
Weeks start Monday; month/week rows carry n_days and is_complete so partial periods can be excluded.
ports gets first_call_date and core_port (first call on/before 2019-03-31) for fixed-set totals.
"""
import argparse, json
from pathlib import Path
import duckdb

VT = ["container", "dry_bulk", "general_cargo", "roro", "tanker", "cargo"]
PORT_M = [f"{p}_{v}" for p in ("portcalls", "import", "export") for v in VT] + ["portcalls", "import", "export"]
CHOKE_M = [f"n_{v}" for v in VT] + ["n_total"] + [f"capacity_{v}" for v in VT] + ["capacity"]

def agg(c, src, key, names, measures, grain, expected_days, out):
    trunc = "date_trunc('week', date)" if grain == "week" else "date_trunc('month', date)"
    col = f"{grain}_start"
    sums = ", ".join(f"sum({m})::BIGINT AS {m}" for m in measures)
    days = "7" if grain == "week" else "day(last_day(any_value(date)))"
    c.execute(f"""COPY (SELECT {key}, any_value({names}) AS portname, {trunc}::DATE AS {col},
        count(*)::INT AS n_days, count(*) = {days} AS is_complete, {sums}
        FROM {src} GROUP BY {key}, {trunc} ORDER BY {key}, {col})
        TO '{out.as_posix()}' (FORMAT parquet, COMPRESSION zstd)""")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", default="data/raw"); ap.add_argument("--out", default="data/curated")
    a = ap.parse_args(); raw, out = Path(a.raw), Path(a.out); out.mkdir(parents=True, exist_ok=True)
    c = duckdb.connect()
    for n in ("port_daily", "chokepoint_daily", "ports", "chokepoints", "disruptions"):
        c.execute(f"CREATE VIEW {n} AS SELECT * FROM '{(raw/(n+'.parquet')).as_posix()}'")
    for g in ("week", "month"):
        agg(c, "port_daily", "portid", "portname", PORT_M, g, None, out / ("port_weekly.parquet" if g == "week" else "port_monthly.parquet"))
        agg(c, "chokepoint_daily", "portid", "portname", CHOKE_M, g, None, out / ("chokepoint_weekly.parquet" if g == "week" else "chokepoint_monthly.parquet"))
    c.execute(f"""COPY (SELECT p.*, f.first_call_date, f.last_date, f.first_call_date <= DATE '2019-03-31' AS core_port
        FROM ports p LEFT JOIN (SELECT portid, min(date) FILTER (portcalls > 0) AS first_call_date, max(date) AS last_date
        FROM port_daily GROUP BY portid) f USING (portid)) TO '{(out/'ports.parquet').as_posix()}' (FORMAT parquet)""")
    for n in ("chokepoints", "disruptions", "port_daily", "chokepoint_daily"):
        c.execute(f"COPY (SELECT * FROM {n}) TO '{(out/(n+'.parquet')).as_posix()}' (FORMAT parquet, COMPRESSION zstd)")
    print({p.name: p.stat().st_size // 1024 for p in sorted(out.glob('*.parquet'))}, "KB")

if __name__ == "__main__":
    main()
