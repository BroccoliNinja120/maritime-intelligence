const EV_COLORS = { "Tropical cyclone": "#5aa9ff", Flood: "#3fd0c9", Earthquake: "#f2a65a", Wildfire: "#e8734a", Drought: "#e8d36a", Volcano: "#b78cf5", Other: "#8fb0c8" };
const EV_TYPES = Object.keys(EV_COLORS);
const tipYear = (r) => `${r.event_year}, ${r.event_type}\nConfirmed events: ${fmtInt(r.event_count)}`;
const tipCty = (r) => `${r.country_label}\nEvents naming this country: ${fmtInt(r.event_count)}`;
// presentation only: an event with no country in the source reads "Other event (country not listed)" instead of "Other in null"
const evWhere = (type, country) => { const c = country == null ? "" : String(country).trim(); return c && !/^(null|undefined|nan)$/i.test(c) ? `${type} in ${c}` : `${type} event (country not listed)`; };
const tipEv = (r) => `${r.event_name}\n${evWhere(r.event_type, r.country)}\n${fmtDay(r.from_date)} to ${fmtDay(r.to_date)} (${r.duration_days} days)\nPorts listed by PortWatch: ${fmtInt(r.n_affectedports || 0)}`;
const tipAn = (r) => `${r.chokepoint_name}\nDays flagged: ${r.anomaly_days} (${r.low_days} low, ${r.high_days} high)\nTestable days: ${fmtInt(r.testable_days)}\nStatistical flags, not events`;
const pctU = (x) => fmtPct(x);

