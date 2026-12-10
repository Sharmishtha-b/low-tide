import sea from "./data/ahead.json";

// Two futures, from the IPCC's sixth report. "act" is SSP1-1.9, the lowest pathway. "path" is SSP2-4.5, which ends where today's policies are heading.
export const FUTURES = [2050, 2100];
export const WARMING = { 2050: { act: 1.6, path: 2.0 }, 2100: { act: 1.4, path: 2.7 } }; // °C above 1850 to 1900: the averages for 2041 to 2060, and 2081 to 2100
export const SOURCES = { sea: ["NASA and the IPCC", "https://sealevel.nasa.gov/ipcc-ar6-sea-level-projection-tool"], coral: ["IPCC report, via Wikipedia", "https://en.wikipedia.org/wiki/Special_Report_on_Global_Warming_of_1.5_%C2%B0C"], path: ["Climate Action Tracker", "https://climateactiontracker.org/publications/warming-projections-global-update-2026/"] };
export const SURVIVE = 0.2; // at 1.5°C reefs shrink by 70% to 90%, so about 1 coral in 5 is left. At 2°C it's under 1 in 100.

const FAR = ["aqaba", "rajaampat", "aldabra", "amazon", "maracaibo", "hawaii", "andaman"]; // on the sea, but no tide station close enough: these get the world figure
export const station = (c) => sea.places[c.id]?.[0];
// How much higher the sea is than in 1995 to 2014, in metres: [if we act, today's path]. Null for lakes, and for shores where the world figure would mislead.
export const riseIn = (c, year) => { const p = !c || FAR.includes(c.id) ? sea.world : sea.places[c.id]?.[1]; return p ? p[year] : null; };
export const hasReef = (c) => !c.reefless && c.plants.length > 0;
export const hasFuture = (c) => !c || hasReef(c) || !!riseIn(c, 2100);

const NOT_CORAL = ["starfish", "clamshell", "lobster", "roots", "roots2", "root"];
// Which corals live on if we act: about one in five. The ones you can see best, most of them left of the middle, where the line first stands.
export function survivors(c) {
  const all = c.plants.map(([kind, x, z, size], id) => ({ kind, id, x, score: size - Math.max(0, Math.abs(x) - 5.5) * 2 - Math.max(0, -z - 2.6) * 1.5 - Math.max(0, z - 0.8) * 1.5 })).filter((p) => !NOT_CORAL.includes(p.kind)).sort((a, b) => b.score - a.score);
  const n = Math.min(all.length, Math.max(1, Math.round(all.length * SURVIVE))), live = new Set();
  for (let i = 0; i < n; i++) { const left = i % 3 < 2, p = all.find((p) => !live.has(p.id) && (left ? p.x < -0.8 : p.x > 0.8)) ?? all.find((p) => !live.has(p.id)); live.add(p.id); }
  return live;
}
// Places without a reef keep the oysters, roots and shells they have now.
export const lookAhead = (c, act) => { if (!hasReef(c)) { const now = c.data.years.at(-1); return (kind, id) => c.look(now.year, now.dhw, kind, id); } const live = act ? survivors(c) : new Set(); return (kind, id) => (NOT_CORAL.includes(kind) || live.has(id) ? { bleach: 0, dead: 0 } : { bleach: 1, dead: 1 }); };

export const height = (m) => `${Math.abs(Math.round(m * 100))} cm ${m < 0 ? "lower" : "higher"}`;
const link = ([name, url]) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;

const named = (c) => (/^(Sundarbans|Maldives|Gulf of .*|Bay of .*|.* (Keys|Reef|Hole|Islands|Sea|Peninsula|mouth))$/.test(c.name) ? `the ${c.name}` : c.name);
const capital = (s) => s && s[0].toUpperCase() + s.slice(1);

// The words for either side of the line, and beside it.
export function words(c, year) {
  const rise = riseIn(c, year), reef = c && hasReef(c), w = WARMING[year], bit = (coral, i) => [reef && coral, rise && `sea ${height(rise[i])}`].filter(Boolean).join(", ");
  const local = c && station(c) && !FAR.includes(c.id), from = [rise && SOURCES.sea, reef && SOURCES.coral, SOURCES.path].filter(Boolean).map(link).join(", ");
  return {
    act: ["If we act", `${capital(bit("1 in 5 corals left", 0))} in ${year}`], path: ["If we carry on", `${capital(bit("almost no coral left", 1))} in ${year}`],
    line: c ? `Two futures for ${named(c)}.` : "Two futures for the sea.",
    sub: c ? `On one side we cut emissions fast, and warming is about ${w.act}°C in ${year}. On the other we carry on, and it’s about ${w.path.toFixed(1)}°C.` : `Cut emissions fast, and the world is about ${w.act}°C warmer and the sea ${height(rise[0])}. Carry on, and it’s ${w.path.toFixed(1)}°C and ${Math.round(rise[1] * 100)} cm. Each coast shows both for its own sea.`,
    moment: reef ? "Even the good side has lost a lot. But it still has a reef." : !c ? "Pick a coast to see both." : rise[0] < 0 ? "The land here is rising, so the sea could drop a little." : rise[0] > 0.9 ? "The ground here is sinking too, so the water gains either way." : year === 2050 ? "By 2050 the sea rises much the same either way. The choice shows by 2100." : "The beach is stretched so you can see it move.",
    src: `Projections, not a forecast. ${reef ? "The coral is a world figure. " : ""}${rise ? `Sea level is against 1995 to 2014${c ? (local ? `, at ${station(c)}` : ", and is the world average") : ""}. ` : ""}From ${from}`,
  };
}
