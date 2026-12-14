// Unit checks for the shared formatting helpers in dashboards_src/_shared.jsx (run: node tests/format_check.cjs)
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "dashboards_src", "_shared.jsx"), "utf8");
const names = ["ok", "fmtInt", "fmtBig", "fmtCompact", "fmtPct", "fmtPct0", "fmtNum", "dlt"];
let code = "";
for (const n of names) { const m = src.match(new RegExp("^const " + n + " = .*$", "m")); if (!m) throw new Error("missing " + n); code += m[0] + "\n"; }
code += "const fmtDate=(d)=>d?String(d).slice(0,10):'n/a';\nconst MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];\n";
const f = new Function(code + "return {" + names.join(",") + "};")();
const M = "−";
const cases = [
  [f.fmtPct(-0.0004), "0.0%"], [f.fmtPct(0), "0.0%"], [f.fmtPct(0.0004), "0.0%"], [f.fmtPct(-0.0051), M + "0.5%"], [f.fmtPct(0.047), "+4.7%"], [f.fmtPct(-0.062), M + "6.2%"],
  [f.fmtPct(null), "n/a"], [f.fmtPct(undefined), "n/a"], [f.fmtPct(NaN), "n/a"], [f.fmtPct(Infinity), "n/a"], [f.fmtPct(-Infinity), "n/a"],
  [f.fmtPct0(-0.004), "0%"], [f.fmtPct0(0.004), "0%"], [f.fmtPct0(-0.006), M + "1%"], [f.fmtPct0(0.02), "+2%"], [f.fmtPct0(NaN), "n/a"], [f.fmtPct0(null), "n/a"],
  [f.fmtCompact(342600000), "342.6M"], [f.fmtCompact(1200000), "1.2M"], [f.fmtCompact(265827), "265.8K"], [f.fmtCompact(999), "999"], [f.fmtCompact(1920000000), "1.92B"], [f.fmtCompact(null), "n/a"], [f.fmtCompact(NaN), "n/a"],
  [f.fmtBig(1920000000), "1.92 bn"], [f.fmtBig(342600000), "342.6 m"], [f.fmtBig(NaN), "n/a"],
  [f.fmtInt(140543), "140,543"], [f.fmtInt(null), "n/a"], [f.fmtNum(94.04, 0), "94"], [f.fmtNum(2.7813, 2), "2.78"], [f.fmtNum(Infinity, 1), "n/a"],
  [f.dlt(-0.062, "vs same month last year"), M + "6.2% vs same month last year"], [f.dlt(null, "x"), "No comparison available"], [f.dlt(NaN, "x", "n/a"), "n/a"],
];
let bad = 0; cases.forEach(([got, want], i) => { if (got !== want) { bad++; console.log(`FAIL #${i}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); } });
console.log(`${cases.length - bad}/${cases.length} formatter checks passed`); process.exit(bad ? 1 : 0);
