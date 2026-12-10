// Yearly air temperature at every place on the globe (NASA POWER, MERRA-2, 1985 on), and the level of the sea each one sits in (NOAA satellites, 1993 on).
// Small text replies, fetched once and saved in src/data/climate.json. Run it again after adding a place: it only asks for what is missing. Pass --all to renew everything.
import { readFileSync, writeFileSync } from "node:fs";
import { WHERE } from "../src/where.js";

const OUT = new URL("../src/data/climate.json", import.meta.url), FIRST = 1985, LAST = 2025, get = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(90000) }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };
let old = { air: {}, seas: {} }; try { if (!process.argv.includes("--all")) old = JSON.parse(readFileSync(OUT, "utf8")); } catch {}
const air = {}, seas = {};
for (const [id, [lat, lon, sea]] of [["", [0, 0, "gbl"]], ...Object.entries(WHERE)]) { // the first is the whole ocean
  if (id) air[id] = old.air[id]; if (id && !air[id]) try {
    const p = (await (await get(`https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=T2M&community=RE&longitude=${lon}&latitude=${lat}&start=${FIRST}&end=${LAST}&format=JSON`)).json()).properties.parameter.T2M;
    air[id] = Array.from({ length: LAST - FIRST + 1 }, (_, i) => { const v = p[`${FIRST + i}13`]; return v > -900 ? v : null; });
  } catch (e) { console.warn(id, e.message); }
  if (sea && !seas[sea]) { seas[sea] = old.seas[sea]; if (!seas[sea]) try {
    const rows = (await (await get(`https://www.star.nesdis.noaa.gov/socd/lsa/SeaLevelRise/slr/slr_sla_${sea}_free_all${["na", "so", "t"].includes(sea) ? "" : "_66"}.csv`)).text()).split("\n").filter((l) => /^\d{4}\./.test(l)).map((l) => { const [t, ...v] = l.split(",").map((x) => (x.trim() === "" ? NaN : +x)), ok = v.filter(Number.isFinite); return [t, ok.reduce((a, b) => a + b, 0) / ok.length]; });
    const year = (y) => { const v = rows.filter(([t]) => Math.floor(t) === y); return v.length > 20 ? v.reduce((a, [, h]) => a + h, 0) / v.length : null; }, from = year(1993);
    seas[sea] = Array.from({ length: LAST - 1993 + 1 }, (_, i) => { const h = year(1993 + i); return h === null ? null : Math.round(h - from); });
  } catch (e) { console.warn(sea, e.message); } }
  if (air[id]) { const a = air[id], mean = (l) => l.reduce((x, y) => x + y, 0) / l.length; console.log(id, "air", mean(a.slice(0, 10)).toFixed(2), "->", mean(a.slice(-10)).toFixed(2), sea ? `sea ${seas[sea]?.slice(-3)} mm` : ""); }
}
let world = old.world; if (!world) { // NASA GISTEMP, °C above the 1951 to 1980 average
  const rows = (await (await get("https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv")).text()).split(String.fromCharCode(10)).map((l) => l.split(",")); world = Array.from({ length: LAST - FIRST + 1 }, (_, i) => +rows.find((r) => +r[0] === FIRST + i)[13]);
}
writeFileSync(OUT, JSON.stringify({ world, source: "World: NASA GISTEMP v4. Places: NASA POWER (MERRA-2) yearly mean air temperature at 2 m, °C. NOAA Laboratory for Satellite Altimetry regional sea level, mm above 1993, seasons removed.", first: FIRST, seaFirst: 1993, air, seas }));
