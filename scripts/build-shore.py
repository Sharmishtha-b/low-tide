"""EU Joint Research Centre shoreline database (Mentaschi et al. 2018) -> land lost and gained, 1984-2015.

Each transect is a line across the shore, 250 m from the next. The file holds one total per transect, not yearly values.
"""
import json
import math
from pathlib import Path
import netCDF4
import numpy as np

import sys
sys.path.insert(0, "scripts")
from where import WHERE as COASTS  # noqa: E402

with netCDF4.Dataset("data/raw/shore/shoreline.nc") as d:
    v = {k: np.ma.filled(d[k][:], np.nan) for k in ("lat", "lon", "landtosea", "landtoactivezone", "seatoland", "activezonetoland", "qualityflag", "firstYear", "lastYear")}
# As in the study: permanent land is lost to open water or to the tidal zone, and gained back the same two ways.
v["lost"], v["won"] = v["landtosea"] + v["landtoactivezone"], v["seatoland"] + v["activezonetoland"]
ok = (v["qualityflag"] == 1) & np.isfinite(v["lost"]) & np.isfinite(v["won"])
lat, lon, lost, won = (v[k][ok] for k in ("lat", "lon", "lost", "won"))
km2 = 0.25 / 1000  # metres across the shore x 250 m along it
print("good transects", ok.sum(), "years", np.nanmin(v["firstYear"][ok]), np.nanmax(v["lastYear"][ok]))
print("lost", round(lost.sum() * km2), "km2, gained", round(won.sum() * km2), "km2  (study: about 28,000 lost, 14,000 gained)")
coasts = {}
for c, (a, b) in COASTS.items():
    A, B, la, lo = math.radians(a), math.radians(b), np.radians(lat), np.radians(lon)
    n = 2 * 6371 * np.arcsin(np.sqrt(np.sin((la - A) / 2) ** 2 + np.cos(la) * math.cos(A) * np.sin((lo - B) / 2) ** 2)) <= 100
    if n.sum() < 160:  # under 40 km of measured shore says too little
        print(c, "skipped,", n.sum(), "transects")
        continue
    L, W = lost[n], won[n]
    coasts[c] = {"lost_km2": round(float(L.sum() * km2), 1), "gained_km2": round(float(W.sum() * km2), 1), "shore_km": round(int(n.sum()) * 0.25), "lost_m": round(float(L.mean()), 1), "gained_m": round(float(W.mean()), 1), "share_lost_30m": round(float((L - W >= 30).mean()) * 100, 1), "share_gained_30m": round(float((W - L >= 30).mean()) * 100, 1)}
    print(c, coasts[c], "median lost", np.median(L), "p95", np.percentile(L, 95))
cell = np.floor(lat * 2).astype(int) * 1000 + np.floor(lon * 2).astype(int) + 360
u, inv = np.unique(cell, return_inverse=True)
size = np.bincount(inv)
cl, cw, la, lo = (np.bincount(inv, x) for x in (lost * km2, won * km2, lat, lon))
places = [[round(float(la[i] / size[i]), 2), round(float(lo[i] / size[i]), 2), round(float(cw[i] - cl[i]), 1)] for i in range(len(u)) if abs(cw[i] - cl[i]) >= 0.5]
p = Path("src/data/shore.json")
p.write_text(json.dumps({"source": "Mentaschi et al. 2018, European Commission Joint Research Centre, CC BY 4.0", "from": 1984, "to": 2015, "world": {"lost_km2": round(float(lost.sum() * km2)), "gained_km2": round(float(won.sum() * km2))}, "coasts": coasts, "places": places}, separators=(",", ":")))
print("places", len(places), p.stat().st_size // 1024, "KB")
print("most lost", sorted(places, key=lambda x: x[2])[:8], "most gained", sorted(places, key=lambda x: -x[2])[:6])
