"""EU Global Human Settlement Layer, 1 km population -> people living within 100 km of each coast, every 5 years."""
import io
import json
import math
import zipfile
from pathlib import Path
import numpy as np
import tifffile

R = 6378137.0
COASTS = {"florida": (24.75, -81.6, ["R6_C11", "R7_C11"]), "aqaba": (28.9, 34.75, ["R6_C22"]), "manila": (14.5, 120.75, ["R8_C30"]), "cairns": (-16.75, 145.97, ["R11_C33", "R12_C33"]), "galapagos": (-0.6, -90.4, ["R9_C9", "R9_C10", "R10_C9", "R10_C10"]), "louisiana": (29.2, -90.1, ["R6_C10"]), "sundarbans": (21.8, 89.6, ["R7_C27"])}


def to_latlon(x, y):  # World Mollweide
    t = np.arcsin(np.clip(y / (R * math.sqrt(2)), -1, 1))
    lat = np.arcsin(np.clip((2 * t + np.sin(2 * t)) / math.pi, -1, 1))
    return lat, math.pi * x / (2 * R * math.sqrt(2) * np.cos(t))


out = {}
for name, (lat0, lon0, tiles) in COASTS.items():
    a, b, years = math.radians(lat0), math.radians(lon0), {}
    for year in range(1985, 2030, 5):
        total = cells = 0
        for t in tiles:
            z = zipfile.ZipFile(f"data/raw/people/{year}-{t}.zip")
            with tifffile.TiffFile(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith(".tif"))))) as f:
                g, page = f.asarray(), f.pages[0]
                x0, y0 = page.tags["ModelTiepointTag"].value[3:5]
            x, y = np.meshgrid(x0 + 500 + np.arange(1000) * 1000.0, y0 - 500 - np.arange(1000) * 1000.0)
            lat, lon = to_latlon(x, y)
            d = 2 * 6371 * np.arcsin(np.sqrt(np.sin((lat - a) / 2) ** 2 + np.cos(lat) * math.cos(a) * np.sin((lon - b) / 2) ** 2))
            near = d <= 100
            edge = near[0].any() or near[-1].any() or near[:, 0].any() or near[:, -1].any()
            total += float(g[near & (g > 0)].sum())
            cells += int(near.sum())
            if edge and year == 1985:
                print(name, t, "circle touches the tile edge")
        years[year] = round(total)
    print(name, "cells", cells, "(a full circle is about 31416)", years)
    out[name] = years
Path("src/data/people.json").write_text(json.dumps({"source": "GHS-POP R2023A, European Commission Joint Research Centre, CC BY 4.0", "unit": "people within 100 km", "projected_from": 2025, "coasts": out}, indent=1))
