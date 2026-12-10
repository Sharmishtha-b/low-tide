"""UNESCO's Harmful Algal Event Database -> yearly reports worldwide, by place, and within 150 km of each coast."""
import collections
import csv
import io
import json
import math
import re
import zipfile
from pathlib import Path

import sys
sys.path.insert(0, "scripts")
from where import WHERE as COASTS  # noqa: E402

FIRST, LAST = 1985, 2025


def km(a, b, c, d):
    a, b, c, d = map(math.radians, (a, b, c, d))
    return 2 * 6371 * math.asin(math.sqrt(math.sin((c - a) / 2) ** 2 + math.cos(a) * math.cos(c) * math.sin((d - b) / 2) ** 2))


with zipfile.ZipFile("data/raw/algae/haedat.zip") as z:
    rows = list(csv.DictReader(io.TextIOWrapper(z.open("event.txt"), "utf8"), delimiter="\t", quoting=csv.QUOTE_NONE))
world, places, near, skipped = collections.Counter(), collections.defaultdict(collections.Counter), {c: collections.Counter() for c in COASTS}, 0
for r in rows:
    m = re.match(r"(19|20)\d\d(?=$|-)", r["eventDate"])
    if not m or not FIRST <= int(m[0]) <= LAST:
        skipped += 1
        continue
    y, lat, lon = int(m[0]), float(r["decimalLatitude"]), float(r["decimalLongitude"])
    world[y] += 1
    places[(round(lat * 2) / 2, round(lon * 2) / 2)][y] += 1
    for c, (a, b) in COASTS.items():
        near[c][y] += km(a, b, lat, lon) <= 150
out = {
    "source": "Harmful Algal Event Database (HAEDAT), IOC-UNESCO, CC BY 4.0",
    "first": FIRST,
    "world": [world[y] for y in range(FIRST, LAST + 1)],
    "coasts": {c: [n[y] for y in range(FIRST, LAST + 1)] for c, n in near.items()},
    "places": [[a, b, [[y - FIRST, n] for y, n in sorted(v.items())]] for (a, b), v in sorted(places.items())],
}
p = Path("src/data/algae.json")
p.write_text(json.dumps(out, separators=(",", ":")))
print("rows", len(rows), "skipped", skipped, "places", len(places), p.stat().st_size // 1024, "KB")
print(dict(zip(range(FIRST, LAST + 1), out["world"])))
print({c: {FIRST + i: n for i, n in enumerate(v) if n} for c, v in out["coasts"].items()})
