const VT_LABEL = { container: "Container", dry_bulk: "Dry bulk", general_cargo: "General cargo", roro: "Ro-Ro", tanker: "Tanker" };
const mo = fmtMonth;
const HOVER_CALLS = { x: { field: "period_start", type: "temporal" }, y: { field: "calls", type: "quantitative" } };
const HOVER_TON = { x: { field: "period_start", type: "temporal" }, y: { field: "tonnes_m", type: "quantitative" } };
const HOVER_WK = { x: { field: "period_start", type: "temporal" }, y: { field: "calls", type: "quantitative" } };
const tipCalls = (r) => `${mo(r.period_start)}\nPort calls: ${fmtInt(r.calls)}\nYear on year: ${fmtPct(r.calls_yoy_pct)}\nIndex (2019 = 100): ${fmtNum(r.index_2019, 1)}`;
const tipTon = (r) => `${mo(r.period_start)}\n${r.flow}: ${fmtBig(r.tonnes_m * 1e6)} tonnes (estimated)`;
const tipVes = (r) => `${r.type}\nPort calls (12 months): ${fmtInt(r.calls)}\nShare of calls: ${(r.share * 100).toFixed(1)}%\nEstimated tonnes: ${fmtBig(r.tonnes)}`;
const tipWk = (r) => `Week of ${fmtDay(r.period_start)}\nPort calls: ${fmtInt(r.calls)}\nVs same week last year: ${fmtPct(r.yoy_calls)}`;
const tipPeer = (r) => `${r.port_name}\nEst. trade tonnes (12 months): ${fmtBig(r.tonnes_now)}\nPort calls (12 months): ${fmtInt(r.calls_now)}\n${r.sel ? "Selected port" : "Other port in the country"}`;
const yoyOf = (a, b) => (b ? a / b - 1 : null);

function Body({ meta }) {
  const [country, setCountry] = useUrlState("country", "The Netherlands");
  const [pid, setPid] = useUrlState("port", "");
  const lastM = fmtDate(meta.last_complete_month), last12 = addMonths(lastM, -11), prev12 = addMonths(lastM, -23), wk26 = addDays(fmtDate(meta.last_complete_week), -25 * 7);
  const K = sq(country);
  const qCty = useQ("run: country_activity -> { where: is_complete  group_by: country  aggregate: calls  order_by: country }");
  const qPorts = useQ(`run: port_activity -> { where: is_complete and country = '${K}' and period_start >= @${prev12}  group_by: portid, port_name, lat is port.lat, lon is port.lon  aggregate: calls_now is calls { where: period_start >= @${last12} }, calls_prev is calls { where: period_start < @${last12} }, tonnes_now is est_trade_tonnes { where: period_start >= @${last12} }, tonnes_prev is est_trade_tonnes { where: period_start < @${last12} }  order_by: tonnes_now desc, port_name  limit: 60 }`);
  const ports = qPorts.rows || [];
  const X = ports.find((p) => p.portid === pid) ? pid : (ports[0] ? ports[0].portid : null);
  const cur = ports.find((p) => p.portid === X);
  if (!X) return (<><div className="bar"><Select label="Country" value={country} options={(qCty.rows || []).map((r) => r.country)} onChange={(v) => { setCountry(v); setPid(""); }} /></div>{qPorts.error ? <div className="err">{String(qPorts.error.message || qPorts.error)}</div> : qPorts.loading ? <Skel h={300} /> : <p className="note">No ports with complete data found for this country.</p>}</>);
  return <PortBody meta={meta} country={country} setCountry={(v) => { setCountry(v); setPid(""); }} setPid={setPid} qCty={qCty} ports={ports} X={X} cur={cur} qPortsLoading={qPorts.loading} last12={last12} wk26={wk26} K={K} />;
}

