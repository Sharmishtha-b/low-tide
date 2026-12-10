import shore from "./data/shore.json";
import algae from "./data/algae.json";
import climate from "./data/climate.json";
import { topic, warmer } from "./topics.js";
import { FACTS } from "./creature-facts.js";

const link = ([name, url]) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
const km = (v) => (v >= 10 ? Math.round(v).toLocaleString("en-GB") : v), number = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : v.toLocaleString("en-GB"));

// What has changed here, one line for each record this place has.
export function changes(c) {
  const rows = [], add = (name, small, value) => rows.push(`<tr><th scope="row">${name}<small>${small}</small></th><td colspan="2">${value}</td></tr>`);
  if (c.own) { const all = [...(c.own.before ? [c.own.before] : []), ...Object.entries(c.own.at)], [a, v] = all[0], [b, w] = all.at(-1); add(c.own.name, `${a} and ${b}. ${c.own.source ? link(c.own.source) : ""}`, `${number(v)}, then ${number(w)} <small>${c.own.unit}</small>`); }
  const late = []; for (let y = 2016; y <= 2025; y++) { const v = warmer(c, y); if (v !== null) late.push(v); } if (late.length) { const v = late.reduce((a, b) => a + b, 0) / late.length; add("Air temperature", "2016 to 2025, against 1985 to 1994", Math.abs(v) < 0.05 ? "about the same" : `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}°C`); }
  const sea = climate.seas[c.sea]; if (sea) { const i = sea.findLastIndex((v) => v !== null); add("Sea level", `the average for the whole sea, 1993 to ${climate.seaFirst + i}`, `+${(sea[i] / 10).toFixed(1)} cm`); }
  if (c.visit && topic("heat").has(c)) { const top = c.data.years.reduce((a, b) => ((b.dhw ?? -1) > (a.dhw ?? -1) ? b : a)); add("Worst coral heat", "corals start to bleach at 4, and many die at 8", `${top.dhw.toFixed(1)} <small>in ${top.year}</small>`); }
  const s = shore.coasts[c.id]; if (s) add("Coast lost and gained", "1984 to 2015, one total", `−${km(s.lost_km2)} km², +${km(s.gained_km2)} km²`);
  if (topic("algae").has(c)) add("Harmful algae reports", `within 150 km, ${algae.first} to ${algae.first + algae.coasts[c.id].length - 1}`, algae.coasts[c.id].reduce((a, b) => a + b, 0));
  return `<table><tbody>${rows.join("")}</tbody></table>`;
}
// The animals swimming in this pool.
export function residents(c) {
  const who = (c.creatures ?? []).map((k) => FACTS[Array.isArray(k) ? k[1]?.as ?? k[0] : k]); if (!who.length) return "";
  return `<h3>Swimming here</h3><ul class="plain">${who.map(([name, fact, src]) => `<li><b>${name}</b> ${fact} ${link(src)}</li>`).join("")}</ul>`;
}
export const special = (c) => `<h2 id="report-h">${c.name}</h2><p class="lead">${c.hook}</p>
  <div class="two tall"><section><h3>Good to know</h3><ul>${c.facts.map(([h, t, src]) => `<li><b>${h}</b> ${t} ${link(src)}</li>`).join("")}</ul></section><section>${residents(c)}<h3>What has changed</h3>${changes(c)}</section></div>
  <form method="dialog"><button>Back to the water</button></form>`;
