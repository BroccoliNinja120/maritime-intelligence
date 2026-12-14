// ===== shared layer (inlined into every dashboard by scripts/build_dashboards.py) =====
const LAND = /*LAND*/null/*END*/;
const C = { bg: "#06121f", card: "#0b2036", border: "#17405f", text: "#e6f1fb", muted: "#a8c3d9", teal: "#3fd0c9",
  blue: "#5aa9ff", amber: "#f2a65a", grid: "#14324d", sea: "#081a2c", land: "#15385a" };
const TYPE_COLORS = { Container: "#3fd0c9", "Dry bulk": "#5aa9ff", "General cargo": "#b78cf5", "Ro-Ro": "#f2a65a", Tanker: "#e8d36a" };
const DASH = ["Global Maritime Overview", "Chokepoint Monitoring", "Port Intelligence", "Supply Chain Disruptions"];
const CSS = `
.mi .navhint{font-size:12px;color:${C.muted};margin:0 0 10px}.mi .navhint b{color:${C.text}}
.mi{background:${C.bg};color:${C.text};font-family:system-ui,-apple-system,"Segoe UI",sans-serif;padding:16px 18px 28px;min-height:100vh;box-sizing:border-box}
.mi *{box-sizing:border-box}
.mi h1{font-size:24px;margin:0;letter-spacing:.2px}
.mi .sub{color:${C.muted};font-size:13px;margin:4px 0 12px;max-width:900px;line-height:1.4}
.mi .bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 14px}
.mi .chip{background:#0a2a45;border:1px solid ${C.border};border-radius:999px;padding:4px 10px;font-size:12px;color:${C.muted}}
.mi .chip b{color:${C.text};font-weight:600}
.mi label{font-size:12px;color:${C.muted};display:flex;align-items:center;gap:6px}
.mi select{background:#0a2a45;color:${C.text};border:1px solid ${C.border};border-radius:8px;padding:6px 8px;font-size:13px}
.mi .grid{display:grid;gap:12px;margin-bottom:12px}
.mi .kpis{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
.mi .g2{grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))}
.mi .g3{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}
.mi .card{background:${C.card};border:1px solid ${C.border};border-radius:12px;padding:12px 14px;min-width:0}
.mi .card h3{font-size:15px;margin:0 0 2px}
.mi .note{color:${C.muted};font-size:12px;margin:0 0 8px;line-height:1.35}
.mi .kpi .lab{color:${C.muted};font-size:12px}
.mi .kpi .val{font-size:26px;font-weight:650;margin:2px 0;font-variant-numeric:tabular-nums}
.mi .kpi .dl{font-size:12px;color:${C.muted}}
.mi .kpi .dl.up,.mi .up{color:${C.teal}} .mi .kpi .dl.down,.mi .down{color:${C.amber}}
.mi .skel{border-radius:8px;background:linear-gradient(90deg,#0d2a45 25%,#133a5c 50%,#0d2a45 75%);background-size:200% 100%;animation:mish 1.3s infinite}
@keyframes mish{to{background-position:-200% 0}}
.mi .err{color:#ffb4a8;font-size:13px;padding:8px;border:1px solid #6b2b22;border-radius:8px}
.mi table{border-collapse:collapse;width:100%;font-size:12px;font-variant-numeric:tabular-nums}
.mi th{white-space:nowrap;color:${C.muted};font-weight:500;text-align:right;padding:3px 4px;position:sticky;top:0;background:${C.card}}
.mi td{padding:3px 4px;text-align:right;border-top:1px solid ${C.grid}}
.mi th:first-child,.mi td:first-child{text-align:left;white-space:nowrap}
.mi .scroll{overflow:auto;max-height:420px}
.mi details{margin-top:8px;color:${C.muted};font-size:12px;line-height:1.5}
.mi details summary{cursor:pointer;color:${C.text}}
.mi footer{margin-top:16px;color:${C.muted};font-size:12px;line-height:1.5}
.mi .claude{border:1px dashed ${C.border};border-radius:10px;padding:8px 10px;margin-top:10px}
.mi code{background:#0a2a45;padding:1px 5px;border-radius:4px;font-size:11px}
@media (max-width:560px){.mi{padding:12px 10px}.mi h1{font-size:19px}.mi .kpi .val{font-size:22px}}
`;
const ok = (x) => typeof x === "number" && Number.isFinite(x);
const fmtInt = (n) => ok(n) ? Math.round(n).toLocaleString("en-US") : "n/a";
const fmtBig = (n) => { if (!ok(n)) return "n/a"; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2) + " bn" : a >= 1e6 ? (n / 1e6).toFixed(1) + " m" : fmtInt(n); };
const fmtPct = (x) => ok(x) ? (x >= 0 ? "+" : "\u2212") + Math.abs(x * 100).toFixed(1) + "%" : "n/a";
const fmtNum = (x, d = 1) => ok(x) ? x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "n/a";
const fmtDate = (d) => d ? String(d).slice(0, 10) : "n/a";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtMonth = (d) => { const t = fmtDate(d); return t === "n/a" ? t : MON[+t.slice(5, 7) - 1] + " " + t.slice(0, 4); };
const fmtMonthShort = (d) => { const t = fmtDate(d); return t === "n/a" ? t : MON[+t.slice(5, 7) - 1] + " " + t.slice(2, 4); };
const fmtDay = (d) => { const t = fmtDate(d); return t === "n/a" ? t : +t.slice(8, 10) + " " + MON[+t.slice(5, 7) - 1] + " " + t.slice(0, 4); };
// KPI sub-line for a change: signed % plus the comparison, or a plain statement when no comparison exists
const dlt = (x, what, none = "No comparison available") => ok(x) ? fmtPct(x) + " " + what : none;
const sq = (s) => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
const ymd = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(String(s).slice(0, 10) + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const addMonths = (s, n) => { const d = new Date(String(s).slice(0, 10) + "T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return ymd(d); };

function useQ(malloy) {
  const r = useQuery({ malloy, givens: {} });
  return { rows: r.rows || null, loading: r.loading !== false && !r.rows && !r.error, error: r.error, truncated: r.truncated };
}
function Skel({ h = 180 }) { return <div className="skel" style={{ height: h }} role="status" aria-label="Loading" />; }
function Card({ title, note, q, h = 180, children, style }) {
  const loading = q ? q.loading : false, error = q ? q.error : null;
  return (<section className="card" style={style}>
    <h3>{title}</h3>{note ? <p className="note">{note}</p> : null}
    {error ? <div className="err">Could not load: {String(error.message || error)}</div> : loading ? <Skel h={h} /> : children}
    {q && q.truncated ? <p className="note">Showing the first rows only (row limit reached).</p> : null}
  </section>);
}
function Kpi({ label, value, delta, tone, note, loading }) {
  return (<div className="card kpi"><div className="lab">{label}</div>
    {loading ? <Skel h={34} /> : <div className="val">{value}</div>}
    <div className={"dl " + (tone || "")}>{loading ? " " : delta}</div>{note ? <div className="note" style={{ margin: 0 }}>{note}</div> : null}</div>);
}
const tone = (x) => !ok(x) ? "" : x >= 0 ? "up" : "down";
const mkType = (m) => (typeof m === "string" ? m : m && m.type);
// Vega-Lite tooltips need a handler the dashboard runtime does not install, so each mark carries its text in aria-label
// (via the `description` channel) and Chart shows it in its own tooltip box. `tip(row)` builds the text; `hover` adds an
// invisible point layer so line charts get per-point tooltips.
function decorate(node, hover) {
  const n = { ...node };
  if (n.layer) n.layer = n.layer.map((l) => decorate(l)).concat(hover ? [{ mark: { type: "point", opacity: 0, size: 220 }, encoding: { x: hover.x, y: hover.y, description: { field: "_tip", type: "nominal" } } }] : []);
  else if (["bar", "rect", "circle", "point", "text"].includes(mkType(n.mark)) && n.encoding && !n.encoding.description) n.encoding = { ...n.encoding, description: { field: "_tip", type: "nominal" } };
  else if (hover && n.mark) return { layer: [n, { mark: { type: "point", opacity: 0, size: 220 }, encoding: { x: hover.x, y: hover.y, description: { field: "_tip", type: "nominal" } } }] };
  return n;
}
// Robust fit box for a set of points: trims 3% at each end when there are many points so far-flung outliers (e.g. Hawaii) do not zoom the map out.
function fitBox(pts) {
  const xs = pts.map((p) => p.lon).filter(ok).sort((a, b) => a - b), ys = pts.map((p) => p.lat).filter(ok).sort((a, b) => a - b);
  if (!xs.length) return null; const t = xs.length >= 15 ? Math.floor(xs.length * 0.03) : 0;
  return [xs[t], ys[t], xs[xs.length - 1 - t], ys[ys.length - 1 - t]];
}
function Chart({ spec, data, height = 260, aspect, tip, hover, maxH = 440 }) {
  const ref = useRef(null); const [w, setW] = useState(320); const [tp, setTp] = useState(null);
  useEffect(() => { const el = ref.current; if (!el) return; setW(Math.max(220, el.clientWidth));
    if (typeof ResizeObserver === "undefined") return; const ro = new ResizeObserver((e) => setW(Math.max(220, Math.floor(e[0].contentRect.width)))); ro.observe(el); return () => ro.disconnect(); }, []);
  const isMap = !!(spec.projection && spec.projection.auto);
  const narrow = w < 430;
  // exact layout: plot width = container width minus padding, so nothing overflows the card
  const pad = useMemo(() => { const d = isMap ? { left: 6, right: 8, top: 2, bottom: w < 760 ? 30 : 18 } : { left: 46, right: 18, top: 8, bottom: narrow ? 64 : 40 };
    const o = { ...d, ...(spec.padding || {}) }; if (narrow && !isMap && o.left > 112) o.left = 112; if (!isMap) o.right = Math.max(o.right, 30); return o; }, [spec, isMap, narrow, w < 760]);
  const W = Math.max(120, w - pad.left - pad.right - 2);
  const H = aspect ? Math.min(maxH, Math.max(200, Math.round(W * aspect))) : height;
  const clean = (r) => { const o = {}; for (const k in r) o[k] = typeof r[k] === "number" && !Number.isFinite(r[k]) ? null : r[k]; return o; };
  const rows = useMemo(() => (data ? data.map((r) => (tip ? { ...clean(r), _tip: tip(clean(r)) } : clean(r))) : data), [data, tip]);
  const spec1 = useMemo(() => (narrow && spec.layer ? { ...spec, layer: spec.layer.filter((l) => mkType(l.mark) !== "text") } : spec), [spec, narrow]);
  const base = useMemo(() => (tip ? decorate(spec1, hover) : spec1), [spec1, tip, hover]);
  const my = (d) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-80, Math.min(80, d)) * Math.PI / 360)));
  const projFor = () => { const bb = spec.projection.bbox; if (!bb) return { type: "equalEarth", scale: Math.min(W / 5.45, H / 2.75), translate: [W / 2, H / 2] };
    // regional view: at least 14 x 8 degrees so small countries show their neighbourhood, with a little margin
    const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, sx = Math.max(bb[2] - bb[0] + 3, 14), sy = Math.max(bb[3] - bb[1] + 3, 8);
    const xr = sx * Math.PI / 180, yr = Math.abs(my(cy + sy / 2) - my(cy - sy / 2));
    return { type: "mercator", scale: Math.min(2200, Math.min(W / xr, H / yr)), center: [cx, cy], translate: [W / 2, H / 2] }; };
  const sp = isMap ? { ...base, projection: projFor() } : base;
  const full = useMemo(() => ({ background: "transparent", autosize: { type: "pad", contains: "padding" }, ...sp, padding: pad, width: W, height: H,
    config: { view: { stroke: null }, axisX: { labelFlush: true, labelOverlap: true, labelFlushOffset: 2 }, axisQuantitative: { tickCount: Math.min(6, Math.max(2, Math.floor(W / 80))) },
      axis: { labelColor: C.muted, titleColor: C.muted, gridColor: C.grid, domainColor: C.border, tickColor: C.border, labelFontSize: 12, titleFontSize: 12, titlePadding: 8 },
      axisY: { labelLimit: pad.left > 60 ? pad.left - 12 : 200 },
      legend: { labelColor: C.muted, titleColor: C.muted, labelFontSize: 12, titleFontSize: 12, labelLimit: 170, ...(narrow ? { columns: 1 } : {}), ...(isMap && w < 760 ? { layout: { bottom: { anchor: "start", direction: "vertical", center: false, margin: 6 } } } : {}) }, title: { color: C.text } } }), [sp, W, H, narrow, pad]);
  const onMove = (e) => { const t = e.target && e.target.closest ? e.target.closest("[aria-label]") : null; const txt = t && t.getAttribute("aria-label");
    if (!txt || txt.indexOf("\n") < 0 && txt.length < 3) { if (tp) setTp(null); return; }
    const box = ref.current.getBoundingClientRect(); setTp({ x: Math.min(e.clientX - box.left + 12, Math.max(0, box.width - 230)), y: e.clientY - box.top + 14, txt }); };
  return <div ref={ref} style={{ width: "100%", overflow: "hidden", position: "relative" }} onMouseMove={tip ? onMove : undefined} onMouseLeave={() => setTp(null)}>
    <VegaChart spec={full} data={rows} />
    {tp ? <div role="tooltip" style={{ position: "absolute", left: tp.x, top: tp.y, background: "#04101c", border: `1px solid ${C.teal}`, borderRadius: 8, padding: "6px 9px", fontSize: 12, lineHeight: 1.4, whiteSpace: "pre-line", pointerEvents: "none", zIndex: 5, maxWidth: 230, boxShadow: "0 4px 14px rgba(0,0,0,.5)" }}>{tp.txt}</div> : null}
  </div>;
}
function Select({ label, value, options, onChange }) {
  return (<label>{label}<select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>);
}
// world map: coastline + bubbles; size legend always shown
function worldSpec({ colorColumns = 3, bbox, sizeField, sizeTitle, colorField, colorTitle, colorScale, tooltip, sizeRange = [10, 700], nameField }) {
  const enc = { longitude: { field: "lon", type: "quantitative" }, latitude: { field: "lat", type: "quantitative" },
    size: { field: sizeField, type: "quantitative", scale: { range: sizeRange, zero: true }, legend: { title: sizeTitle, symbolFillColor: "transparent", symbolStrokeColor: C.muted, orient: "bottom", direction: "horizontal", offset: 4, titleLimit: 320, columns: 4, tickCount: 4, labelExpr: "datum.value == 0 ? '0' : format(datum.value, '~s')" } },
    tooltip };
  enc.color = colorField ? { field: colorField, type: colorScale.type || "quantitative", scale: { interpolate: "lab", ...colorScale.scale }, legend: { title: colorTitle, titleLimit: 320, columns: colorColumns, orient: "bottom", direction: "horizontal", format: colorScale.format || undefined, gradientLength: 160 } } : { value: C.teal };
  return { projection: { auto: true, bbox },
    layer: [{ data: { sphere: true }, mark: { type: "geoshape", fill: C.sea, stroke: C.border } },
      { data: { values: LAND, format: { type: "topojson", feature: "land" } }, mark: { type: "geoshape", fill: C.land, stroke: "#2a6ba3", strokeWidth: 0.4 } },
      { mark: { type: "circle", opacity: 0.8, stroke: "#06121f", strokeWidth: 0.5, clip: !!bbox }, encoding: enc }] };
}
function Shell({ title, subtitle, meta, children, defs, prompts, source }) {
  return (<div className="mi"><style>{CSS}</style>
    <h1>{title}</h1><p className="sub">{subtitle}</p>
    <p className="navhint" aria-label="Dashboards">{DASH.map((d, i) => <span key={d}>{i ? " \u00b7 " : ""}{d === title ? <b>{d}</b> : d}</span>)} <span style={{ opacity: .75 }}>(switch with the menu at the top left)</span></p>
    <div className="bar">{meta ? <>
      <span className="chip">Port data through <b>{fmtDay(meta.port_data_end)}</b></span>
      <span className="chip">Last complete month <b>{fmtMonth(meta.last_complete_month)}</b></span>
      <span className="chip">Chokepoints through <b>{fmtDay(meta.chokepoint_data_end)}</b></span>
      <span className="chip">Extracted <b>{fmtDay(meta.extracted_utc)}</b></span></> : <span className="chip">Checking data freshness...</span>}</div>
    {children}
    <details><summary>Definitions and how to read this page</summary><div>{defs}</div></details>
    <div className="claude"><b style={{ color: C.text }}>Explore in Claude.</b> Connect <code>https://maritime-intelligence.duckdns.org/mcp</code> as a custom connector, then ask about {source}. Try: {prompts.map((p, i) => <span key={i}>{i ? " • " : ""}“{p}”</span>)}</div>
    <footer>Source: International Monetary Fund, PortWatch (portwatch.imf.org). Trade tonnes and transit capacity are <b>modelled estimates</b> from ship-tracking data, not customs statistics. Port calls and transits are counts of ships; a change is described here, not explained.</footer>
  </div>);
}
function useMeta() { const q = useQ("run: data_meta -> { select: port_data_end, last_complete_month, last_complete_week, chokepoint_data_end, extracted_utc, events_last_from }"); return { q, meta: q.rows && q.rows[0] }; }
// ===== end shared layer =====
