"""Embed the 110m land outline (assets/land-110m.topo.json, Natural Earth, public domain) into dashboard components.
Custom dashboards cannot fetch data at run time, so the outline is inlined between /*LAND*/ and /*END*/ markers.
Usage: python -P scripts/embed_coastline.py     (run after editing any dashboards/*.jsx; idempotent)
"""
import re
from pathlib import Path
root = Path(__file__).resolve().parent.parent
topo = (root / "assets/land-110m.topo.json").read_text(encoding="utf8").strip()
pat = re.compile(r"/\*LAND\*/.*?/\*END\*/", re.S)
for f in (root / "datasets/maritime/dashboards").glob("*.jsx"):
    t = f.read_text(encoding="utf8")
    if pat.search(t):
        f.write_text(pat.sub(lambda m: "/*LAND*/" + topo + "/*END*/", t), encoding="utf8"); print("embedded in", f.name)
