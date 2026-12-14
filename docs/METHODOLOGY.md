# Methodology: aggregation, baselines, anomalies, event windows

Every number in the dashboards comes from a named Malloy measure over these tables. All measures are checked against independent SQL on the raw daily data (`tests/benchmark.py`, 36 checks) and the tables against each other (`scripts/validate_data.py`).

## Grain and aggregation (no double counting)
- **Source of truth:** daily port facts (`port_daily`, 5,995,545 port-days). Weekly (Mon-Sun) and monthly tables are sums of days, with `n_days` and `is_complete` per row. Calls and tonnes add up exactly across grains (validated).
- **Country level** (`country_monthly`, source `country_activity`) is the *same port-month rows regrouped by ISO3*, not new data. Totals over all countries equal totals over all ports for every month (checks Q19, C1-C3, V: country == port). Never add a country row and a port row of the same selection. `ports_in_country` is only valid for one period.
- **Port, country, region** are three groupings of one table. Region = PortWatch continent.
- **Core set:** 1,902 ports with a first call on or before 2019-03-31. Growth rates and global/regional totals over time use the core measures so added coverage is not read as growth. All-port measures are for snapshots and rankings.
- **Estimated vs reported:** port calls come from AIS ship tracking; import/export tonnes are modelled from ship draught and vessel data and are always labelled *estimated*. They are not customs statistics. A port call is not congestion, waiting time or cargo value.

## Incomplete periods and freshness
Trend, YoY and baseline views drop partial periods (`is_complete`). Current partials: December 2026 (month) and the last two weeks. Dashboards read `data_meta` for data end, last complete month/week and extraction time. See `DATA_QUALITY.md`.

## Comparison methods
- **YoY:** value / value of the same month (or week) one year earlier, minus 1, over complete periods; reported on the core set.
- **2019 baseline index:** core calls divided by the 2019 monthly average, times 100. The index compares to one reference year (2019) and says nothing about cause. The view must contain all years (filter afterwards).
- **Trailing 7-day average:** current day plus the previous six; the first days of a series use fewer days.
- **Rank:** Malloy `rank()` over the displayed ordering, within the selected period and filters.

## Confirmed events vs statistical anomalies (kept separate)
| | Confirmed disruption event | Statistical anomaly |
|---|---|---|
| Table | `disruptions` (IMF PortWatch, 132) | `chokepoint_anomalies` (computed here) |
| What it is | An event published by PortWatch (cyclone, quake, flood...) with dates and, sometimes, ports | A day whose chokepoint transits were unusual versus the previous 28 days |
| Rule | n/a | z = (x - mean28) / max(sd28, 1); flag if abs(z) >= 3 and abs(x - mean28) >= max(3, 20% of mean28); needs 28 days of history |
| Linked? | Never joined to anomalies or to activity tables | Never described as a disruption |

**A decline in port calls or transits is not evidence of a disruption**, and a flagged day is not an event. Dashboards show them in separate panels with different colours and wording ("flagged as statistically unusual").

## Event windows (descriptive only)
For each confirmed event and each listed *port*: calls per port-day (a) in the event window, (b) over the same dates one calendar year earlier, (c) over the 28 days before. Ratios use only pairs that have the full comparison window, and numerator and denominator use the same pairs. Read as "associated with", never "caused by": seasonality, holidays, other events and data gaps are not separated. 44 of 132 events list no ports, 5 listed ids are chokepoints (kept apart), so only 85 events have windows.

## Known limits
No waiting time, delay, cargo value or cause data; PortWatch revises recent days; disruptions end about 3.5 months before port data; alert level is almost always RED so it is not used; the 2019 baseline index and YoY cannot be computed for periods before the data starts.