function PortBody({ meta, country, setCountry, setPid, qCty, ports, X, cur, last12, wk26, K }) {
  const qInfo = useQ(`run: ports -> { where: portid = '${X}'  select: port_name, country, region, top_industry, is_core_port, first_call_date }`);
  const qRankW = useQ(`run: port_activity -> { where: is_complete and period_start >= @${last12}  group_by: portid  aggregate: est_trade_tonnes  calculate: rank_world is rank()  order_by: est_trade_tonnes desc } -> { where: portid = '${X}'  select: portid, est_trade_tonnes, rank_world }`);
  const qRankC = useQ(`run: port_activity -> { where: is_complete and country = '${K}' and period_start >= @${last12}  group_by: portid  aggregate: est_trade_tonnes  calculate: rank_country is rank()  order_by: est_trade_tonnes desc } -> { where: portid = '${X}'  select: portid, rank_country }`);
  const qMon = useQ(`run: port_baseline -> { where: is_complete and portid = '${X}'  group_by: period_start  aggregate: calls, est_import_tonnes, est_export_tonnes  aggregate: base_2019 is all(calls_2019) / 12  aggregate: index_2019 is calls / (all(calls_2019) / 12) * 100  aggregate: calls_yoy_pct is yoy_calls  order_by: period_start }`);
  const qVes = useQ(`run: port_activity_vessel -> { where: is_complete and portid = '${X}' and period_start >= @${last12}  group_by: vessel_type  aggregate: calls_by_type, est_import_tonnes, est_export_tonnes }`);
  const qWk = useQ(`run: port_activity_weekly -> { where: is_complete and portid = '${X}' and period_start >= @${wk26}  group_by: period_start  aggregate: calls, yoy_calls  order_by: period_start }`);

  const info = (qInfo.rows || [])[0];
  const mon = useMemo(() => (qMon.rows || []).map((r) => ({ ...r, period_start: fmtDate(r.period_start) })), [qMon.rows]);
  const lastRow = mon[mon.length - 1];
  const has2019 = lastRow && lastRow.base_2019 > 0;
  const tons = useMemo(() => mon.flatMap((r) => [{ period_start: r.period_start, flow: "Estimated imports", tonnes_m: r.est_import_tonnes / 1e6 }, { period_start: r.period_start, flow: "Estimated exports", tonnes_m: r.est_export_tonnes / 1e6 }]), [mon]);
  const ves = useMemo(() => { const rows = qVes.rows || []; const tot = rows.reduce((a, r) => a + r.calls_by_type, 0); return rows.map((r) => ({ type: VT_LABEL[r.vessel_type] || r.vessel_type, calls: r.calls_by_type, share: tot ? r.calls_by_type / tot : 0, tonnes: r.est_import_tonnes + r.est_export_tonnes, lbl: fmtInt(r.calls_by_type) })).sort((a, b) => b.calls - a.calls); }, [qVes.rows]);
  const imp = (qVes.rows || []).reduce((a, r) => a + r.est_import_tonnes, 0), exp = (qVes.rows || []).reduce((a, r) => a + r.est_export_tonnes, 0);
  const wk = useMemo(() => (qWk.rows || []).map((r) => ({ ...r, period_start: fmtDate(r.period_start) })), [qWk.rows]);
  const peers = useMemo(() => { const top = new Set(ports.slice().sort((a, b) => (b.tonnes_now || 0) - (a.tonnes_now || 0)).slice(0, 3).map((p) => p.portid));
    // labels: the selected port always; the largest others only when they are not close to a label already placed (avoids overlapping labels)
    const bb = fitBox(ports), tx = bb ? Math.max((bb[2] - bb[0]) * 1.25 + 1.5, 7) * 0.12 : 0, ty = bb ? Math.max((bb[3] - bb[1]) * 1.25 + 1, 4) * 0.1 : 0; const lab = new Set(); const placed = [];
    const cand = [ports.find((p) => p.portid === X), ...ports.slice().sort((a, b) => (b.tonnes_now || 0) - (a.tonnes_now || 0)).filter((p) => top.has(p.portid))].filter(Boolean);
    cand.forEach((p) => { if (!placed.some((q) => Math.abs(q.lon - p.lon) < tx && Math.abs(q.lat - p.lat) < ty)) { placed.push(p); lab.add(p.portid); } });
    // large bubbles are drawn first and the selected port last, so smaller or selected markers are never hidden under larger ones
    return ports.map((p) => ({ ...p, sel: p.portid === X ? "Selected port" : "Other ports in the country", lbl: lab.has(p.portid) ? p.port_name : "" })).sort((a, b) => (a.sel === "Selected port") - (b.sel === "Selected port") || (b.tonnes_now || 0) - (a.tonnes_now || 0)); }, [ports, X]);
  const bbox = useMemo(() => fitBox(ports), [ports]);
  const outside = useMemo(() => bbox ? ports.filter((p) => ok(p.lon) && ok(p.lat) && (p.lon < bbox[0] - 1.5 || p.lon > bbox[2] + 1.5 || p.lat < bbox[1] - 1.5 || p.lat > bbox[3] + 1.5)).length : 0, [ports, bbox]);
  const late = info && info.first_call_date && fmtDate(info.first_call_date) > "2019-03-31";
  const dom = ves[0];

  const callSpec = useMemo(() => ({ layer: [
    { transform: [{ filter: "datum.base_2019 > 0" }], mark: { type: "rule", color: C.amber, strokeDash: [5, 4] }, encoding: { y: { field: "base_2019", type: "quantitative" } } },
    { mark: { type: "line", color: C.teal, strokeWidth: 2 }, encoding: { x: { field: "period_start", type: "temporal", title: null }, y: { field: "calls", type: "quantitative", title: "Port calls per month", scale: { zero: false } } } }] }), []);
  const tonSpec = useMemo(() => ({ mark: { type: "line", strokeWidth: 2 }, encoding: { x: { field: "period_start", type: "temporal", title: null }, y: { field: "tonnes_m", type: "quantitative", title: "Estimated tonnes (millions)" },
    color: { field: "flow", type: "nominal", scale: { domain: ["Estimated imports", "Estimated exports"], range: [C.blue, C.amber] }, legend: { title: null, orient: "bottom" } } } }), []);
  const vesSpec = useMemo(() => rankSpec({ cat: "type", val: "calls", rows: ves, valTitle: "Port calls", left: 92, barColor: { field: "type", type: "nominal", scale: { domain: Object.keys(TYPE_COLORS), range: Object.values(TYPE_COLORS) }, legend: null } }), [ves]);
  const wkSpec = useMemo(() => ({ mark: { type: "area", line: { color: C.teal }, color: "rgba(63,208,201,0.25)" }, encoding: { x: { field: "period_start", type: "temporal", title: null, scale: { padding: 6 }, axis: { format: "%d %b %y", tickCount: 5 } }, y: { field: "calls", type: "quantitative", title: "Port calls per week", scale: { zero: false } } } }), []);
  const mapSpec = useMemo(() => worldSpec({ bbox, labelField: "lbl", sizeField: "tonnes_now", sizeTitle: "Est. trade tonnes, last 12 months", colorField: "sel", colorTitle: "Port",
    colorScale: { type: "nominal", scale: { domain: ["Selected port", "Other ports in the country"], range: [C.amber, C.teal] } }, sizeRange: [30, 900], tooltip: [] }), [bbox]);

  const sel = cur || {};
  const rankW = (qRankW.rows || [])[0], rankC = (qRankC.rows || [])[0];
  const impShare = imp + exp > 0 ? imp / (imp + exp) : null;
  return (<>
    <div className="bar"><Select label="Country" value={country} options={(qCty.rows || []).map((r) => r.country)} onChange={setCountry} />
      <label>Port<select id="mi-port" name="port" value={X} onChange={(e) => setPid(e.target.value)} aria-label="Port">{ports.map((p) => <option key={p.portid} value={p.portid}>{p.port_name}</option>)}</select></label>
      {info ? <><span className="chip">{info.region}</span><span className="chip">Top industry <b>{info.top_industry || "Unclassified"}</b></span>
        <span className="chip">{info.is_core_port ? "Core port (reporting since before Apr 2019)" : <>Reporting began <b>{fmtDay(info.first_call_date)}</b></>}</span></> : null}</div>
    {late ? <p className="note" style={{ color: C.amber }}>This port started reporting after March 2019, so 2019 comparisons are not available and early year-on-year values are missing.</p> : null}
    <div className="grid kpis">
      <Kpi loading={!cur} label="Port calls, last 12 months" value={fmtInt(sel.calls_now)} delta={dlt(yoyOf(sel.calls_now, sel.calls_prev), "vs the 12 before")} tone={tone(yoyOf(sel.calls_now, sel.calls_prev))} />
      <Kpi loading={!cur} label="Estimated trade tonnes, last 12 months" value={fmtBig(sel.tonnes_now)} delta={dlt(yoyOf(sel.tonnes_now, sel.tonnes_prev), "vs the 12 before")} tone={tone(yoyOf(sel.tonnes_now, sel.tonnes_prev))} note="Imports + exports, modelled estimate" />
      <Kpi loading={qVes.loading} label="Estimated import share of tonnes" value={impShare == null ? "n/a" : (impShare * 100).toFixed(0) + "%"} delta={impShare == null ? "" : `${(100 - impShare * 100).toFixed(0)}% exports`} note="Last 12 months" />
      <Kpi loading={qRankW.loading || qRankC.loading} label="Rank by estimated tonnes" value={rankC ? "#" + rankC.rank_country : "n/a"} delta={rankW ? `in ${country}; #${rankW.rank_world} worldwide` : `in ${country}`} />
      <Kpi loading={qMon.loading} label="Index vs 2019 average (calls)" value={has2019 ? fmtNum(lastRow.index_2019, 0) : "n/a"} delta={has2019 ? `${mo(lastRow.period_start)}; 2019 monthly average = 100` : "No full 2019 baseline"} />
    </div>
    <div className="grid g2">
      <Card title="Monthly port calls" note="Complete months. Dashed amber line = this port's 2019 monthly average (when it reported in 2019)." q={qMon} h={280}><Chart spec={callSpec} data={mon} height={280} tip={tipCalls} hover={HOVER_CALLS} /></Card>
      <Card title="Estimated imports and exports (tonnes)" note="Modelled from ship-tracking data; not customs statistics." q={qMon} h={280}><Chart spec={tonSpec} data={tons} height={280} tip={tipTon} hover={HOVER_TON} /></Card>
    </div>
    <div className="grid g3">
      <Card title="Port calls by vessel type, last 12 months" note={dom ? `Bars show the number of port calls; hover for each type's share. ${dom.type} ships are ${(dom.share * 100).toFixed(0)}% of calls.` : "Bars show the number of port calls."} q={qVes} h={200}><Chart spec={vesSpec} data={ves} height={200} tip={tipVes} /></Card>
      <Card title="Last 26 weeks" note="Weekly port calls (complete weeks)." q={qWk} h={200}><Chart spec={wkSpec} data={wk} height={200} tip={tipWk} hover={HOVER_WK} /></Card>
      <Card title="Peers in the country" note="Last 12 months vs the 12 before. Click a row to select." q={{ loading: qCty.loading, error: null }} h={200}>
        <div className="scroll" style={{ maxHeight: 250 }}><table><thead><tr><th>Port</th><th>Calls</th><th>YoY</th><th>Est. tonnes</th></tr></thead>
          <tbody>{ports.slice(0, 30).map((p) => { const y = yoyOf(p.calls_now, p.calls_prev); return <tr key={p.portid} onClick={() => setPid(p.portid)} style={{ cursor: "pointer", background: p.portid === X ? "#0f3555" : "transparent" }}><td>{p.port_name}</td><td>{fmtInt(p.calls_now)}</td><td className={tone(y)}>{fmtPct(y)}</td><td title={fmtInt(p.tonnes_now) + " t (estimated)"}>{fmtCompact(p.tonnes_now)}</td></tr>; })}</tbody></table></div></Card>
    </div>
    <Card title={`Ports in ${country}`} note={`Bubble size = estimated trade tonnes in the last 12 months; amber = selected port; labels show the selected port and the three largest. Coastline: Natural Earth 50 m outline, so a few ports may sit slightly off the shore.${outside ? ` ${outside} port${outside > 1 ? "s" : ""} lie outside this frame (distant territories or outliers) and are listed in the table.` : ""}`} q={qPortsStub(ports)} h={360}><Chart spec={mapSpec} data={peers} aspect={0.5} maxH={400} tip={tipPeer} /></Card>
  </>);
}
const qPortsStub = (ports) => ({ loading: !ports.length, error: null });
export default function Dashboard() {
  const { q, meta } = useMeta();
  return (<Shell title="Port Intelligence" subtitle="How is one port doing against its own history and its peers? Pick a country and a port: calls, estimated tonnes, vessel mix, recent weeks and rank."
    meta={meta} source="a specific port (e.g. Rotterdam, Singapore, Los Angeles)"
    prompts={["How did Rotterdam's container calls change in 2025 compared with 2024?", "Which ports in Japan had the biggest fall in calls over the last 12 months?", "Compare Singapore and Shanghai estimated tonnes in 2025"]}
    defs={<ul><li><b>Port call</b>: a ship arriving at the port (from ship tracking); not congestion or waiting time.</li><li><b>Last 12 months</b>: the latest 12 complete months; <b>vs the 12 before</b> compares with the 12 months preceding them. Partial months are excluded.</li><li><b>Estimated tonnes</b>: modelled imports plus exports, not customs statistics. Import share is an estimate too.</li><li><b>Rank</b>: position by estimated tonnes over the last 12 months, among ports in the country and among all {"2,071"} ports. Estimated values can be revised.</li><li><b>Index vs 2019</b>: calls in the latest month over the port's 2019 monthly average x 100. Only for ports reporting throughout 2019; a reference level, not an explanation.</li><li>Ports added after March 2019 are flagged because their early history is not comparable.</li></ul>}>
    {q.error ? <div className="err">Could not load data freshness: {String(q.error.message || q.error)}</div> : meta ? <Body meta={meta} /> : <Skel h={400} />}
  </Shell>);
}
