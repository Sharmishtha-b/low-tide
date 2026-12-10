// NOAA Coral Reef Watch regional station (daily, 1985 to now) -> a small JSON for the site.
// Keeps one peak per year for the slider, and weekly values for the detail line.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

for (const station of ["florida_keys", "gulf_of_aqaba", "northern_philippines", "gbr_northern", "galapagos"]) {
const lines = readFileSync(`data/raw/${station}.txt`, "utf8").split(/\r?\n/);
const rows = lines
  .map((l) => l.trim().split(/\s+/))
  .filter((p) => p.length === 10 && /^\d{4}$/.test(p[0]))
  .map((p) => ({ y: +p[0], m: +p[1], d: +p[2], sst: +p[5], dhw: +p[8] }));

const years = [];
for (const r of rows) {
  let y = years.at(-1);
  if (!y || y.year !== r.y) years.push((y = { year: r.y, dhw: 0, sst: 0, over4: 0, over8: 0, peak: "" }));
  if (r.dhw > y.dhw) { y.dhw = r.dhw; y.peak = `${r.y}-${String(r.m).padStart(2, "0")}-${String(r.d).padStart(2, "0")}`; }
  y.sst = Math.max(y.sst, r.sst);
  if (r.dhw >= 4) y.over4++;
  if (r.dhw >= 8) y.over8++;
}
for (const y of years) { y.dhw = +y.dhw.toFixed(1); y.sst = +y.sst.toFixed(1); }

const last = rows.at(-1);
const out = {
  id: station,
  name: lines[1].trim(),
  source: "NOAA Coral Reef Watch, daily 5 km regional virtual stations",
  updated: `${last.y}-${String(last.m).padStart(2, "0")}-${String(last.d).padStart(2, "0")}`,
  years,
};
mkdirSync("src/data", { recursive: true });
writeFileSync(`src/data/${station}.json`, JSON.stringify(out, null, 1));
console.log(out.name, out.updated, years.length, "years");
console.log(years.map((y) => `${y.year}:${y.dhw}`).join(" "));
}
