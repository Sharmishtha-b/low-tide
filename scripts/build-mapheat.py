"""Coasts without a NOAA station -> yearly peak heat stress from NOAA's yearly 5 km maps, in the same shape as build-data.mjs.

Takes the 90th percentile of the sea cells within 100 km, as NOAA does for its stations. On Florida and Cairns it closely tracks the station figures.
The maps run from 1986 to 2025, so 1985 and 2026 are missing (null).
"""
import json
import math
from pathlib import Path
import netCDF4
import numpy as np

import sys
sys.path.insert(0, "scripts")
from where import WHERE  # noqa: E402

OLD = ("louisiana", "sundarbans")  # these two keep a file each
NEW = ("venice", "maldives", "mumbai", "rajaampat", "bluehole", "aldabra", "sharkbay", "hawaii", "tuvalu", "andaman", "vieques", "amazon", "balearic")
COASTS, rest = {c: WHERE[c] for c in OLD + NEW}, {}
for c, (a, b) in COASTS.items():
    years = [{"year": 1985, "dhw": None}]
    for y in range(1986, 2026):
        with netCDF4.Dataset(f"data/raw/heat/dhw-{y}.nc") as d:
            la, lo, w = d["lat"][:], d["lon"][:], math.cos(math.radians(a))
            i, j = np.where(abs(la - a) < 0.95)[0], np.where(abs(lo - b) < 1 / w)[0]
            g = np.ma.filled(d["degree_heating_week"][0, i[0]:i[-1] + 1, j[0]:j[-1] + 1].astype(float), np.nan)
            A, B = np.meshgrid(la[i], lo[j], indexing="ij")
            v = g[(np.hypot(A - a, (B - b) * w) * 111.2 <= 100) & np.isfinite(g)]
            years.append({"year": y, "dhw": round(float(np.percentile(v, 90)), 1)})
    years.append({"year": 2026, "dhw": None})
    if c in NEW:
        rest[c] = [y["dhw"] for y in years]
        print(c, len(v), "sea cells", rest[c])
        continue
    Path(f"src/data/{c}.json").write_text(json.dumps({"id": c, "source": "Our sums from NOAA Coral Reef Watch yearly maximum heat stress maps, 5 km", "updated": "2025-12-31", "years": years}, indent=1))
    print(c, len(v), "sea cells", " ".join(f"{y['year']}:{y['dhw']}" for y in years))

Path("src/data/heat.json").write_text(json.dumps({"source": "Our sums from NOAA Coral Reef Watch yearly maximum heat stress maps, 5 km", "first": 1985, "places": rest}))
