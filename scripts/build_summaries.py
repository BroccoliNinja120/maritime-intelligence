"""Build dashboard summary tables from data/raw + data/curated (run after build_parquet.py).
Usage: python -P scripts/build_summaries.py [--raw data/raw] [--cur data/curated]
Outputs (data/curated): data_meta, country_monthly, disruption_windows, chokepoint_anomalies.

Methodology (also in docs/METHODOLOGY.md):
 country_monthly       = port_monthly summed per country (ISO3) and month. Same rows, regrouped: no new counting.
 disruption_windows    = for each CONFIRMED PortWatch event x listed affected port: port calls in the event window,
                         the same dates one calendar year earlier, and the 28 days before the event. Counts + day counts.
 chokepoint_anomalies  = STATISTICAL flag on daily chokepoint transits: z-score vs the previous 28 days (current day
                         excluded), sd floored at 1 transit, flagged if |z|>=3 and |diff|>=max(3, 20% of baseline mean).
                         Not an event; never joined to confirmed disruptions.
"""
import argparse, json
from pathlib import Path
import duckdb

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--raw", default="data/raw"); ap.add_argument("--cur", default="data/curated")
    a = ap.parse_args(); raw, cur = Path(a.raw), Path(a.cur)
    p = lambda d, n: (d / (n + ".parquet")).as_posix()
    c = duckdb.connect()
    for n in ("port_daily", "chokepoint_daily", "ports", "chokepoints", "disruptions"):
        c.execute(f"CREATE VIEW {n} AS SELECT * FROM '{p(raw, n)}'")
    for n in ("port_monthly", "port_weekly", "chokepoint_monthly", "ports"):
        c.execute(f"CREATE VIEW c_{n} AS SELECT * FROM '{p(cur, n)}'")
    cp = lambda q, n: c.execute(f"COPY ({q}) TO '{p(cur, n)}' (FORMAT parquet, COMPRESSION zstd)")

    # country_monthly: regroup of port_monthly (ports lacking ISO3 would be dropped, so check below)
    cp("""SELECT pt.ISO3 AS iso3, any_value(pt.country) AS country, any_value(pt.continent) AS continent,
          m.month_start, bool_and(m.is_complete) AS is_complete,
          count(*)::INT AS n_ports, count(*) FILTER (WHERE pt.core_port)::INT AS n_core_ports,
          sum(m.portcalls)::BIGINT AS portcalls,
          sum(m.portcalls) FILTER (WHERE pt.core_port)::BIGINT AS portcalls_core,
          sum(m.import)::BIGINT AS import, sum(m.export)::BIGINT AS export,
          sum(m.import) FILTER (WHERE pt.core_port)::BIGINT AS import_core,
          sum(m.export) FILTER (WHERE pt.core_port)::BIGINT AS export_core,
          sum(m.portcalls_container)::BIGINT AS portcalls_container, sum(m.portcalls_dry_bulk)::BIGINT AS portcalls_dry_bulk,
          sum(m.portcalls_general_cargo)::BIGINT AS portcalls_general_cargo, sum(m.portcalls_roro)::BIGINT AS portcalls_roro,
          sum(m.portcalls_tanker)::BIGINT AS portcalls_tanker
          FROM c_port_monthly m JOIN c_ports pt USING (portid) GROUP BY pt.ISO3, m.month_start ORDER BY 1, 4""", "country_monthly")

    # disruption_windows
    cp("""WITH ev AS (
            SELECT eventid, eventtype, fromdate, todate, trim(unnest(string_split(affectedports, ';'))) AS portid
            FROM disruptions WHERE affectedports IS NOT NULL),
          lim AS (SELECT max(date) AS dmax FROM port_daily)
          SELECT ev.eventid, ev.portid, ev.fromdate AS from_date, ev.todate AS to_date,
            ev.todate <= lim.dmax AS window_complete,
            count(*) FILTER (WHERE d.date BETWEEN ev.fromdate AND ev.todate)::INT AS days_event,
            coalesce(sum(d.portcalls) FILTER (WHERE d.date BETWEEN ev.fromdate AND ev.todate), 0)::BIGINT AS calls_event,
            count(*) FILTER (WHERE d.date BETWEEN ev.fromdate - INTERVAL 1 YEAR AND ev.todate - INTERVAL 1 YEAR)::INT AS days_prior_year,
            coalesce(sum(d.portcalls) FILTER (WHERE d.date BETWEEN ev.fromdate - INTERVAL 1 YEAR AND ev.todate - INTERVAL 1 YEAR), 0)::BIGINT AS calls_prior_year,
            count(*) FILTER (WHERE d.date BETWEEN ev.fromdate - 28 AND ev.fromdate - 1)::INT AS days_pre28,
            coalesce(sum(d.portcalls) FILTER (WHERE d.date BETWEEN ev.fromdate - 28 AND ev.fromdate - 1), 0)::BIGINT AS calls_pre28
          FROM ev CROSS JOIN lim JOIN port_daily d ON d.portid = ev.portid
            AND d.date BETWEEN LEAST(ev.fromdate - INTERVAL 1 YEAR, ev.fromdate - 28) AND ev.todate
          GROUP BY ev.eventid, ev.portid, ev.fromdate, ev.todate, lim.dmax ORDER BY 1, 2""", "disruption_windows")

    # chokepoint_anomalies (statistical, not events)
    cp("""WITH b AS (SELECT portid, date, n_total,
            avg(n_total) OVER w AS baseline_mean, stddev_samp(n_total) OVER w AS baseline_sd, count(*) OVER w AS baseline_days
            FROM chokepoint_daily WINDOW w AS (PARTITION BY portid ORDER BY date ROWS BETWEEN 28 PRECEDING AND 1 PRECEDING)),
          z AS (SELECT *, (n_total - baseline_mean) / greatest(baseline_sd, 1.0) AS z_score FROM b)
          SELECT portid, date, n_total::INT AS transits, round(baseline_mean, 4) AS baseline_mean, round(baseline_sd, 4) AS baseline_sd,
            baseline_days::INT AS baseline_days, round(z_score, 4) AS z_score,
            CASE WHEN baseline_days = 28 AND abs(z_score) >= 3 AND abs(n_total - baseline_mean) >= greatest(3, 0.2 * baseline_mean)
                 THEN CASE WHEN z_score > 0 THEN 'high' ELSE 'low' END END AS anomaly
          FROM z ORDER BY portid, date""", "chokepoint_anomalies")

    # data_meta (one row)
    mf = json.loads((raw / "manifest.json").read_text())
    cp(f"""SELECT '{mf['downloaded_utc']}'::TIMESTAMP AS extracted_utc, now()::TIMESTAMP AS built_utc,
        (SELECT min(date) FROM port_daily) AS port_data_start, (SELECT max(date) FROM port_daily) AS port_data_end,
        (SELECT max(month_start) FROM c_port_monthly WHERE is_complete) AS last_complete_month,
        (SELECT max(week_start) FROM c_port_weekly WHERE is_complete) AS last_complete_week,
        (SELECT max(date) FROM chokepoint_daily) AS chokepoint_data_end,
        (SELECT max(month_start) FROM c_chokepoint_monthly WHERE is_complete) AS chokepoint_last_complete_month,
        (SELECT min(fromdate) FROM disruptions) AS events_first_from, (SELECT max(fromdate) FROM disruptions) AS events_last_from,
        (SELECT max(editdate) FROM disruptions) AS events_last_edit,
        (SELECT count(*) FROM ports) AS n_ports, (SELECT count(*) FROM c_ports WHERE core_port) AS n_core_ports,
        (SELECT count(distinct ISO3) FROM ports) AS n_countries, (SELECT count(*) FROM chokepoints) AS n_chokepoints,
        (SELECT count(*) FROM disruptions) AS n_events,
        'Source: International Monetary Fund, PortWatch (portwatch.imf.org). Trade volumes are modelled estimates.' AS citation""", "data_meta")
    for n in ("data_meta", "country_monthly", "disruption_windows", "chokepoint_anomalies"):
        k = c.execute(f"SELECT count(*) FROM '{p(cur, n)}'").fetchall()[0][0]
        print(f"{n}: {k} rows, {(cur / (n + '.parquet')).stat().st_size // 1024} KB")

if __name__ == "__main__":
    main()
