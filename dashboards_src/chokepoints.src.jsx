const T = { x: { field: "date", type: "temporal" }, y: { field: "transits", type: "quantitative" } };
const HOVER_DAY = T, HOVER_MON = { x: { field: "period_start", type: "temporal" }, y: { field: "index_2023", type: "quantitative" } };
const tipDay = (r) => `${fmtDay(r.date)}\nTransits: ${fmtInt(r.transits)}\n7-day average: ${fmtNum(r.avg7, 1)}` + (r.flag ? `\nFlagged: unusually ${r.flag} versus the previous 28 days (statistical flag, not a confirmed event)` : "");
const tipMon = (r) => `${fmtMonth(r.period_start)}\nTransits: ${fmtInt(r.transits)}\nIndex (2023 = 100): ${fmtNum(r.index_2023, 1)}\nYear on year: ${fmtPct(r.transits_yoy_pct)}`;
const tipType = (r) => `${r.type}\nTransits (12 months): ${fmtInt(r.transits)}\nShare: ${(r.share * 100).toFixed(1)}%`;
const tipMap = (r) => `${r.chokepoint_name}\nTransits (last complete month): ${fmtInt(r.t_now)}\nYear on year: ${fmtPct(r.yoy)}`;
function Body({ meta }) {
  const [cp, setCp] = useUrlState("cp", "Suez Canal");
  const lastM = fmtDate(meta.last_complete_month), dataEnd = fmtDate(meta.chokepoint_data_end);
  const since = addDays(dataEnd, -126), prevM = addMonths(lastM, -12), last12 = addMonths(lastM, -11);
  const N = sq(cp);
  const qList = useQ("run: chokepoint_activity -> { where: is_complete  group_by: chokepoint_name  aggregate: transits  order_by: transits desc, chokepoint_name }");
  const qMon = useQ(`run: chokepoint_activity -> { where: is_complete and chokepoint_name = '${N}'  group_by: period_start  aggregate: transits, est_transit_capacity_tonnes  aggregate: index_2023 is transits / (all(transits_2023) / 12) * 100  aggregate: transits_yoy_pct is yoy_transits, capacity_yoy_pct is yoy_capacity  order_by: period_start }`);
  const qDay = useQ(`run: chokepoint_daily_trend -> transits_with_avg7 -> { where: chokepoint_name = '${N}' and period_start >= @${since}  select: period_start, transits, transits_avg7  order_by: period_start }`);
  const qAn = useQ(`run: chokepoint_anomalies -> { where: chokepoint_name = '${N}' and obs_date >= @${since} and anomaly is not null  select: obs_date, transits, baseline_mean, z_score, anomaly_direction  order_by: obs_date }`);
  const qHeat = useQ(`run: chokepoint_activity -> { where: is_complete and period_start >= @${last12}  group_by: chokepoint_name, period_start  aggregate: transits, yoy is yoy_transits  order_by: chokepoint_name, period_start }`);
  const qType = useQ(`run: chokepoint_activity -> { where: is_complete and chokepoint_name = '${N}' and period_start >= @${last12}  aggregate: transits_container, transits_dry_bulk, transits_general_cargo, transits_roro, transits_tanker }`);
  const qMap = useQ(`run: chokepoint_activity -> { where: is_complete and period_start = @${lastM} or is_complete and period_start = @${prevM}  group_by: chokepoint_name, lat is chokepoint.lat, lon is chokepoint.lon  aggregate: t_now is transits { where: period_start = @${lastM} }, t_prev is transits { where: period_start = @${prevM} } }`);

  const mon = qMon.rows || [], last = mon[mon.length - 1];
  const day = useMemo(() => {
    const flag = {}; (qAn.rows || []).forEach((r) => { flag[fmtDate(r.obs_date)] = r.anomaly_direction; });
    return (qDay.rows || []).map((r) => ({ date: fmtDate(r.period_start), transits: r.transits, avg7: r.transits_avg7, flag: flag[fmtDate(r.period_start)] || null }));
  }, [qDay.rows, qAn.rows]);
  const lastDay = day[day.length - 1];
  const flagged90 = (qAn.rows || []).filter((r) => fmtDate(r.obs_date) >= addDays(dataEnd, -89));
  const nLow = flagged90.filter((r) => r.anomaly_direction === "low").length, nHigh = flagged90.length - nLow;

  const monSpec = useMemo(() => ({ layer: [
    { mark: { type: "rule", color: C.muted, strokeDash: [4, 4] }, encoding: { y: { datum: 100 } } },
    { mark: { type: "line", color: C.teal, strokeWidth: 2, point: { size: 18, color: C.teal } }, encoding: {
      x: { field: "period_start", type: "temporal", title: null },
      y: { field: "index_2023", type: "quantitative", title: "Index (2023 monthly average = 100)", scale: { zero: false } },
      tooltip: [{ field: "period_start", type: "temporal", title: "Month", format: "%b %Y" }, { field: "transits", title: "Transits", format: "," }, { field: "index_2023", title: "Index (2023 = 100)", format: ".1f" }, { field: "transits_yoy_pct", title: "Year on year", format: "+.1%" }] } }] }), []);
  const daySpec = useMemo(() => ({ layer: [
    { mark: { type: "line", color: "#4f7aa0", strokeWidth: 1 }, encoding: { x: { field: "date", type: "temporal", title: null, axis: { format: "%d %b" } }, y: { field: "transits", type: "quantitative", title: "Transits per day", scale: { zero: false } },
      tooltip: [{ field: "date", type: "temporal", title: "Day", format: "%d %b %Y" }, { field: "transits", title: "Transits", format: "," }, { field: "avg7", title: "7-day average", format: ",.1f" }] } },
    { mark: { type: "line", color: C.teal, strokeWidth: 2.2 }, encoding: { x: { field: "date", type: "temporal" }, y: { field: "avg7", type: "quantitative", title: "Transits per day" } } },
    { transform: [{ filter: "datum.flag != null" }], mark: { type: "point", shape: "diamond", size: 80, filled: true, stroke: "#06121f" }, encoding: { x: { field: "date", type: "temporal" }, y: { field: "transits", type: "quantitative", title: "Transits per day" },
      color: { field: "flag", type: "nominal", scale: { domain: ["low", "high"], range: [C.amber, C.blue] }, legend: { title: "Statistically unusual day", titleLimit: 320, titleOrient: "top", columns: 2, direction: "horizontal", orient: "bottom", symbolType: "diamond", labelExpr: "datum.label == 'low' ? 'Unusually low day' : 'Unusually high day'" } },
      tooltip: [{ field: "date", type: "temporal", title: "Flagged day", format: "%d %b %Y" }, { field: "transits", title: "Transits", format: "," }, { field: "avg7", title: "7-day average", format: ",.1f" }, { field: "flag", title: "Direction vs previous 28 days" }] } }] }), []);
  const typeData = useMemo(() => { const r = (qType.rows || [])[0]; if (!r) return []; const t = [["Container", r.transits_container], ["Dry bulk", r.transits_dry_bulk], ["General cargo", r.transits_general_cargo], ["Ro-Ro", r.transits_roro], ["Tanker", r.transits_tanker]]; const s = t.reduce((a, b) => a + (b[1] || 0), 0); return t.map(([type, n]) => ({ type, transits: n, share: s ? n / s : 0, lbl: fmtInt(n) })); }, [qType.rows]);
  const typeMax = useMemo(() => Math.max(1, ...typeData.map((r) => r.transits)), [typeData]);
  const typeSpec = useMemo(() => rankSpec({ cat: "type", val: "transits", rows: typeData, valTitle: "Transits", left: 92, barColor: { field: "type", type: "nominal", scale: { domain: Object.keys(TYPE_COLORS), range: Object.values(TYPE_COLORS) }, legend: null } }), [typeData]);
  const mapData = useMemo(() => (qMap.rows || []).map((r) => ({ ...r, yoy: r.t_prev ? r.t_now / r.t_prev - 1 : null })), [qMap.rows]);
  const mapSpec = useMemo(() => worldSpec({ sizeField: "t_now", sizeTitle: "Transits in last complete month", colorField: "yoy", colorTitle: "Change vs same month last year",
    colorScale: { type: "quantitative", scale: { domain: [-0.5, 0, 0.5], range: [C.amber, "#9fb3c8", C.teal], clamp: true }, format: "+.0%" }, sizeRange: [40, 1400],
    tooltip: [{ field: "chokepoint_name", title: "Chokepoint" }, { field: "t_now", title: "Transits (last complete month)", format: "," }, { field: "yoy", title: "Year on year", format: "+.1%" }] }), []);
  // heat table
  const heat = useMemo(() => { const months = [...new Set((qHeat.rows || []).map((r) => fmtDate(r.period_start)))].sort().slice(-12); const by = {};
    (qHeat.rows || []).forEach((r) => { (by[r.chokepoint_name] = by[r.chokepoint_name] || {})[fmtDate(r.period_start)] = r.yoy; }); return { months, by }; }, [qHeat.rows]);
  const busiest = useMemo(() => mapData.filter((r) => r.t_now > 0).slice().sort((a, b) => b.t_now - a.t_now).slice(0, 8), [mapData]);
  const order = (qList.rows || []).map((r) => r.chokepoint_name);
  const cell = (v) => v == null ? { background: "transparent" } : { background: v >= 0 ? `rgba(47,194,186,${Math.min(0.85, 0.15 + Math.abs(v) * 1.6)})` : `rgba(224,137,58,${Math.min(0.85, 0.15 + Math.abs(v) * 1.6)})` };

  return (<>
    <div className="bar"><Select label="Chokepoint" value={cp} options={order.length ? order : [cp]} onChange={setCp} />
      <span className="chip">Selected: <b>{cp}</b></span></div>
    <div className="grid kpis">
      <Kpi loading={qMon.loading} label={`Transits, ${fmtMonth(lastM)}`} value={last ? fmtInt(last.transits) : "n/a"} delta={last ? dlt(last.transits_yoy_pct, "vs same month last year") : ""} tone={last ? tone(last.transits_yoy_pct) : ""} />
      <Kpi loading={qDay.loading} label="7-day average transits per day" value={lastDay ? fmtInt(lastDay.avg7) : "n/a"} delta={lastDay ? "to " + fmtDay(lastDay.date) : ""} />
      <Kpi loading={qMon.loading} label="Index vs 2023 average" value={last ? fmtNum(last.index_2023, 0) : "n/a"} delta="2023 monthly average = 100" />
      <Kpi loading={qMon.loading} label="Estimated transit capacity (tonnes)" value={last ? fmtBig(last.est_transit_capacity_tonnes) : "n/a"} delta={last ? dlt(last.capacity_yoy_pct, "vs last year") : ""} tone={last ? tone(last.capacity_yoy_pct) : ""} note="Estimate of vessel carrying capacity" />
      <Kpi loading={qAn.loading} label="Days flagged unusual, last 90 days" value={String(flagged90.length)} delta={`${nLow} low, ${nHigh} high`} note="Statistical flag, not an event" />
    </div>
    <div className="grid g2">
      <Card title={`Daily transits and 7-day average, ${cp}`} note="Last 18 weeks. Diamonds mark days that were unusual compared with the previous 28 days (a z-score of 3 or more, up or down). They are statistical flags, not confirmed disruptions." q={{ loading: qDay.loading || qAn.loading, error: qDay.error || qAn.error }} h={300}>
        <Chart spec={daySpec} data={day} height={300} tip={tipDay} hover={HOVER_DAY} /></Card>
      <Card title={`Monthly transits indexed to 2023, ${cp}`} note="Complete months only. Dashed line = 2023 monthly average. Describes level, not cause." q={qMon} h={300}>
        <Chart spec={monSpec} data={mon} height={300} tip={tipMon} hover={HOVER_MON} /></Card>
    </div>
    <div className="cols side">
      <Card title="Where the 28 chokepoints are" note="Bubble size = transits in the last complete month; colour = change versus the same month a year earlier (teal more, orange fewer). Click a row in the list to select a chokepoint." q={qMap} h={380}>
        <Chart spec={mapSpec} data={mapData} aspect={0.5} maxH={500} tip={tipMap} /></Card>
      <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
        <Card title={`Transits by vessel type, ${cp}`} note="Last 12 months. Bars show the number of transits; hover for each type's share." q={qType} h={200}><Chart spec={typeSpec} data={typeData} height={210} tip={tipType} /></Card>
        <Card title="Busiest chokepoints" note="Last complete month, with change versus a year earlier. Click to select." q={qMap} h={200}>
          <table className="mv"><thead><tr><th>Chokepoint</th><th>Transits</th><th>YoY</th></tr></thead>
            <tbody>{busiest.map((r) => <tr key={r.chokepoint_name} onClick={() => setCp(r.chokepoint_name)} style={{ cursor: "pointer", background: r.chokepoint_name === cp ? "#0f3555" : "transparent" }}><td>{r.chokepoint_name}</td><td title={fmtInt(r.t_now)}>{fmtInt(r.t_now)}</td><td className={r.yoy == null ? "" : r.yoy >= 0 ? "up" : "down"}>{fmtPct(r.yoy)}</td></tr>)}</tbody></table></Card>
      </div>
    </div>
    <Card title="Year-on-year change by chokepoint (last 12 complete months)" note="Teal = more transits than the same month a year earlier, orange = fewer. Click a row to select it. Cells are rounded to whole percent; hover for one decimal." q={{ loading: qHeat.loading || qList.loading, error: qHeat.error }} h={300}>
      <div style={{ overflowX: "auto" }}><table><thead><tr><th>Chokepoint</th>{heat.months.map((m) => <th key={m}>{fmtMonthShort(m)}</th>)}</tr></thead>
        <tbody>{order.map((n) => <tr key={n} onClick={() => setCp(n)} style={{ cursor: "pointer", background: n === cp ? "#0f3555" : "transparent" }}><td>{n}</td>{heat.months.map((m) => { const v = (heat.by[n] || {})[m]; return <td key={m} style={cell(v)} title={`${n}, ${fmtMonthShort(m)}: ${fmtPct(v)}`}>{v == null ? "–" : fmtPct0(v)}</td>; })}</tr>)}</tbody></table></div>
      <p className="note" style={{ marginTop: 6 }}>Column headings are months (Mon YY).</p></Card>
  </>);
}
export default function Dashboard() {
  const { q, meta } = useMeta();
  return (<Shell title="Chokepoint Monitoring" subtitle="Vessel transits through 28 straits and canals: recent daily pattern, monthly level against a 2023 reference, and which chokepoints changed most. Statistical flags are shown apart from confirmed events."
    meta={meta} source="chokepoint transits (e.g. the Suez Canal, Strait of Hormuz, Panama Canal)"
    prompts={["How did Suez Canal transits change in 2024 compared with 2023?", "Which chokepoints have the most days flagged as unusually low this year?", "Show daily Bab el-Mandeb transits for the last 90 days"]}
    defs={<ul><li><b>Transits</b>: ships passing a chokepoint (PortWatch, from ship tracking). Not delays or cargo value.</li><li><b>Estimated transit capacity</b>: carrying capacity of the ships that passed, in tonnes; an estimate, not cargo carried.</li><li><b>Index vs 2023</b>: monthly transits divided by the 2023 monthly average x 100. A reference level only; it says nothing about why transits changed.</li><li><b>Year on year</b>: same calendar month, complete months only.</li><li><b>Flagged unusual day</b>: a day whose transits differ from the previous 28 days by a z-score of 3 or more, at least 3 transits and at least 20%. A statistical flag, <b>not</b> a confirmed disruption; confirmed events are on the Supply Chain Disruptions page.</li><li>Port and chokepoint data end on different days; see the chips above.</li></ul>}>
    {q.error ? <div className="err">Could not load data freshness: {String(q.error.message || q.error)}</div> : meta ? <Body meta={meta} /> : <Skel h={400} />}
  </Shell>);
}
