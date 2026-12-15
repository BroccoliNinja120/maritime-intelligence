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
.mi .grid.top{align-items:start}
.mi .kpis{grid-template-columns:repeat(auto-fit,minmax(170px,1fr));align-items:stretch}
.mi .kpi{min-height:112px}
.mi .cols{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);align-items:start}
@media (min-width:1100px){.mi .cols.side{grid-template-columns:minmax(0,7fr) minmax(320px,3fr)}}
.mi .mv{font-size:12px;width:100%}.mi .mv td,.mi .mv th{padding:3px 4px}.mi .diag{font:10px/1.3 ui-monospace,monospace;color:#7aa;margin:2px 0 0}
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
@media (max-width:560px){.mi .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.mi .kpi{min-height:104px}.mi{padding:12px 10px}.mi h1{font-size:19px}.mi .kpi .val{font-size:22px}}
`;
const ok = (x) => typeof x === "number" && Number.isFinite(x);
const fmtInt = (n) => ok(n) ? Math.round(n).toLocaleString("en-US") : "n/a";
const fmtBig = (n) => { if (!ok(n)) return "n/a"; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2) + " bn" : a >= 1e6 ? (n / 1e6).toFixed(1) + " m" : a >= 1e4 ? (n / 1e3).toFixed(1) + " k" : fmtInt(n); };
// signed percent; a value that rounds to zero shows as 0.0% (never "-0.0%"); missing/non-finite is n/a, never 0
const fmtPct = (x) => { if (!ok(x)) return "n/a"; const r = Math.round(x * 1000) / 10; return r === 0 ? "0.0%" : (r > 0 ? "+" : "\u2212") + Math.abs(r).toFixed(1) + "%"; };
// compact number with a consistent convention: 342.6M, 1.2M, 265.8K, 412 (billions as B)
const fmtCompact = (n) => { if (!ok(n)) return "n/a"; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2) + "B" : a >= 1e6 ? (n / 1e6).toFixed(1) + "M" : a >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(Math.round(n)); };
const fmtPct0 = (x) => { if (!ok(x)) return "n/a"; const r = Math.round(x * 100); return r === 0 ? "0%" : (r > 0 ? "+" : "\u2212") + Math.abs(r) + "%"; };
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

// Rows are returned only once they belong to the CURRENT query text. The query hook keeps the previous query's rows until the new response
// arrives, which let old port/region values appear next to a new selection for a moment (reproduced on Port Intelligence in v10).
function useQ(malloy) {
  const r = useQuery({ malloy, givens: {} });
  const cur = useRef({ m: malloy, base: null }); const last = useRef(null);
  if (cur.current.m !== malloy) cur.current = { m: malloy, base: last.current };
  last.current = r.rows || null;
  const rows = r.rows && r.rows !== cur.current.base ? r.rows : null;
  return { rows, loading: !rows && !r.error && r.loading !== false ? true : (!rows && !r.error && !!cur.current.base), error: r.error, truncated: rows ? r.truncated : false };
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
  else if (["bar", "rect", "circle", "point", "text"].includes(mkType(n.mark)) && !(n.encoding && n.encoding.description)) n.encoding = { ...(n.encoding || {}), description: { field: "_tip", type: "nominal" } };
  else if (hover && n.mark) return { layer: [n, { mark: { type: "point", opacity: 0, size: 220 }, encoding: { x: hover.x, y: hover.y, description: { field: "_tip", type: "nominal" } } }] };
  return n;
}
// Robust fit box for a set of points: trims 3% at each end when there are many points so far-flung outliers (e.g. Hawaii) do not zoom the map out.
function fitBox(pts) {
  const xs = pts.map((p) => p.lon).filter(ok).sort((a, b) => a - b), ys = pts.map((p) => p.lat).filter(ok).sort((a, b) => a - b);
  if (!xs.length) return null; const t = xs.length >= 15 ? Math.floor(xs.length * 0.03) : 0;
  return [xs[t], ys[t], xs[xs.length - 1 - t], ys[ys.length - 1 - t]];
}
const DiagCtx = React.createContext(false);
function Chart({ spec, data, height = 260, aspect, tip, hover, maxH = 440 }) {
  const ref = useRef(null); const [w, setW] = useState(320); const [tp, setTp] = useState(null); const [dg, setDg] = useState("");
  const diag = React.useContext(DiagCtx);
  useEffect(() => { const el = ref.current; if (!el) return; setW(Math.max(220, el.clientWidth));
    if (typeof ResizeObserver === "undefined") return; const ro = new ResizeObserver((e) => { setW(Math.max(220, Math.floor(e[0].contentRect.width))); }); ro.observe(el); return () => ro.disconnect(); }, []);
  const isMap = !!(spec.projection && spec.projection.auto);
  const narrow = w < 430;
  const clean = (r) => { const o = {}; for (const k in r) o[k] = typeof r[k] === "number" && !Number.isFinite(r[k]) ? null : r[k]; return o; };
  const rows = useMemo(() => (data ? data.map((r) => (tip ? { ...clean(r), _tip: tip(clean(r)) } : clean(r))) : data), [data, tip]);
  const spec1 = useMemo(() => (narrow && spec.layer ? { ...spec, layer: spec.layer.filter((l) => l.name !== "cellText") } : spec), [spec, narrow]);
  const specL = useMemo(() => { if (isMap) return spec1; const cols = w < 430 ? 1 : w < 640 ? 2 : 0; if (!cols) return spec1;
    const walk = (n) => { if (Array.isArray(n)) return n.map(walk); if (n && typeof n === "object") { const o = {}; for (const k in n) o[k] = k === "legend" && n[k] && typeof n[k] === "object" ? { ...n[k], columns: Math.min(cols, n[k].columns || cols) } : walk(n[k]); return o; } return n; };
    return walk(spec1); }, [spec1, isMap, w < 430, w < 640]);
  // Layout is fully explicit (autosize "none"): padding is computed from the real label text and legend rows, so nothing depends on how Vega
  // measures axes. (v8 "pad" added axis width outside the padding; v9 "fit" under-reserved bottom/left space, hiding x labels and legend entries on hosted.)
  const findEnc = (n, ch) => { if (!n || typeof n !== "object") return null; if (n.encoding && n.encoding[ch] && n.encoding[ch].field) return n.encoding[ch]; for (const l of n.layer || []) { const r = findEnc(l, ch); if (r) return r; } return null; };
  const legendH = (n) => { let best = 0; const walk = (m) => { if (Array.isArray(m)) return m.forEach(walk); if (!m || typeof m !== "object") return;
      if (m.legend && typeof m.legend === "object") { const grad = m.type === "quantitative"; const ent = m.scale && m.scale.domain ? m.scale.domain.length : 4; const cols = m.legend.columns || (m.legend.direction === "vertical" ? 1 : ent); const rowsN = grad ? 2 : Math.ceil(ent / Math.max(1, cols));
        best = Math.max(best, (grad ? 46 : rowsN * 19) + (m.legend.title ? (m.legend.titleOrient === "top" || grad ? 20 : 4) : 0) + 14); }
      Object.values(m).forEach(walk); }; walk(n); return best; };
  const lay = useMemo(() => { if (isMap) return { pad: { left: 6, right: 8, top: 2, bottom: w < 480 ? 54 : w < 600 ? 30 : 18, ...(spec.padding || {}) } };
    const yE = findEnc(specL, "y"), xE = findEnc(specL, "x"); const yTitle = !!yE && yE.title !== null, xTitle = !!xE && xE.title !== null; let lw = 0;
    if (yE) { const vals = (rows || []).map((r) => r[yE.field]).filter((v) => v != null);
      if (yE.type === "nominal" || yE.type === "ordinal") lw = Math.min(narrow ? 110 : 190, Math.max(0, ...vals.map((v) => String(v).length)) * 6.9 + 10);
      else { const fmt = yE.axis && yE.axis.format; const mx = Math.max(0, ...vals.map((v) => Math.abs(+v) || 0)); const t = fmt && /%/.test(fmt) ? "+100%" : fmt ? "000000" : Math.round(mx).toLocaleString("en-US"); lw = (t.length + 1) * 7 + 8; } }
    const sp0 = spec.padding || {};
    return { pad: { left: Math.round(8 + (yTitle ? 22 : 0) + lw), right: Math.max(30, sp0.right || 0), top: sp0.top != null ? sp0.top : 8, bottom: Math.round(34 + (xTitle ? 24 : 0) + legendH(specL)) } }; }, [spec, specL, rows, isMap, narrow, w < 600, w < 480]);
  const pad = lay.pad;
  const W = Math.max(120, w - pad.left - pad.right - (isMap ? 4 : 2));
  const H = aspect ? Math.min(maxH, Math.max(200, Math.round(W * aspect))) : height;
  const totalH = H + pad.top + pad.bottom;
  // Every temporal x axis gets explicit label settings (not only config), so host theme defaults cannot hide the labels.
  // layered charts: every layer must share ONE x-axis format (Vega warns on conflicting axis properties), so reuse any explicit format found in the spec
  const xFmt = (n) => { if (!n || typeof n !== "object") return null; const a = n.encoding && n.encoding.x && n.encoding.x.axis; if (a && a.format) return a.format; for (const l of n.layer || []) { const r = xFmt(l); if (r) return r; } return null; };
  const tcountX = Math.min(12, Math.max(3, Math.floor((w - 100) / 62)));
  const specT = useMemo(() => { const walk = (n) => { if (Array.isArray(n)) return n.map(walk); if (!n || typeof n !== "object") return n; const o = {}; for (const k in n) o[k] = walk(n[k]);
      if (o.encoding && o.encoding.x && o.encoding.x.type === "temporal" && o.encoding.x.axis !== null) o.encoding = { ...o.encoding, x: { ...o.encoding.x, axis: { labels: true, ticks: true, format: xFmt(specL) || "%b %Y", tickCount: tcountX, labelOverlap: true, labelAngle: 0, labelPadding: 4, ...(o.encoding.x.axis || {}) } } };
      if (isMap && o.legend && typeof o.legend === "object" && o.legend.columns >= 4) o.legend = { ...o.legend, columns: w >= 900 ? 6 : w >= 480 ? 5 : 4 };
      return o; }; return walk(specL); }, [specL, tcountX, isMap, w >= 900, w >= 480]);
  const base = useMemo(() => (tip ? decorate(specT, hover) : specT), [specT, tip, hover]);
  const my = (d) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-80, Math.min(80, d)) * Math.PI / 360)));
  const projFor = () => { const bb = spec.projection.bbox; const world = { type: "equalEarth", scale: Math.min(W / 5.45, H / 2.75), translate: [W / 2, H / 2] };
    if (!bb || bb[2] - bb[0] > 140) return world;
    // regional view: at least 14 x 8 degrees so small countries show their neighbourhood, with a little margin
    const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, sx = Math.max((bb[2] - bb[0]) * 1.25 + 1.5, 7), sy = Math.max((bb[3] - bb[1]) * 1.25 + 1, 4);
    const xr = sx * Math.PI / 180, yr = Math.abs(my(cy + sy / 2) - my(cy - sy / 2));
    return { type: "mercator", scale: Math.min(7000, Math.min(W / xr, H / yr)), center: [cx, cy], translate: [W / 2, H / 2] }; };
  const sp = isMap ? { ...base, projection: projFor() } : base;
  const tcount = Math.min(8, Math.max(2, Math.floor(W / 95)));
  const full = useMemo(() => ({ background: "transparent", autosize: isMap ? { type: "pad", contains: "padding" } : { type: "none" }, ...sp, padding: pad, width: W, height: H,
    config: { view: { stroke: null }, axisX: { labelFlush: true, labelOverlap: true, labelFlushOffset: 2 }, axisQuantitative: { tickCount: Math.min(6, Math.max(2, Math.floor(W / 80))) },
      axisTemporal: { format: "%b %Y", tickCount: tcount },
      axis: { labelColor: C.muted, titleColor: C.muted, gridColor: C.grid, domainColor: C.border, tickColor: C.border, labelFontSize: 12, titleFontSize: 12, titlePadding: 8 },
      axisY: { labelLimit: narrow ? 110 : 190 },
      legend: { labelColor: C.muted, titleColor: C.muted, labelFontSize: 12, titleFontSize: 12, labelLimit: 170, titleLimit: 320, ...(narrow ? { columns: 1 } : {}), ...(isMap && w < 600 ? { layout: { bottom: { anchor: "start", direction: "vertical", center: false, margin: 6 } } } : {}) }, title: { color: C.text } } }), [sp, W, w, H, totalH, isMap, narrow, pad, tcount]);
  useEffect(() => { const el = ref.current; if (el) el.__spec = { autosize: full.autosize, width: full.width, height: full.height, padding: full.padding, w, W, H, totalH }; });
  const measure = () => { const el = ref.current; if (!el || !diag) return; const svg = el.querySelector("svg"); if (!svg) return; const sr = svg.getBoundingClientRect(), cr = el.getBoundingClientRect(); setDg(`container ${Math.round(cr.width)} | svg ${Math.round(sr.width)} | overflow ${Math.round(sr.right - cr.right)}`); };
  useEffect(() => { if (!diag) return; const t = setTimeout(measure, 400); return () => clearTimeout(t); }, [full, rows, diag]);
  const onMove = (e) => { const t = e.target && e.target.closest ? e.target.closest("[aria-label]") : null; const txt = t && t.getAttribute("aria-label");
    if (!txt || txt.indexOf("\n") < 0 && txt.length < 3) { if (tp) setTp(null); return; }
    const box = ref.current.getBoundingClientRect(); const bw = 230; const x = Math.max(0, Math.min(e.clientX - box.left + 12, box.width - bw)); const below = e.clientY - box.top + 14; setTp({ x, y: below, txt }); };
  return <div data-mi-chart="1" data-mi-rank={spec.usermeta && spec.usermeta.rank ? "1" : undefined} ref={ref} style={{ width: "100%", overflow: "hidden", position: "relative" }} onMouseMove={tip ? onMove : undefined} onMouseLeave={() => setTp(null)}>
    <VegaChart spec={full} data={rows} />
    {diag ? <div className="diag">{dg}</div> : null}
    {tp ? <div role="tooltip" style={{ position: "absolute", left: tp.x, top: tp.y, background: "#04101c", border: `1px solid ${C.teal}`, borderRadius: 8, padding: "6px 9px", fontSize: 12, lineHeight: 1.4, whiteSpace: "pre-line", pointerEvents: "none", zIndex: 5, maxWidth: 230, boxShadow: "0 4px 14px rgba(0,0,0,.5)" }}>{tp.txt}</div> : null}
  </div>;
}
// Horizontal ranking chart with end-of-bar value labels. Rows need a string field `lbl`. Labels sit outside short bars and inside the
// longest ones (dark text), so they never run off the plot. The axis domain gets headroom above the maximum.
function rankSpec({ cat, val, rows = [], valTitle, left = 150, color = C.teal, barColor }) {
  const max = Math.max(1, ...rows.map((r) => r[val] || 0));
  // explicit category order (value descending, then name ascending for ties). "sort: -x" on a layered spec sorted alphabetically in v9.
  const order = rows.slice().sort((a, b) => (b[val] || 0) - (a[val] || 0) || String(a[cat]).localeCompare(String(b[cat]))).map((r) => r[cat]);
  const xs = { field: val, type: "quantitative", title: valTitle, scale: { domain: [0, max * 1.06], nice: true } };
  return { usermeta: { rank: true, cat, val }, padding: { right: 34, top: 6 }, encoding: { y: { field: cat, type: "nominal", sort: order, title: null }, x: xs }, layer: [
    { mark: { type: "bar", cornerRadiusEnd: 3, ...(barColor ? {} : { color }) }, encoding: barColor ? { color: barColor } : {} },
    { transform: [{ filter: `datum.${val} <= ${max * 0.78}` }], mark: { type: "text", align: "left", dx: 4, fontSize: 11, color: C.text }, encoding: { text: { field: "lbl", type: "nominal" } } },
    { transform: [{ filter: `datum.${val} > ${max * 0.78}` }], mark: { type: "text", align: "right", dx: -4, fontSize: 11, fontWeight: 600, color: "#04101c" }, encoding: { text: { field: "lbl", type: "nominal" } } }] };
}
function Select({ label, value, options, onChange }) {
  return (<label>{label}<select id={"mi-" + String(label).toLowerCase().replace(/[^a-z0-9]+/g, "-")} name={String(label).toLowerCase().replace(/[^a-z0-9]+/g, "_")} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>);
}
// world map: coastline + bubbles; size legend always shown
function worldSpec({ colorColumns = 3, bbox, labelField, sizeField, sizeTitle, colorField, colorTitle, colorScale, tooltip, sizeRange = [10, 700], nameField }) {
  const enc = { longitude: { field: "lon", type: "quantitative" }, latitude: { field: "lat", type: "quantitative" },
    size: { field: sizeField, type: "quantitative", scale: { range: sizeRange, zero: true }, legend: { title: sizeTitle, symbolFillColor: "transparent", symbolStrokeColor: C.muted, orient: "bottom", direction: "horizontal", offset: 4, titleLimit: 320, columns: 4, tickCount: 4, labelExpr: "datum.value == 0 ? '0' : format(datum.value, '~s')" } },
    tooltip };
  enc.color = colorField ? { field: colorField, type: colorScale.type || "quantitative", scale: { interpolate: "lab", ...colorScale.scale }, legend: { title: colorTitle, titleLimit: 320, columns: colorColumns, orient: "bottom", direction: "horizontal", format: colorScale.format || undefined, gradientLength: 160 } } : { value: C.teal };
  return { projection: { auto: true, bbox },
    layer: [{ data: { sphere: true }, mark: { type: "geoshape", fill: C.sea, stroke: C.border } },
      { data: { values: LAND, format: { type: "topojson", feature: "land" } }, mark: { type: "geoshape", fill: C.land, stroke: "#2a6ba3", strokeWidth: 0.4 } },
      { mark: { type: "circle", opacity: 0.8, stroke: "#06121f", strokeWidth: 0.5, clip: !!bbox }, encoding: enc },
      ...(labelField ? [{ name: "cellText", transform: [{ filter: `datum.${labelField} != null && datum.${labelField} != ''` }], mark: { type: "text", align: "left", dx: 8, dy: -6, fontSize: 11, fontWeight: 600, color: C.text, clip: !!bbox }, encoding: { longitude: { field: "lon", type: "quantitative" }, latitude: { field: "lat", type: "quantitative" }, text: { field: labelField, type: "nominal" } } }] : [])] };
}
function Shell({ title, subtitle, meta, children, defs, prompts, source }) {
  const [diag] = useUrlState("diag", "");
  useEffect(() => { window.__miAudit = () => { const out = []; document.querySelectorAll("[data-mi-chart]").forEach((el, i) => { const svg = el.querySelector("svg"); if (!svg) return; const cr = el.getBoundingClientRect(), sr = svg.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      const clipped = [...svg.querySelectorAll("text")].filter((t) => { const r = t.getBoundingClientRect(); return r.width > 0 && (r.right > Math.min(cr.right, vw) + 1 || r.left < cr.left - 1); }).map((t) => t.textContent);
      // rendered content checks: legend entries, temporal x labels, ranking order, anything below the visible bottom edge
      const legends = [...svg.querySelectorAll("g.role-legend")].map((g) => [...g.querySelectorAll("text")].map((t) => t.textContent));
      const xAxis = [...svg.querySelectorAll("g.role-axis")].find((g) => /^X-axis/.test(g.getAttribute("aria-label") || "")); const temporalX = !!xAxis && /time scale/.test(xAxis.getAttribute("aria-label")); const xLabels = xAxis ? [...xAxis.querySelectorAll("text")].filter((t) => t.getBoundingClientRect().width > 0 && !/^\s*$/.test(t.textContent)).map((t) => t.textContent) : [];
      const below = [...svg.querySelectorAll("text")].filter((t) => { const r = t.getBoundingClientRect(); return r.width > 0 && r.bottom > cr.bottom + 1; }).map((t) => t.textContent);
      let rank = null; if (el.getAttribute("data-mi-rank")) { const yAx = [...svg.querySelectorAll("g.role-axis")].find((g) => /^Y-axis/.test(g.getAttribute("aria-label") || "")); const labs = yAx ? [...yAx.querySelectorAll("g.role-axis-label text")].filter((t) => t.getAttribute("text-anchor") === "end").map((t) => ({ t: t.textContent, y: t.getBoundingClientRect().top })).sort((a, b) => a.y - b.y) : [];
        const bars = [...svg.querySelectorAll("g.mark-rect.role-mark.layer_0_marks path")].map((p) => { const r = p.getBoundingClientRect(); return { y: r.top + r.height / 2, w: r.width }; }).sort((a, b) => a.y - b.y); let okOrder = bars.length === labs.length;
        for (let k = 1; k < bars.length && okOrder; k++) { if (bars[k].w > bars[k - 1].w + 0.5) okOrder = false; }
        rank = { ok: okOrder, order: labs.map((l) => l.t) }; }
      out.push({ i, title: (el.closest(".card").querySelector("h3") || {}).textContent, container: Math.round(cr.width), svg: Math.round(sr.width), overflow: Math.round(sr.right - Math.min(cr.right, vw)), clipped, legends, temporalX, xLabels, below, rank }); });
    return { pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, badText: /Infinity|NaN|undefined|null/.test(document.body.innerText), errors: document.querySelectorAll(".err").length, charts: out }; }; }, []);
  return (<DiagCtx.Provider value={!!diag}><div className="mi"><style>{CSS}</style>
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
  </div></DiagCtx.Provider>);
}
function useMeta() { const q = useQ("run: data_meta -> { select: port_data_end, last_complete_month, last_complete_week, chokepoint_data_end, extracted_utc, events_last_from }"); return { q, meta: q.rows && q.rows[0] }; }
// ===== end shared layer =====
