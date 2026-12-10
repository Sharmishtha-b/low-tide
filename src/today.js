// "Today in the sea": NOAA's newest readings and the headlines come from public/today.json (see scripts/today.mjs).
// Water temperature and tides are read live from Open-Meteo when the page is opened. Only the ten coasts' positions are sent.
import { COASTS } from "./coasts.js";

const AT = { florida: [24.5, -81.6, "America/New_York"], aqaba: [28.9, 34.75, "Asia/Amman"], manila: [14.4, 120.6, "Asia/Manila"], cairns: [-16.6, 146.1, "Australia/Brisbane"], galapagos: [-0.6, -90.6, "Pacific/Galapagos"], louisiana: [28.9, -90.1, "America/Chicago"], sundarbans: [21.3, 89.6, "Asia/Dhaka"], venice: [45.3, 12.6, "Europe/Rome"], maldives: [4.2, 73.2, "Indian/Maldives"], mumbai: [18.9, 72.6, "Asia/Kolkata"] };
const day = (iso) => new Date(iso + "T12:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long" });
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const the = (c) => ({ florida: "the Florida Keys", aqaba: "the Gulf of Aqaba", cairns: "the Great Barrier Reef", galapagos: "the Galápagos", sundarbans: "the Sundarbans", maldives: "the Maldives" })[c.id] ?? c.name;

let saved; // one copy is enough: it changes once a day
export const load = () => (saved ??= fetch(`${import.meta.env.BASE_URL}today.json`).then((r) => r.json()).catch(() => null));
const rank = (t) => COASTS.filter((c) => t.coasts[c.id]).sort((a, b) => (t.coasts[b.id].warmer ?? -9) - (t.coasts[a.id].warmer ?? -9));

// One line of real news for the opening page.
export async function headline() {
  const t = await load(); if (!t) return ""; const c = rank(t)[0], w = t.coasts[c?.id]?.warmer;
  const date = t.coasts[c?.id]?.date, old = Date.now() - Date.parse(date ?? 0) > 6 * 864e5; // the readings only change when the site is rebuilt, so never call an old one "now"
  return w >= 0.5 ? (old ? `On ${day(date)}, the sea at ${the(c)} was ${w.toFixed(1)}°C warmer than usual.` : `Right now, the sea at ${the(c)} is ${w.toFixed(1)}°C warmer than usual.`) : "See what the sea is doing today.";
}

// The next turn of the tide: the lowest of three hourly heights, sharpened by fitting a curve through them.
function nextLow(times, h, now) {
  for (let i = 1; i < h.length - 1; i++) {
    if (!(h[i] <= h[i - 1] && h[i] < h[i + 1])) continue;
    const bend = h[i - 1] - 2 * h[i] + h[i + 1], when = times[i] + (bend ? (0.5 * (h[i - 1] - h[i + 1])) / bend : 0) * 3600; if (when > now) return when;
  }
}
async function live() {
  const ids = Object.keys(AT), q = new URLSearchParams({ latitude: ids.map((i) => AT[i][0]), longitude: ids.map((i) => AT[i][1]), current: "sea_surface_temperature", hourly: "sea_level_height_msl", past_days: 1, forecast_days: 3, timeformat: "unixtime" });
  const r = await fetch(`https://marine-api.open-meteo.com/v1/marine?${q}`); if (!r.ok) throw new Error(r.status);
  const now = Date.now() / 1000; return Object.fromEntries((await r.json()).map((p, i) => [ids[i], { temp: p.current.sea_surface_temperature, low: nextLow(p.hourly.time, p.hourly.sea_level_height_msl, now) }]));
}
const clock = (id, s) => new Date(s * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: AT[id][2] });
const wait = (s) => { const m = Math.max(0, Math.round((s - Date.now() / 1000) / 60)); return m < 60 ? `in ${m} min` : `in ${Math.floor(m / 60)} h ${m % 60} min`; };
const state = (d) => (d >= 8 ? ["hot", "Deadly for coral"] : d >= 4 ? ["warm", "Bleaching likely"] : d >= 1 ? ["", "Warm"] : ["", "Calm"]);

export async function show(el, onPick) {
  el.innerHTML = `<h2 id="today-h">Today in the sea</h2><p class="lead">Asking the satellites…</p>`; el.showModal(); el.scrollTop = 0;
  const t = await load(), close = `<form method="dialog"><button>Close</button></form>`;
  if (!t) { el.innerHTML = `<h2 id="today-h">Today in the sea</h2><p class="lead">Today’s readings didn’t load. Try again in a little while.</p>${close}`; return; }
  const order = rank(t), top = order[0], w = t.coasts[top.id], usual = (v) => (v === null || v === undefined ? "–" : Math.abs(v) < 0.05 ? "as usual" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}°C`);
  el.innerHTML = `<h2 id="today-h">Today in the sea</h2>
  <p class="lead">${w.warmer >= 0.5 ? `The sea at ${the(top)} ${Date.now() - Date.parse(w.date) > 6 * 864e5 ? `was ${w.warmer.toFixed(1)}°C warmer than usual on ${day(w.date)}` : `is ${w.warmer.toFixed(1)}°C warmer than usual for this time of year`}.` : "No coast here is much warmer than usual."}</p>
  <div class="scroll"><table><thead><tr><td></td><th scope="col">Water now</th><th scope="col">Compared with usual</th><th scope="col">Heat stress</th><th scope="col">Next low tide</th></tr></thead><tbody>
  ${order.map((c) => { const r = t.coasts[c.id], [kind, word] = state(r.dhw ?? 0); return `<tr data-id="${c.id}"><th scope="row"><button type="button">${c.name}</button></th><td class="temp">…</td><td>${usual(r.warmer)}</td><td>${r.dhw === null ? "–" : `<i class="dot ${kind}"></i>${r.dhw.toFixed(1)} <small>${c.reefless && r.dhw >= 4 ? "on the coral scale" : word}</small>`}</td><td class="low">…</td></tr>`; }).join("")}
  </tbody></table></div>
  ${t.news.length ? `<h3>Reef news</h3><ul class="news">${t.news.map((n) => `<li><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a> <small>${esc(n.who)}, ${day(n.date)}</small></li>`).join("")}</ul>` : ""}
  <p class="fine">Heat stress and “usual” are NOAA satellite readings from one patch of sea near each coast, updated every day by NOAA and copied here each time this site is rebuilt. Heat stress adds up over 12 weeks, so it can be high even when the water is back to normal. The newest is from ${day(order.map((c) => t.coasts[c.id].date).sort().at(-1))}. Water now and tides are computer forecasts from <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a>, in each coast’s own time. Don’t use them to plan a swim or a boat trip.</p>${close}`;
  el.querySelectorAll("tbody button").forEach((b) => b.addEventListener("click", () => { el.close(); onPick(COASTS.findIndex((c) => c.id === b.closest("tr").dataset.id)); }));
  const now = await live().catch(() => null);
  el.querySelectorAll("tbody tr").forEach((tr) => { const p = now?.[tr.dataset.id]; tr.querySelector(".temp").textContent = p?.temp === undefined || p.temp === null ? "–" : `${p.temp.toFixed(1)}°C`; tr.querySelector(".low").innerHTML = p?.low ? `${clock(tr.dataset.id, p.low)} <small>${wait(p.low)}</small>` : "–"; });
}
