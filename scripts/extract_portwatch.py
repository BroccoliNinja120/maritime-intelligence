"""Reproducible PortWatch extraction (Stage 1 sample / Stage 2 full pull).

Usage: python -P scripts/extract_portwatch.py [--full] [--out data/raw]
  default = small sample (6 countries, 2025+); --full = all rows (port_daily via the
  portal CSV download, ~680 MB, because paging 6M rows costs ~6,000 requests).
Pages ArcGIS FeatureServer layers (no auth), writes Parquet via DuckDB plus a
manifest.json (download timestamp, row counts). Data is gitignored.
Source: IMF PortWatch (portwatch.imf.org), UN Global Platform AIS data.
"""
import argparse, datetime as dt, json, shutil, time, urllib.parse, urllib.request
from pathlib import Path
import duckdb

BASE = "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services"
LAYERS = {  # name -> (service, where for sample)
    "ports": ("PortWatch_ports_database", "1=1"),
    "chokepoints": ("PortWatch_chokepoints_database", "1=1"),
    "disruptions": ("portwatch_disruptions_database", "1=1"),
    "chokepoint_daily": ("Daily_Chokepoints_Data", "date >= DATE '2025-01-01'"),
    "port_daily": ("Daily_Ports_Data",
        "date >= DATE '2025-01-01' AND ISO3 IN ('USA','CHN','NLD','SGP','EGY','PAN')"),
}

def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=90) as r:
                d = json.load(r)
            if "error" in d: raise RuntimeError(d["error"])
            return d
        except Exception:
            if i == tries - 1: raise
            time.sleep(2 ** i)

def fetch(service, where):
    q = f"{BASE}/{service}/FeatureServer/0"
    meta = get(f"{q}?f=json")
    page = meta.get("maxRecordCount", 1000)
    datef = {f["name"] for f in meta["fields"] if "Date" in f["type"] and f["type"] != "esriFieldTypeDateOnly"}
    rows, off = [], 0
    while True:
        p = urllib.parse.urlencode({"where": where, "outFields": "*", "returnGeometry": "false",
            "orderByFields": "ObjectId", "resultOffset": off, "resultRecordCount": page, "f": "json"})
        feats = get(f"{q}/query?{p}").get("features", [])
        for f in feats:
            a = f["attributes"]; a.pop("ObjectId", None)
            for k in datef:  # epoch ms -> ISO
                if a.get(k) is not None: a[k] = dt.datetime.fromtimestamp(a[k]/1000, dt.timezone.utc).date().isoformat()
            rows.append(a)
        if len(feats) < page: break
        off += len(feats)
    return rows

ITEM_CSV = "https://portwatch.imf.org/api/download/v1/items/83b1bbc7b3354c5fb1f40673bb8f852e/csv?layers=0"

def full_port_daily(out):
    csv = out / "port_daily_full.csv"
    with urllib.request.urlopen(ITEM_CSV, timeout=600) as r, open(csv, "wb") as f:
        shutil.copyfileobj(r, f)
    duckdb.sql(f"""COPY (SELECT * EXCLUDE (ObjectId) FROM read_csv('{csv.as_posix()}',
        quote='"', dateformat='%Y/%m/%d', header=true)) TO '{(out/'port_daily.parquet').as_posix()}' (FORMAT parquet)""")
    csv.unlink()
    n = duckdb.sql(f"select count(*) from '{(out/'port_daily.parquet').as_posix()}'").fetchall()[0][0]
    return {"service": "Daily_Ports_Data", "where": "full (portal CSV)", "rows": n}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--full", action="store_true")
    ap.add_argument("--out", default="data/raw")
    ap.add_argument("--only", nargs="*")
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    man = {"downloaded_utc": dt.datetime.now(dt.timezone.utc).isoformat(), "layers": {}}
    for name, (svc, where) in LAYERS.items():
        if a.only and name not in a.only: continue
        if a.full and name == "port_daily":
            man["layers"][name] = full_port_daily(out); print(name, man["layers"][name]["rows"]); continue
        if a.full: where = "1=1"
        rows = fetch(svc, where)
        js = out / f"{name}.json"; js.write_text(json.dumps(rows))
        duckdb.sql(f"COPY (SELECT * FROM read_json_auto('{js.as_posix()}', sample_size=-1)) TO '{(out/(name+'.parquet')).as_posix()}' (FORMAT parquet)")
        js.unlink()
        man["layers"][name] = {"service": svc, "where": where, "rows": len(rows)}
        print(name, len(rows))
    (out / "manifest.json").write_text(json.dumps(man, indent=1))

if __name__ == "__main__":
    main()
