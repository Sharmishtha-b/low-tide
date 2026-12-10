"""NOAA yearly peak Degree Heating Weeks (5 km) -> one small greyscale map per year for the globe.

Brightness 0..255 means 0..25 degree-weeks. Each cell keeps the mean of its water pixels.
Run: .venv/Scripts/python scripts/build-heat.py
"""
from pathlib import Path
import json
import numpy as np
import netCDF4
from PIL import Image

RAW, OUT = Path("data/raw/heat"), Path("public/heat")
BLOCK, TOP = 6, 25.0  # 7200x3600 -> 1200x600
OUT.mkdir(parents=True, exist_ok=True)


def spread(a, good, rounds=6):
    """Push water values a few cells inland, so the coast doesn't fade to nothing when the map is smoothed."""
    for _ in range(rounds):
        total, n = np.zeros_like(a), np.zeros_like(a)
        for dy, dx in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
            g = np.roll(good, (dy, dx), (0, 1))
            total += np.where(g, np.roll(a, (dy, dx), (0, 1)), 0)
            n += g
        new = ~good & (n > 0)
        a[new] = total[new] / n[new]
        good = good | new
    return a


share = {}
for f in sorted(RAW.glob("dhw-*.nc")):
    year = f.stem[4:]
    with netCDF4.Dataset(f) as d:
        dhw = np.ma.filled(d["degree_heating_week"][0].astype("f4"), np.nan)
        lat, lon = d["lat"][:], d["lon"][:]
    if lat[0] < lat[-1]:
        dhw = dhw[::-1]
        lat = lat[::-1]
    assert abs(lon[0] + 179.975) < 0.01 and lat[0] > 89
    water = np.isfinite(dhw)
    area = np.cos(np.radians(np.asarray(lat)))[:, None] * water
    share[year] = [round(float((area * (dhw >= k)).sum() / area.sum()) * 100, 2) for k in (4, 8)]
    blocks = dhw.reshape(600, BLOCK, 1200, BLOCK)
    n = np.isfinite(blocks).sum((1, 3))
    mean = np.nansum(blocks, (1, 3)) / np.maximum(n, 1)
    img = spread(mean, n > 0)
    Image.fromarray(np.clip(img / TOP * 255, 0, 255).astype("u1")).save(OUT / f"{year}.webp", quality=72, method=6)
Path("src/data/heat-share.json").write_text(json.dumps({"source": "NOAA Coral Reef Watch annual maximum Degree Heating Weeks, 5 km, v3.1", "unit": "% of mapped ocean area reaching 4 and 8 degree-weeks that year", "years": share}, indent=1))
print(json.dumps(share))
print("maps", sum(p.stat().st_size for p in OUT.glob("*.webp")) // 1024, "KB")
