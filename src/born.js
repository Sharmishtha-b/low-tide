// "Since you were born": the same records, told from the year a visitor was born. The year stays in their own browser.
import { COASTS, plasticIn, PLASTIC_END } from "./coasts.js";
const REEFS = COASTS.filter((c) => !c.reefless); // this story is told in coral heat, so it uses the coasts with reefs
import { MOMENTS } from "./reports.js";
import heatShare from "./data/heat-share.json";

const FIRST = 1985, NOW = COASTS[0].data.years.at(-1).year, KEY = "low-tide-born";
const keep = (v) => { try { v === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch {} };
export let born = (() => { try { return +localStorage.getItem(KEY) || null; } catch { return null; } })();
export const ageLine = (year) => { if (!born) return ""; const n = year - born; return n > 0 ? `You turned ${n}.` : n === 0 ? "The year you were born." : `${-n} year${n === -1 ? "" : "s"} before you were born.`; };

const pct = (v) => (v < 9.95 ? v.toFixed(1) : Math.round(v)), shares = Object.entries(heatShare.years).map(([y, v]) => [+y, v[1]]);
const CHOSEN = [["florida", 2023], ["world", 2014], ["sundarbans", 2007], ["louisiana", 2005], ["louisiana", 2010], ["galapagos", 2001], ["world", 1998], ["cairns", 2016], ["manila", 2008], ["cairns", 2004], ["aqaba", 2024], ["sundarbans", 1997], ["manila", 1988]];

function facts(b) {
  const from = Math.max(b, FIRST), span = (c) => c.data.years.filter((y) => y.year >= from && y.dhw !== null);
  const coasts = REEFS.map((c) => { const all = span(c); return { c, deadly: all.filter((y) => y.dhw >= 8).length, of: all.length }; }).sort((a, z) => z.deadly - a.deadly);
  const start = shares.find(([y]) => y >= b), peak = shares.filter(([y]) => y >= b).sort((a, z) => z[1] - a[1])[0];
  return { from, coasts, start, peak, plastic: b < PLASTIC_END ? [Math.max(b, FIRST), Math.round(plasticIn(Math.max(b, FIRST)).mean), Math.round(plasticIn(PLASTIC_END).mean)] : null, moments: CHOSEN.filter(([, y]) => y >= b).slice(0, 5).sort((a, z) => a[1] - z[1]).map(([id, y]) => [y, COASTS.find((c) => c.id === id)?.name, MOMENTS[id][y]]) };
}

function story(b) {
  const f = facts(b), top = f.coasts[0], age = (y) => (y === b ? "the year you were born" : `you turned ${y - b}`);
  const lead = f.start && f.peak[1] > f.start[1] * 1.15 ? `${f.start[0] === b ? "The year you were born" : `In ${f.start[0]}, when NOAA’s maps begin and ${age(f.start[0])}`}, ${pct(f.start[1])}% of the sea got too hot for coral. ${f.peak[0] === b ? "That is the record so far." : `In ${f.peak[0]} it was ${pct(f.peak[1])}%.`}` : `You were born into the hottest seas on record.`;
  return { f, top, lead, age };
}

// A picture to save: every coast as a row of years, starting from theirs.
async function picture(b) {
  await document.fonts.load('500 100px "Newsreader Variable"'); const { f, lead } = story(b), W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const sea = x.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, "#0b4c56"); sea.addColorStop(1, "#04232b"); x.fillStyle = sea; x.fillRect(0, 0, W, H); x.fillStyle = "#fffaf2"; x.textBaseline = "alphabetic";
  const serif = (s) => (x.font = `500 ${s}px "Newsreader Variable", Georgia, serif`), sans = (s) => (x.font = `500 ${s}px "Figtree Variable", system-ui, sans-serif`);
  serif(50); x.fillText("The sea since", 80, 130); serif(230); x.fillText(String(b), 68, 320); serif(42); let y = 405, line = "";
  for (const word of lead.split(" ")) { if (x.measureText(line + word).width > W - 170) { x.fillText(line, 80, y); y += 52; line = ""; } line += word + " "; } x.fillText(line, 80, y);
  const top = y + 70, step = (H - 130 - top) / REEFS.length, left = 80, wide = W - 160;
  REEFS.forEach((k, r) => { const at = top + r * step, list = k.data.years.filter((q) => q.year >= f.from), w = wide / list.length; x.fillStyle = "#fffaf2"; sans(26); x.fillText(k.name, left, at + 22); list.forEach((q, i) => { x.fillStyle = q.dhw === null ? "#ffffff18" : q.dhw >= 8 ? "#ff6a45" : q.dhw >= 4 ? "#f0a947" : "#8fc7c2"; x.fillRect(left + i * w, at + 34, Math.max(w - 2, 1), step - 54); }); });
  x.fillStyle = "#cfe9e6"; sans(24); x.fillText(`Each block is a year, up to ${NOW}. Amber can bleach coral. Red can kill it. Low Tide, from NOAA data.`, 80, H - 60, W - 160);
  const blob = await new Promise((go) => c.toBlob(go, "image/png")), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `low-tide-since-${b}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export function show(el, { onPlay, onChange }) {
  const ask = (note = "") => {
    el.innerHTML = `<h2 id="born-h">Since you were born</h2><p class="lead">Which year was that?</p><form id="born-form"><input name="year" inputmode="numeric" autocomplete="bday-year" maxlength="4" size="4" placeholder="2001" aria-label="The year you were born" value="${born ?? ""}" required><button>Show me</button></form><p class="fine" role="status">${note || "It stays in this browser. Nothing is sent anywhere."}</p>`;
    el.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const y = Math.round(+new FormData(e.target).get("year")); if (!(y >= 1900 && y <= NOW)) return ask(`Type a year from 1900 to ${NOW}.`); born = y; keep(y); onChange(); tell(); });
    el.querySelector("input").focus();
  };
  const tell = () => {
    const b = born, { f, top, lead, age } = story(b);
    el.innerHTML = `<h2 id="born-h">The sea since ${b}</h2><p class="lead">${lead}</p>
    <div class="lives" role="img" aria-label="For each reef coast, one block for each year since ${f.from}. ${f.coasts.map((k) => `${k.c.name}: ${k.deadly} deadly years.`).join(" ")}">${f.coasts.map(({ c, deadly }) => `<b>${c.name}</b><span class="strip">${c.data.years.filter((y) => y.year >= f.from).map((y) => `<i title="${y.year}: ${y.dhw ?? "no map"}" class="${y.dhw === null ? "gap" : y.dhw >= 8 ? "hot" : y.dhw >= 4 ? "warm" : ""}"></i>`).join("")}</span><small>${deadly}</small>`).join("")}</div>
    <p class="key"><span>${f.from}</span><span><i class="warm"></i>can bleach coral</span><span><i class="hot"></i>can kill it (counted on the right)</span><span>${NOW}</span></p>
    <p>${top.c.name} has had ${top.deadly} year${top.deadly === 1 ? "" : "s"} of heat that can kill coral${b < FIRST ? ` since ${FIRST}, when these records begin` : " in your lifetime"}.${f.plastic && f.plastic[2] > f.plastic[1] * 1.2 ? ` Plastic afloat worldwide went from ${f.plastic[1]} trillion pieces in ${f.plastic[0]} to ${f.plastic[2]} trillion in ${PLASTIC_END}.` : ""}</p>
    ${f.moments.length ? `<h3>You were there</h3><ul class="there">${f.moments.map(([y, where, what]) => `<li><b>${y}, ${age(y)}.</b> ${where ? `${where}: ` : ""}${what}</li>`).join("")}</ul>` : ""}
    <div class="acts"><button type="button" id="born-play">Play my years</button><button type="button" id="born-save">Save as a picture</button><button type="button" id="born-again">Change the year</button></div>`;
    el.scrollTop = 0; el.querySelector("#born-play").onclick = () => { el.close(); onPlay(f.from); }; el.querySelector("#born-save").onclick = () => picture(b); el.querySelector("#born-again").onclick = () => ask();
  };
  born ? tell() : ask(); el.showModal(); el.scrollTop = 0; el.querySelector("input")?.focus();
}