function Body({ meta }) {
  const [etype, setType] = useUrlState("type", "All types");
  const [year, setYear] = useUrlState("year", "All years");
  const [eid, setEid] = useUrlState("event", "");
  const WT = etype === "All types" ? "" : ` and event_type = '${sq(etype)}'`, WY = year === "All years" ? "" : ` and event_year = ${Number(year)}`;
  const W = `true${WT}${WY}`;
  const qYears = useQ("run: disruptions -> { group_by: event_year  aggregate: event_count  order_by: event_year }");
  const qByYear = useQ(`run: disruptions -> { where: true${WT}  group_by: event_year, event_type  aggregate: event_count  order_by: event_year, event_type }`);
  const qEvents = useQ(`run: disruptions -> { where: ${W}  group_by: eventid, event_name, event_type, country, from_date, to_date, duration_days, n_affectedports, lat, lon  order_by: from_date desc  limit: 200 }`);
  const qKpi = useQ(`run: disruptions -> { where: ${W}  aggregate: event_count, avg_duration_days, events_without_ports, latest_event_start }`);
  const qPortsHit = useQ(`run: disruption_ports -> { where: ${W}  aggregate: affected_ports }`);
  const qCty = useQ(`run: disruption_countries -> { where: ${W}  group_by: country_label is country_name  aggregate: event_count is events_naming  order_by: event_count desc, country_label  limit: 10 }`);
  const qAn = useQ(`run: chokepoint_anomalies -> { where: true${year === "All years" ? "" : ` and anomaly_year = ${Number(year)}`}  group_by: chokepoint_name  aggregate: anomaly_days, low_days, high_days, testable_days  order_by: anomaly_days desc, chokepoint_name  limit: 10 }`);
  const events = qEvents.rows || [];
  const E = events.find((e) => String(e.eventid) === String(eid)) || events.reduce((b, e) => ((e.n_affectedports || 0) > ((b && b.n_affectedports) || 0) ? e : b), null) || events[0];
  const EID = E ? Number(E.eventid) : null;
  const qWinAll = useQ(EID ? `run: disruption_windows -> { where: eventid = ${EID}  aggregate: event_port_pairs, calls_per_day_event, calls_per_day_prior_year, event_vs_prior_year, calls_per_day_pre28, event_vs_pre28 }` : "run: data_meta -> { select: port_data_end }");
  const qWin = useQ(EID ? `run: disruption_windows -> { where: eventid = ${EID}  group_by: port_name, port_country  aggregate: calls_per_day_event, calls_per_day_prior_year, event_vs_prior_year, calls_per_day_pre28, event_vs_pre28  order_by: calls_per_day_event desc, port_name  limit: 40 }` : "run: data_meta -> { select: port_data_end }");
  const qChoke = useQ(EID ? `run: disruption_chokepoints -> { where: eventid = ${EID}  group_by: chokepoint_name  aggregate: affected_chokepoints }` : "run: data_meta -> { select: port_data_end }");

  const years = (qYears.rows || []).map((r) => String(r.event_year));
  const byYear = useMemo(() => (qByYear.rows || []).map((r) => ({ ...r, event_year: String(r.event_year) })), [qByYear.rows]);
  const evMap = useMemo(() => events.filter((e) => e.lat != null && e.lon != null).map((e) => ({ ...e, size: Math.max(1, e.n_affectedports || 0) })), [events]);
  const k = (qKpi.rows || [])[0] || {}, ph = (qPortsHit.rows || [])[0] || {};
  const win = EID && qWinAll.rows && qWinAll.rows[0] && qWinAll.rows[0].event_port_pairs != null ? qWinAll.rows[0] : null;
  // "listed" = ports PortWatch names for the event; "pairs" = listed ports that have port-call data to compare (0 listed -> no-ports note; listed but 0 comparable -> separate note)
  const listed = E ? E.n_affectedports || 0 : 0, pairs = win ? win.event_port_pairs || 0 : 0, hasComp = !!win && pairs > 0;
  const bigGap = fmtDate(meta.port_data_end) > fmtDate(k.latest_event_start) ? Math.round((new Date(fmtDate(meta.port_data_end)) - new Date(fmtDate(k.latest_event_start))) / 86400000) : 0;

  const yearSpec = useMemo(() => ({ padding: { left: 46, right: 26, top: 8, bottom: 70 }, mark: { type: "bar" }, encoding: { x: { field: "event_year", type: "ordinal", title: null, axis: { labelAngle: 0 } }, y: { field: "event_count", type: "quantitative", title: "Confirmed events", stack: "zero" },
    color: { field: "event_type", type: "nominal", scale: { domain: EV_TYPES, range: EV_TYPES.map((t) => EV_COLORS[t]) }, legend: { title: null, orient: "bottom", columns: 3 } } } }), []);
  const ctyRows = useMemo(() => (qCty.rows || []).map((r) => ({ ...r, lbl: fmtInt(r.event_count) })), [qCty.rows]);
  const ctySpec = useMemo(() => rankSpec({ cat: "country_label", val: "event_count", rows: ctyRows, valTitle: "Events naming the country", left: 165 }), [ctyRows]);
  const mapSpec = useMemo(() => worldSpec({ sizeField: "size", sizeTitle: "Ports listed (min. 1)", colorField: "event_type", colorTitle: "Event type", colorScale: { type: "nominal", scale: { domain: EV_TYPES, range: EV_TYPES.map((t) => EV_COLORS[t]) } }, sizeRange: [30, 600], tooltip: [] }), []);
  const anRows = useMemo(() => (qAn.rows || []).map((r) => ({ ...r, lbl: fmtInt(r.anomaly_days) })), [qAn.rows]);
  const anSpec = useMemo(() => rankSpec({ cat: "chokepoint_name", val: "anomaly_days", rows: anRows, valTitle: "Days flagged unusual", left: 150, color: C.amber }), [anRows]);

  return (<>
    <div className="bar"><Select label="Event type" value={etype} options={["All types", ...EV_TYPES]} onChange={(v) => { setType(v); setEid(""); }} />
      <Select label="Year" value={year} options={["All years", ...years]} onChange={(v) => { setYear(v); setEid(""); }} />
      <span className="chip">Source: PortWatch confirmed disruption events</span></div>
    <p className="note">The newest event starts {fmtDay(k.latest_event_start)}, {bigGap} days before port data ends ({fmtDay(meta.port_data_end)}). A recent period with no listed events does not show that nothing happened. 44 of 132 events list no ports, so they cannot be compared with port activity.</p>
    <div className="grid kpis">
      <Kpi loading={qKpi.loading} label="Confirmed events" value={fmtInt(k.event_count)} delta={etype + ", " + year} />
      <Kpi loading={qPortsHit.loading} label="Distinct ports listed" value={fmtInt(ph.affected_ports)} delta="Ports named in these events" />
      <Kpi loading={qKpi.loading} label="Average duration" value={ok(k.avg_duration_days) ? fmtNum(k.avg_duration_days, 1) + " days" : "n/a"} delta="Start to end, inclusive" />
      <Kpi loading={qKpi.loading} label="Events with no ports listed" value={fmtInt(k.events_without_ports)} delta="Not comparable with port data" />
      <Kpi loading={qKpi.loading} label="Latest event start" value={fmtDay(k.latest_event_start)} delta="In this selection" />
    </div>
    <div className="grid g2">
      <Card title="Confirmed events per year, by type" note="Counts of events published by PortWatch (all years, selected type)." q={qByYear} h={280}><Chart spec={yearSpec} data={byYear} height={280} tip={tipYear} /></Card>
      <Card title="Countries named in the most events" note="Selected type and year. One event can name several countries and counts under each, so bars add up to more than the number of events." q={qCty} h={280}><Chart spec={ctySpec} data={ctyRows} height={Math.max(220, 48 + 24 * ctyRows.length)} tip={tipCty} /></Card>
    </div>
    <div className="grid g2">
      <Card title="Where events were centred" note="Bubble size = number of ports PortWatch lists (events with none shown smallest). Colour = event type." q={qEvents} h={320}><Chart spec={mapSpec} data={evMap} aspect={0.52} tip={tipEv} /></Card>
      <Card title="Events" note="Newest first. Click a row to see port activity around it." q={qEvents} h={320}>
        <div className="scroll" style={{ maxHeight: 380 }}><table><thead><tr><th>Event</th><th>Start</th><th>Days</th><th>Ports</th></tr></thead>
          <tbody>{events.map((e) => <tr key={e.eventid} onClick={() => setEid(String(e.eventid))} style={{ cursor: "pointer", background: E && e.eventid === E.eventid ? "#0f3555" : "transparent" }}><td title={evWhere(e.event_type, e.country)}>{e.event_name}</td><td>{fmtDay(e.from_date)}</td><td>{e.duration_days}</td><td>{e.n_affectedports || 0}</td></tr>)}</tbody></table></div></Card>
    </div>
    {E ? <Card title={`Port calls around: ${E.event_name}`} note={`${evWhere(E.event_type, E.country)}, ${fmtDay(E.from_date)} to ${fmtDay(E.to_date)}. Descriptive comparison of port calls at the ports PortWatch lists. Association, not impact: seasonality, holidays, other events and data gaps are not separated.`} q={qWinAll} h={160}>
      {hasComp ? <>
        <div className="grid kpis" style={{ marginBottom: 8 }}>
          <Kpi label="Ports compared" value={fmtInt(win.event_port_pairs)} delta="Listed by PortWatch" />
          <Kpi label="Calls per port-day during the event" value={fmtNum(win.calls_per_day_event, 2)} delta="Event window" />
          <Kpi label="Vs the same dates one year earlier" value={pctU(win.event_vs_prior_year)} delta={!ok(win.calls_per_day_prior_year) ? "No full prior-year window" : `${win.calls_per_day_prior_year.toFixed(2)} calls per port-day then`} tone={tone(win.event_vs_prior_year)} />
          <Kpi label="Vs the 28 days before" value={pctU(win.event_vs_pre28)} delta={!ok(win.calls_per_day_pre28) ? "No 28-day pre-period" : `${win.calls_per_day_pre28.toFixed(2)} calls per port-day then`} tone={tone(win.event_vs_pre28)} />
        </div>
        {qWin.error ? <div className="err">Could not load the port-level comparison: {String(qWin.error.message || qWin.error)}</div>
          : qWin.loading ? <Skel h={160} />
          : (qWin.rows || []).length === 0 ? <p className="note" style={{ color: C.amber }}>No port-level rows were returned for this event ({fmtInt(pairs)} ports are expected from the summary above). Select the event again to retry.</p>
          :         <div className="scroll" style={{ maxHeight: 300 }}><table><thead><tr><th>Port</th><th>Country</th><th>During</th><th>Year before</th><th>Change</th><th>28 days before</th><th>Change</th></tr></thead>
          <tbody>{(qWin.rows || []).map((r, i) => <tr key={i}><td>{r.port_name}</td><td>{r.port_country}</td><td>{fmtNum(r.calls_per_day_event, 2)}</td><td>{fmtNum(r.calls_per_day_prior_year, 2)}</td><td className={tone(r.event_vs_prior_year)}>{pctU(r.event_vs_prior_year)}</td><td>{fmtNum(r.calls_per_day_pre28, 2)}</td><td className={tone(r.event_vs_pre28)}>{pctU(r.event_vs_pre28)}</td></tr>)}</tbody></table></div>}
        {win.event_port_pairs < 5 ? <p className="note" style={{ color: C.amber, marginTop: 6 }}>Only {fmtInt(win.event_port_pairs)} port(s) are compared. With so few port-days, small counts swing the percentages widely (for example one missing call can read as -100%).</p> : null}
        <p className="note" style={{ marginTop: 6 }}>Values are calls per port-day. Change = event rate over comparison rate minus 1. Ports without a full comparison window show n/a.</p></>
        : listed > 0 ? <p className="note">PortWatch lists {fmtInt(listed)} port(s) for this event, but none has comparable port-call data in this dataset, so no comparison is shown.</p>
        : <p className="note">PortWatch lists no ports for this event, so there is nothing to compare with port activity.{(qChoke.rows || []).length ? ` It lists chokepoints instead: ${(qChoke.rows || []).map((r) => r.chokepoint_name).join(", ")}. See Chokepoint Monitoring.` : ""}</p>}
    </Card> : null}
    <section className="card" style={{ marginTop: 12, borderStyle: "dashed", borderColor: C.amber }}>
      <h3 style={{ color: C.amber }}>Statistical anomalies (NOT confirmed events)</h3>
      <p className="note">Days when chokepoint transits were unusual versus the previous 28 days (z-score of 3 or more, a difference of at least 3 transits and at least 20%). Computed by this project, separate from PortWatch's event list and never matched to it. A flag is not a disruption, and a fall in transits or port calls is not evidence of one.{year === "All years" ? "" : ` Showing ${year}.`}</p>
      {qAn.error ? <div className="err">Could not load: {String(qAn.error.message || qAn.error)}</div> : qAn.loading ? <Skel h={240} /> : <Chart spec={anSpec} data={anRows} height={Math.max(220, 48 + 24 * anRows.length)} tip={tipAn} />}
    </section>
  </>);
}
export default function Dashboard() {
  const { q, meta } = useMeta();
  return (<Shell title="Supply Chain Disruptions" subtitle="What disruption events has PortWatch confirmed, where, and what did port calls look like around them? Confirmed events and statistical anomalies are kept apart."
    meta={meta} source="confirmed disruption events and port activity around them"
    prompts={["Which tropical cyclones affected the most ports in 2023?", "How did port calls at the ports named in Typhoon events compare with the same dates a year earlier?", "How many events does PortWatch list for floods by year?"]}
    defs={<ul><li><b>Confirmed event</b>: an event published by IMF PortWatch (cyclone, flood, earthquake, wildfire, drought, volcano, other), with dates and, for 88 of 132, listed ports. Alert level is not used because 131 of 132 are RED.</li><li><b>Ports listed</b>: ports PortWatch names for the event. A few events name chokepoints instead; these appear in the event panel.</li><li><b>Event window comparison</b>: calls per port-day at the listed ports during the event, over the same dates one year earlier, and over the 28 days before. Only ports with the full comparison window count. It is descriptive: it cannot separate the event from seasonality, holidays, other disruptions or data gaps. Never read it as damage or cause.</li><li><b>Statistical anomaly</b>: a day with unusual chokepoint transits compared with the previous 28 days. Not an event; shown in its own panel.</li><li>Events end about {"3.5"} months before port data ends.</li></ul>}>
    {q.error ? <div className="err">Could not load data freshness: {String(q.error.message || q.error)}</div> : meta ? <Body meta={meta} /> : <Skel h={400} />}
  </Shell>);
}
