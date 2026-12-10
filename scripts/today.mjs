// What the sea is doing now, and the latest reef news. Writes public/today.json. The dev server and the build both run it, and so does `npm run today`.
// NOAA's server doesn't let web pages read it directly, so this has to happen here and not in the visitor's browser.
import { readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../public/today.json", import.meta.url), ERDDAP = "https://coastwatch.noaa.gov/erddap/griddap";
const SEA = { florida: [24.5, -81.6], aqaba: [28.9, 34.75], manila: [14.4, 120.4], cairns: [-16.6, 146.1], galapagos: [-0.6, -90.1], louisiana: [28.9, -90.1], sundarbans: [21.3, 89.6], venice: [45.2, 12.7], maldives: [4.2, 73.2], mumbai: [18.8, 72.5] };
const FEEDS = [
  ["Mongabay", "https://news.mongabay.com/feed/?topic=coral-reefs"], ["Mongabay", "https://news.mongabay.com/feed/?topic=mangroves"], ["Mongabay", "https://news.mongabay.com/feed/?topic=plastic"],
  ["The Guardian", "https://www.theguardian.com/environment/coral/rss"],
];

const get = async (url, tries = 3) => {
  try { const r = await fetch(url, { signal: AbortSignal.timeout(45000) }); if (!r.ok) throw new Error(`${r.status}`); return r; }
  catch (e) { if (tries < 2) throw new Error(`${e.message} ${e.cause?.code ?? ""}`); await new Promise((go) => setTimeout(go, 1500)); return get(url, tries - 1); }
};
// The middle value of the small patch of sea around a point: land and cloud gaps are empty there.
async function patch(set, name, [lat, lon], when) {
  const q = encodeURI(`${name}[(${when})][(${(lat - 0.15).toFixed(2)}):(${(lat + 0.15).toFixed(2)})][(${(lon - 0.15).toFixed(2)}):(${(lon + 0.15).toFixed(2)})]`);
  const rows = (await (await get(`${ERDDAP}/${set}.json?${q}`)).json()).table.rows, v = rows.map((r) => r[3]).filter((x) => x !== null && Number.isFinite(x)).sort((a, b) => a - b);
  return { date: rows[0][0].slice(0, 10), value: v.length ? Math.round(v[v.length >> 1] * 10) / 10 : null };
}
const clean = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, "\"").replace(/&apos;/g, "’").replace(/&amp;/g, "&").trim();
const field = (item, tag) => clean(item.match(new RegExp(`<${tag}[^>]*>([^]*?)</${tag}>`))?.[1] ?? "");

export async function today({ hours = 6 } = {}) {
  let old = {}; try { old = JSON.parse(readFileSync(OUT, "utf8")); } catch {}
  if (Date.now() - Date.parse(old.made ?? 0) < hours * 36e5) return old;
  const coasts = { ...old.coasts };
  const todo = Object.entries(SEA), again = new Set();
  for (const [id, at] of todo) try { // one at a time, to go easy on the server
    const dhw = await patch("noaacrwdhwDaily", "degree_heating_week", at, "last"), warm = await patch("noaacrwsstanomalyDaily", "sea_surface_temperature_anomaly", at, "last");
    coasts[id] = { date: dhw.date, dhw: dhw.value, warmer: warm.value };
  } catch (e) { if (again.has(id)) console.warn(`today: ${id}: ${e.message}`); else { again.add(id); todo.push([id, at]); } } // one more go at the end
  const found = [];
  for (const [who, url] of FEEDS) try {
    for (const [, i] of (await (await get(url)).text()).matchAll(/<item>([\s\S]*?)<\/item>/g)) { const day = new Date(field(i, "pubDate")); if (day > 0) found.push({ who, title: field(i, "title"), url: field(i, "link"), date: day.toISOString().slice(0, 10) }); }
  } catch (e) { console.warn(`today: ${url}: ${e.message}`); }
  const sea = /coral|reef|\bseas?\b|seabird|ocean|mangrove|plastic|\bfish|coast|marine|el niño|turtle|whale|shark|beach|tide|iguana|delta|wetland/i;
  const seen = new Set(), news = found.filter((n) => sea.test(n.title) && !/award|podcast/i.test(n.title) && /^https:\/\//.test(n.url) && !seen.has(n.url) && seen.add(n.url)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  const out = { made: new Date().toISOString(), coasts, news: news.length ? news : old.news ?? [] };
  writeFileSync(OUT, JSON.stringify(out, null, 1)); return out;
}
if (process.argv[1]?.endsWith("today.mjs")) console.log(JSON.stringify(await today({ hours: 0 }), null, 1));
