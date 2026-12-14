const HOVER_TREND = { x: { field: "period_start", type: "temporal" }, y: { field: "index_2019", type: "quantitative" } };
const HOVER_REG = { x: { field: "period_start", type: "temporal" }, y: { field: "calls_yoy_pct", type: "quantitative" } };
const mon = (d) => fmtDate(d).slice(0, 7);
const tipTrend = (r) => `${mon(r.period_start)}\nPort calls (core ports): ${fmtInt(r.calls_core)}\nIndex (2019 = 100): ${r.index_2019 == null ? "n/a" : r.index_2019.toFixed(1)}\nYear on year: ${fmtPct(r.calls_yoy_pct)}`;
const tipHeat = (r) => `${r.month} ${r.year}\nPort calls (core ports): ${fmtInt(r.calls_core)}\nYear on year: ${fmtPct(r.calls_yoy_pct)}`;
const tipReg = (r) => `${r.region}, ${mon(r.period_start)}\nPort calls (core ports): ${fmtInt(r.calls_core)}\nYear on year: ${fmtPct(r.calls_yoy_pct)}`;
const tipVes = (r) => `${r.type}, ${mon(r.period_start)}\nPort calls (core ports): ${fmtInt(r.calls)}`;
const tipCty = (r) => `${r.country}\nEstimated trade tonnes (12 months): ${fmtBig(r.est_trade_tonnes)}\nPort calls: ${fmtInt(r.calls)}`;
const tipPort = (r) => `${r.port_name}, ${r.country}\nRegion: ${r.region}\nPort calls (last 12 months): ${fmtInt(r.calls)}`;
const REGIONS = ["All regions", "Asia & Pacific", "Europe", "North America", "South America", "Africa"];
const REGION_COLORS = { "Asia & Pacific": "#3fd0c9", Europe: "#5aa9ff", "North America": "#f2a65a", "South America": "#b78cf5", Africa: "#e8d36a" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Body({ meta }) {
  const [region, setRegion] = useUrlState("region", "All regions");
  const lastM = fmtDate(meta.last_complete_month), last12 = addMonths(lastM, -11), start36 = addMonths(lastM, -35), start48 = addMonths(lastM, -47);
  const RF = region === "All regions" ? "" : ` and region = '${sq(region)}'`;
  const qTrend = useQ(`run: port_baseline -> { where: is_complete and is_core_port${RF}  group_by: period_start  aggregate: calls_core  aggregate: trade_core is est_import_tonnes_core + est_export_tonnes_core  aggregate: index_2019 is calls_core / (all(calls_core_2019) / 12) * 100  aggregate: calls_yoy_pct is yoy_calls_core, trade_yoy_pct is yoy_trade_tonnes_core  order_by: period_start }`);
  const qReg = useQ(`run: port_activity -> { where: is_complete and is_core_port and period_start >= @${start36}  group_by: region, period_start  aggregate: calls_core, calls_yoy_pct is yoy_calls_core  order_by: region, period_start }`);
  const qVes = useQ(`run: port_activity_vessel -> { where: is_complete and is_core_port and period_start >= @${start48}${RF}  group_by: period_start, vessel_type  aggregate: calls_by_type  order_by: period_start, vessel_type }`);
  const qCty = useQ(`run: country_activity -> { where: is_complete and period_start >= @${last12}${RF}  group_by: country  aggregate: est_trade_tonnes, calls  order_by: est_trade_tonnes desc, country  limit: 15 }`);
  const qMap = useQ(`run: port_activity -> { where: is_complete and period_start >= @${last12}${RF}  group_by: port_name, country, region, lat is port.lat, lon is port.lon  aggregate: calls  order_by: calls desc, port_name  limit: 1500 }`);

  const tr = qTrend.rows || [], last = tr[tr.length - 1];
  const sum = (a) => a.reduce((s, r) => s + (r.calls_core || 0), 0);
  const ttm = tr.length >= 24 ? sum(tr.slice(-12)) / sum(tr.slice(-24, -12)) - 1 : null;
  const heat = useMemo(() => tr.filter((r) => Number.isFinite(r.calls_yoy_pct)).map((r) => { const d = fmtDate(r.period_start); return { year: d.slice(0, 4), month: MONTHS[+d.slice(5, 7) - 1], calls_core: r.calls_core, calls_yoy_pct: r.calls_yoy_pct }; }), [qTrend.rows]);
  const trendData = useMemo(() => tr.map((r) => ({ ...r, period_start: fmtDate(r.period_start) })), [qTrend.rows]);
  const regData = useMemo(() => (qReg.rows || []).filter((r) => r.calls_yoy_pct != null).map((r) => ({ ...r, period_start: fmtDate(r.period_start) })), [qReg.rows]);
  const vesData = useMemo(() => (qVes.rows || []).map((r) => ({ period_start: fmtDate(r.period_start), type: { container: "Container", dry_bulk: "Dry bulk", general_cargo: "General cargo", roro: "Ro-Ro", tanker: "Tanker" }[r.vessel_type] || r.vessel_type, calls: r.calls_by_type })), [qVes.rows]);
  const ctyData = useMemo(() => (qCty.rows || []).map((r) => ({ ...r, tonnes_m: r.est_trade_tonnes / 1e6 })), [qCty.rows]);

  const trendSpec = useMemo(() => ({ layer: [
    { mark: { type: "rule", color: C.muted, strokeDash: [4, 4] }, encoding: { y: { datum: 100 } } },
    { mark: { type: "line", color: C.teal, strokeWidth: 2 }, encoding: { x: { field: "period_start", type: "temporal", title: null }, y: { field: "index_2019", type: "quantitative", title: "Index (2019 monthly average = 100)", scale: { zero: false } },
      tooltip: [{ field: "period_start", type: "temporal", title: "Month", format: "%b %Y" }, { field: "calls_core", title: "Port calls (core ports)", format: "," }, { field: "index_2019", title: "Index (2019 = 100)", format: ".1f" }, { field: "calls_yoy_pct", title: "Year on year", format: "+.1%" }] } }] }), []);
  const heatSpec = useMemo(() => ({ encoding: { x: { field: "month", type: "ordinal", sort: MONTHS, title: null, axis: { labelAngle: 0 } }, y: { field: "year", type: "ordinal", title: null } }, layer: [
    { mark: { type: "rect", stroke: "#06121f", strokeWidth: 1 }, encoding: { color: { field: "calls_yoy_pct", type: "quantitative", scale: { domain: [-0.15, 0, 0.15], range: ["#e0893a", "#1f4a73", "#2fc2ba"], clamp: true, interpolate: "lab" }, legend: { title: "Year on year (%)", format: "+.0%", orient: "bottom", gradientLength: 160 } } } },
    { mark: { type: "text", fontSize: 10, fontWeight: 600 }, encoding: { text: { field: "calls_yoy_pct", type: "quantitative", format: "+.0%" }, color: { value: "#f4fbff" } } }] }), []);
  const regSpec = useMemo(() => ({ mark: { type: "line", strokeWidth: 2 }, encoding: { x: { field: "period_start", type: "temporal", title: null }, y: { field: "calls_yoy_pct", type: "quantitative", title: "Year on year", axis: { format: "+.0%" } },
    color: { field: "region", type: "nominal", scale: { domain: Object.keys(REGION_COLORS), range: Object.values(REGION_COLORS) }, legend: { title: null, orient: "bottom", columns: 3 } },
    tooltip: [{ field: "region", title: "Region" }, { field: "period_start", type: "temporal", title: "Month", format: "%b %Y" }, { field: "calls_core", title: "Port calls (core ports)", format: "," }, { field: "calls_yoy_pct", title: "Year on year", format: "+.1%" }] } }), []);
  const vesSpec = useMemo(() => ({ mark: { type: "bar" }, encoding: { x: { field: "period_start", type: "temporal", timeUnit: "yearmonth", title: null }, y: { field: "calls", type: "quantitative", title: "Port calls per month (core ports)", stack: "zero" },
    color: { field: "type", type: "nominal", scale: { domain: Object.keys(TYPE_COLORS), range: Object.values(TYPE_COLORS) }, legend: { title: null, orient: "bottom", columns: 3 } },
    tooltip: [{ field: "type", title: "Vessel type" }, { field: "period_start", type: "temporal", title: "Month", format: "%b %Y" }, { field: "calls", title: "Port calls", format: "," }] } }), []);
  const ctySpec = useMemo(() => ({ padding: { left: 118, right: 12, top: 8, bottom: 40 }, mark: { type: "bar", color: C.teal, cornerRadiusEnd: 3 }, encoding: { y: { field: "country", type: "nominal", sort: "-x", title: null }, x: { field: "tonnes_m", type: "quantitative", title: "Estimated import + export tonnes, last 12 months (millions)" },
    tooltip: [{ field: "country", title: "Country" }, { field: "tonnes_m", title: "Est. tonnes (millions)", format: ",.0f" }, { field: "calls", title: "Port calls", format: "," }] } }), []);
  const mapSpec = useMemo(() => worldSpec({ sizeField: "calls", sizeTitle: "Port calls, last 12 months", colorField: "region", colorTitle: "Region", colorScale: { type: "nominal", scale: { domain: Object.keys(REGION_COLORS), range: Object.values(REGION_COLORS), interpolate: undefined } }, sizeRange: [6, 520],
    tooltip: [{ field: "port_name", title: "Port" }, { field: "country", title: "Country" }, { field: "calls", title: "Port calls (last 12 months)", format: "," }] }), []);

  return (<>
    <div className="bar"><Select label="Region" value={region} options={REGIONS} onChange={setRegion} /><span className="chip">Growth figures use the fixed set of <b>core ports</b></span></div>
    <div className="grid kpis">
      <Kpi loading={qTrend.loading} label={`Port calls, ${lastM.slice(0, 7)} (core ports)`} value={last ? fmtInt(last.calls_core) : "n/a"} delta={last ? fmtPct(last.calls_yoy_pct) + " vs same month last year" : ""} tone={last ? tone(last.calls_yoy_pct) : ""} />
      <Kpi loading={qTrend.loading} label="Last 12 months vs the 12 before" value={ttm == null ? "n/a" : fmtPct(ttm)} delta="Port calls, core ports" />
      <Kpi loading={qTrend.loading} label="Index vs 2019 average" value={last && last.index_2019 != null ? last.index_2019.toFixed(0) : "n/a"} delta="2019 monthly average = 100" />
      <Kpi loading={qTrend.loading} label="Estimated trade tonnes (core ports)" value={last ? fmtBig(last.trade_core) : "n/a"} delta={last ? fmtPct(last.trade_yoy_pct) + " vs last year" : ""} tone={last ? tone(last.trade_yoy_pct) : ""} note="Imports + exports, modelled estimate" />
    </div>
    <div className="grid g2">
      <Card title="Port calls indexed to 2019" note="Core ports, complete months. Dashed line = 2019 monthly average. Describes level, not cause." q={qTrend} h={300}><Chart spec={trendSpec} data={trendData} height={300} tip={tipTrend} hover={HOVER_TREND} /></Card>
      <Card title="Year-on-year change by month" note="Each cell is the % change in core-port calls versus the same month a year earlier: teal = more, orange = fewer." q={qTrend} h={300}><Chart spec={heatSpec} data={heat} height={300} tip={tipHeat} /></Card>
    </div>
    <div className="grid g2">
      <Card title="Year-on-year change by region (last 36 months)" note="Core ports. Not filtered by the region selector, so regions can be compared." q={qReg} h={280}><Chart spec={regSpec} data={regData} height={280} tip={tipReg} hover={HOVER_REG} /></Card>
      <Card title="Port calls by vessel type (last 48 months)" note="Core ports in the selected region." q={qVes} h={280}><Chart spec={vesSpec} data={vesData} height={280} tip={tipVes} /></Card>
    </div>
    <div className="grid g2">
      <Card title="Top 15 countries by estimated trade tonnes" note="Last 12 complete months, all reporting ports (not only core), selected region." q={qCty} h={360}><Chart spec={ctySpec} data={ctyData} height={360} tip={tipCty} /></Card>
      <Card title="Busiest ports (top 1,500, last 12 months)" note="Bubble size = port calls; colour = region. Port calls count ships arriving, not congestion." q={qMap} h={360}><Chart spec={mapSpec} data={qMap.rows || []} aspect={0.62} tip={tipPort} /></Card>
    </div>
  </>);
}
export default function Dashboard() {
  const { q, meta } = useMeta();
  return (<Shell title="Global Maritime Overview" subtitle="Are global port calls up or down, where, and in which vessel types? Growth is measured on a fixed set of 1,902 core ports so that new coverage is not mistaken for growth."
    meta={meta} source="port calls, estimated trade tonnes, regions and countries"
    prompts={["How did port calls in Europe change in 2026 compared with 2025?", "Which countries had the most estimated trade tonnes in 2025?", "How do tanker calls today compare with the 2019 average?"]}
    defs={<ul><li><b>Port call</b>: a ship arriving at a port (PortWatch, from ship tracking). It is not congestion, waiting time or cargo value.</li><li><b>Core ports</b>: 1,902 ports with a first call on or before 31 Mar 2019. Used for growth, the 2019 index and regional comparisons; rankings and the map use all reporting ports.</li><li><b>Estimated tonnes</b>: modelled from ship draught and vessel data. Not customs statistics.</li><li><b>Year on year</b>: same calendar month, complete months only. <b>Last 12 vs the 12 before</b>: sum of core calls in the latest 12 complete months over the 12 before, minus 1.</li><li><b>Index vs 2019</b>: monthly core calls divided by the 2019 monthly average x 100. A reference level, not an explanation.</li><li>The current partial month is excluded everywhere.</li></ul>}>
    {q.error ? <div className="err">Could not load data freshness: {String(q.error.message || q.error)}</div> : meta ? <Body meta={meta} /> : <Skel h={400} />}
  </Shell>);
}
