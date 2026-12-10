import { COASTS, plasticIn, PLASTIC_END, tellHeat } from "./coasts.js";
import heatShare from "./data/heat-share.json";
import shore from "./data/shore.json";
import people from "./data/people.json";
import algae from "./data/algae.json";
import climate from "./data/climate.json";
import { lightsFor, riseAt } from "./shore.js";
import { lastCount } from "./records.js";

// Each topic knows its chart, its words and its pins, for the whole world (coast = null) and for one coast.
const YEARS = COASTS[0].data.years.map((y) => y.year), LAST = YEARS.at(-1);
const heatOf = (c, year) => c.data.years.find((y) => y.year === year);
const level = (d) => (d >= 8 ? "hot" : d >= 4 ? "warm" : "");
const bars = (fn) => YEARS.map((year) => fn(year) ?? { value: null, kind: "none" });
const pct = (v) => (v < 9.95 ? v.toFixed(1) : Math.round(v));
const count = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} million` : (Math.round(n / 1000) * 1000).toLocaleString("en-GB"));
const km = (v) => (v >= 10 ? Math.round(v).toLocaleString("en-GB") : v);

const share = (year) => heatShare.years[year]?.[1]; // % of the sea at 8 or more
export const shareOf = (year) => `${pct(share(year))}%`;
const epoch = (year) => Math.floor(year / 5) * 5; // people are counted every five years
const crowd = (y) => { const [a, b] = COASTS.filter((c) => people.coasts[c.id]).sort((p, q) => people.coasts[q.id][y] - people.coasts[p.id][y]); return people.coasts[a.id][y] > living(y) * 0.8 ? `Almost all of them live near ${a.name}.` : `Most of them live near ${a.name} and the ${b.name}.`; };
const living = (year) => COASTS.reduce((sum, c) => sum + (people.coasts[c.id]?.[epoch(year)] ?? 0), 0);
const reports = (c, year) => (c ? algae.coasts[c.id] : algae.world)[year - algae.first];

// Air temperature against the average of the first ten years, 1985 to 1994.
export const airOf = (c) => (c ? climate.air[c.id] : climate.world);
export const warmer = (c, year) => { const a = airOf(c), v = a[year - climate.first]; return v == null ? null : v - a.slice(0, 10).reduce((x, y) => x + y, 0) / 10; };
export const degrees = (v) => `${Math.abs(v).toFixed(1)}°C`;

// NOAA's sea level regions, in words.
const SEAS = { crs: "the Caribbean", scs: "the South China Sea", pac: "the Pacific", t: "the tropical oceans", goa: "this whole gulf", bob: "the Bay of Bengal", ads: "the Adriatic", ind: "the Indian Ocean", ars: "the Arabian Sea", so: "the Southern Ocean", na: "the North Atlantic", mds: "the Mediterranean", nrs: "the North Sea", int: "the seas of Indonesia", yls: "the Yellow Sea", atl: "the Atlantic", ans: "the Andaman Sea" };
const cm = (mm) => `${(mm / 10).toFixed(1)} cm`;
const number = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : v.toLocaleString("en-GB"));

// What somebody counted on this one coast: people, oysters, tigers, the size of a lake. Only coasts with such a record have this topic.
const OWN = {
  id: "own", name: "", has: (c) => !!c?.own,
  chart: (c) => ({ values: bars((y) => (c.own.at[y] === undefined ? null : { value: c.own.drop ? c.own.at[y] - c.own.before[1] : c.own.at[y], kind: "" })), guides: [], note: "No bar means no count", label: `Year, ${c.own.label}` }),
  tell(c, year) {
    const o = c.own; if (o.say[year]) return o.say[year]; if (o.events?.includes(year)) { const said = c.tell?.(heatOf(c, year), ""); if (said) return said; }
    const last = lastCount(o, year); if (!last) return ["Nobody had counted yet.", `The first count we found is from ${Object.keys(o.at)[0]}.`]; const [when, n] = last, next = Object.keys(o.at).map(Number).find((y) => y > year);
    return when === year ? [`${number(n)} ${o.unit}.`, `That’s ${o.label}.`] : [`${number(n)} ${o.unit}, in ${when}.`, `We found no count for ${year}. ${next ? `The next one is ${next}.` : "That’s the latest."}`];
  },
  pin: () => ({ text: "", level: "", size: 0 }),
};

export const TOPICS = [
  {
    id: "heat", name: "Coral heat", has: (c) => !c || (!c.reefless && c.data.years.some((y) => y.dhw !== null)),
    chart: (c) => (c
      ? { values: bars((y) => (heatOf(c, y).dhw === null ? null : { value: heatOf(c, y).dhw, kind: level(heatOf(c, y).dhw) })), guides: c.reefless ? [[8, "enough to kill coral"]] : [[4, "bleaching starts"], [8, "deaths likely"]], label: `Year, ${c.reefless ? "sea" : "reef"} heat near ${c.name}` }
      : { values: bars((y) => share(y) && { value: share(y), kind: share(y) >= 20 ? "hot" : share(y) >= 10 ? "warm" : "" }), guides: [[20, "a fifth of the sea"]], label: "Year, share of the sea too hot for coral" }),
    tell(c, year) {
      if (c) return tellHeat(c, heatOf(c, year));
      if (year === 1985) return ["This is the sea in 1985.", "Colours start in 1986, when NOAA’s yearly maps begin. Amber is hot enough to bleach coral. Red is hot enough to kill it."];
      if (year === LAST) return [`${year} isn’t over yet.`, "NOAA’s map for this year comes when it ends. The number on each reef is its heat so far."];
      const line = `${pct(share(year))}% of the sea was too hot for coral.`;
      if (year === 1998) return [line, "The dark red band in the Pacific is El Niño."];
      if (year === 2024) return [line, `The most in this record. In 1986 it was ${pct(share(1986))}%.`];
      return [line, "Amber is hot enough to bleach coral. Red is hot enough to kill it. The number on each reef is its heat."];
    },
    pin: (c, year) => { const d = heatOf(c, year).dhw; if (d === null) return { text: "", level: "", size: 0 }; return { text: d.toFixed(1), level: level(d), size: Math.min(1, d / 20) }; },
  },
  {
    id: "air", name: "Warming", has: (c) => !!airOf(c),
    chart: (c) => ({ values: bars((y) => { const v = warmer(c, y); return v === null ? null : { value: Math.max(0, v), kind: v >= 1 ? "hot" : v >= 0.5 ? "warm" : "" }; }), guides: [[0.5, "+0.5°C"], [1, "+1°C"]], label: `Year, how much warmer than 1985 to 1994 ${c ? "at " + c.name : "worldwide"}` }),
    tell(c, year) {
      const v = warmer(c, year), where = c ? "The air here" : "The world";
      if (v === null) return [`${year} isn’t over yet.`, "The yearly temperature comes when it ends."];
      const line = Math.abs(v) < 0.05 ? `${where} was about average.` : `${where} was ${degrees(v)} ${v > 0 ? "warmer" : "cooler"}.`;
      const all = airOf(c), top = Math.max(...all), record = all[year - climate.first] === top ? ` This is the hottest year since ${climate.first}.` : "";
      return [line, `That’s against the average for 1985 to 1994.${record}${c ? "" : " The number on each coast is its own change."}`];
    },
    pin: (c, year) => { const v = warmer(c, year); return v === null ? { text: "not yet", level: "", size: 0 } : { text: `${v < 0 ? "−" : "+"}${degrees(v)}`, level: v >= 1 ? "hot" : v >= 0.5 ? "warm" : "", size: Math.max(0, Math.min(0.6, v * 0.4)) }; },
  },
  {
    id: "sea", name: "Sea level", has: (c) => !c || !!climate.seas[c.sea],
    chart: (c) => ({ values: bars((y) => { const v = climate.seas[c ? c.sea : "gbl"][y - climate.seaFirst]; return v == null ? null : { value: Math.max(0, v) / 10, kind: v >= 100 ? "hot" : v >= 50 ? "warm" : "" }; }), guides: [[5, "5 cm higher"], [10, "10 cm higher"]], label: `Year, how much higher the sea is than in 1993 ${c ? "near " + c.name : "worldwide"}` }),
    tell(c, year) {
      const list = climate.seas[c ? c.sea : "gbl"], v = list[year - climate.seaFirst], where = c ? `That’s the average for ${SEAS[c.sea]}, not this one shore.` : "The number on each coast is for its own sea.";
      if (year < climate.seaFirst) return ["No satellite was measuring yet.", "The record starts in 1993, when satellites began to measure the height of the sea."];
      if (v == null) { const at = list.findLastIndex((x) => x !== null); return [`No figure yet for ${year}.`, `In ${climate.seaFirst + at} the sea was ${cm(list[at])} higher than in 1993. ${where}`]; }
      if (year === climate.seaFirst) return ["This is where the measuring starts.", `Every later year is compared with it.${c ? "" : ` ${where}`}`];
      return [`The sea was ${cm(Math.abs(v))} ${v < 0 ? "lower" : "higher"}.`, `Compared with 1993. ${where}${c ? " The beach is stretched so you can see it move." : ""}`];
    },
    pin: (c, year) => { const v = year <= climate.seaFirst ? null : riseAt(c, year); return v === null ? { text: "", level: "", size: 0 } : { text: `${v < 0 ? "−" : "+"}${cm(Math.abs(v))}`, level: v >= 100 ? "hot" : v >= 50 ? "warm" : "", size: Math.max(0, Math.min(0.55, v / 260)) }; },
  },
  {
    id: "plastic", name: "Plastic", has: (c) => !c || !!c.litter,
    chart: () => ({ values: bars((y) => y <= PLASTIC_END && { value: plasticIn(y).mean, kind: "" } || null), guides: [[100, "100 trillion pieces"]], label: "Year, plastic afloat worldwide" }),
    tell(c, year) {
      const p = plasticIn(year), n = Math.round(p.mean), line = year > PLASTIC_END ? `The plastic estimate stops at ${PLASTIC_END}.` : `${n} trillion pieces of plastic afloat.`;
      if (c) return [line, `That’s worldwide. ${c.litter ? "The litter here follows it, because we found no yearly count for this water." : "We found no yearly count for this coast."}`];
      if (year > PLASTIC_END) return [line, `So the specks stay at ${n} trillion pieces. Each one is 100 billion.`];
      if (year === PLASTIC_END) return [line, `The most in this record. The true number could be anywhere from ${Math.round(p.low)} to ${Math.round(p.high)} trillion.`];
      return [line, "Each speck is 100 billion of them, and most pieces are tiny. The specks show how much there is, not where."];
    },
    pin: () => ({ text: "", level: "", size: 0 }),
  },
  {
    id: "shore", name: "Shoreline", has: (c) => !c || !!shore.coasts[c.id],
    chart: () => ({ values: bars((y) => (y <= shore.to ? { value: 1, kind: "flat" } : null)), guides: [], note: `One total for ${shore.from} to ${shore.to}`, label: "Year. Shoreline change is one total, so it stays the same" }),
    tell(c) {
      if (!c) return [`${(Math.round(shore.world.lost_km2 / 1000) * 1000).toLocaleString("en-GB")} km² of coast lost.`, "Red is land lost to the sea or the tides. Teal is land gained, about half as much. Much of the change is made by people."];
      const s = shore.coasts[c.id];
      if (s.gained_km2 > s.lost_km2) return [`${km(s.gained_km2)} km² gained, ${km(s.lost_km2)} km² lost.`, `Within 100 km, 1984 to 2015. ${c.id === "florida" ? "Nearly all the gain was tidal ground turning into permanent land. " : ""}Dashes mark the average shore in 1984.`];
      return [`${km(s.lost_km2)} km² of land lost here.`, `${km(s.gained_km2)} km² was gained. That’s within 100 km, from 1984 to 2015. ${c.shoreNote ? c.shoreNote + " " : ""}${s.lost_m < 20 ? "On average the shore barely moved." : "Dashes mark the average shore in 1984."}`];
    },
    pin: (c) => { const s = shore.coasts[c.id], net = s.gained_km2 - s.lost_km2; return { text: `${net < 0 ? "−" : "+"}${km(+Math.abs(net).toFixed(1))} km²`, level: net < -50 ? "hot" : net < 0 ? "warm" : "", size: net < -50 ? 0.5 : net < 0 ? 0.22 : 0 }; },
  },
  {
    id: "people", name: "People nearby", has: (c) => !c || !!people.coasts[c.id],
    chart: (c) => ({ values: bars((y) => (y % 5 ? null : { value: c ? people.coasts[c.id]?.[y] ?? null : living(y), kind: "" })), guides: [], label: `Year, people living near ${c ? c.name : "these coasts"}` }),
    tell(c, year) {
      const e = epoch(year), n = c ? people.coasts[c.id][e] : living(e), was = c ? people.coasts[c.id][1985] : living(1985), soon = e >= people.projected_from ? " The 2025 figure is a projection." : "";
      const then = e === 1985 ? "The count comes every five years." : n / was >= 1.5 ? `That’s ${(n / was).toFixed(1)} times as many as in 1985.` : `In 1985 it was ${count(was)}.`;
      if (!c) return [`${count(n)} people around seven of these coasts.`, `${crowd(e)} ${then}${soon}`];
      return [`${count(n)} people live within 100 km.`, `${n < 1e5 ? "So few that they get a single light on the shore. Elsewhere one light is 100,000 people." : `${lightsFor(c, year) === 1 ? "That’s one light" : `${lightsFor(c, year)} lights`} on the shore, 100,000 people each.`} ${c.id === "florida" ? "So few, yet the heat is extreme: it comes from the whole world’s emissions." : then}${soon}`];
    },
    pin: (c, year) => { const n = people.coasts[c.id]?.[epoch(year)]; if (!n) return { text: "", level: "", size: 0 }; return { text: count(n), level: "", size: Math.min(0.7, n / 6e7) }; },
  },
  {
    id: "algae", name: "Algae", has: (c) => !c || !!algae.coasts[c.id]?.some(Boolean),
    chart: (c) => ({ values: bars((y) => (reports(c, y) === undefined ? null : { value: reports(c, y), kind: "" })), guides: [], label: `Year, reports of harmful algae ${c ? "near " + c.name : "worldwide"}` }),
    tell(c, year) {
      const n = reports(c, year), looking = "More reports can also mean more people checking.";
      if (n === undefined) return [`No reports in yet for ${year}.`, "Countries send these to UNESCO’s database, often a year or more later."];
      if (!c) return [`${n} report${n === 1 ? "" : "s"} of harmful algae.`, `Some blooms make toxins that poison shellfish, fish and people. ${looking}`];
      if (!algae.coasts[c.id].some(Boolean)) return ["No reports from this coast.", "That may mean nobody sent any to UNESCO’s database, not that there were no blooms."];
      return [n ? `${n} report${n === 1 ? "" : "s"} of harmful algae nearby.` : "No reports nearby this year.", `Within 150 km. Some blooms make shellfish poisonous to eat. ${looking}`];
    },
    pin: (c, year) => { const n = reports(c, year) ?? 0; return { text: n ? `${n} report${n === 1 ? "" : "s"}` : "none", level: n >= 8 ? "hot" : n ? "warm" : "", size: Math.min(0.6, n / 25 + (n ? 0.17 : 0)) }; },
  },
];
export const topic = (id) => (id === "own" ? OWN : TOPICS.find((t) => t.id === id));
export const topicsFor = (c) => [OWN, ...TOPICS].filter((t) => t.has(c));
export const leadOf = (c) => (c?.own ? OWN : topicsFor(c)[0]); // what a coast opens with
export const pinFor = (t, c, year) => (t.has(c) ? t.pin(c, year) : { text: "", level: "", size: 0 });
export const SHORE_PLACES = shore.places;
export const ALGAE_PLACES = algae.places.map(([lat, lon, list]) => [lat, lon, Object.fromEntries(list.map(([i, n]) => [algae.first + i, n]))]);

// One year in a few words, for the two sides of the comparison.
export function brief(t, c, year) {
  if (t.id === "heat") { if (year === 1985 && c.then) return c.then; const d = heatOf(c, year).dhw; return d === null ? (year === 1985 ? "heat maps start in 1986" : "no heat map yet") : d >= 8 ? `heat ${d.toFixed(1)}, enough to kill coral` : d >= 4 ? `heat ${d.toFixed(1)}, corals turn white` : `heat ${d.toFixed(1)}, safe for coral`; }
  if (t.id === "air") { const v = warmer(c, year); return v === null ? "no yearly figure yet" : Math.abs(v) < 0.05 ? "about average" : `${degrees(v)} ${v > 0 ? "warmer" : "cooler"}`; }
  if (t.id === "sea") return year < climate.seaFirst ? "not measured yet" : `sea ${cm(Math.abs(riseAt(c, year)))} ${riseAt(c, year) < 0 ? "lower" : "higher"}`;
  if (t.id === "plastic") return `${Math.round(plasticIn(year).mean)} trillion pieces worldwide`;
  if (t.id === "shore") return year === 1985 ? "the old shore" : "the shore by 2015";
  if (t.id === "people") return `${count(people.coasts[c.id][epoch(year)])} people`;
  if (t.id === "algae") { const n = reports(c, year); return n === undefined ? "no reports in yet" : `${n} algae report${n === 1 ? "" : "s"}`; }
  const last = lastCount(c.own, year) ?? (c.own.before && c.own.before[0] <= year ? c.own.before : null); return last ? `${last[1] >= 1e6 ? number(last[1]) : last[1].toLocaleString("en-GB", { maximumFractionDigits: 1 })} ${c.own.unit}${+last[0] === year ? "" : ` in ${last[0]}`}` : "not counted yet";
}
