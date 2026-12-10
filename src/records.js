import heat from "./data/heat.json";
import { WHERE } from "./where.js";
import { MathUtils } from "three";

// What's on disk for a place: where it is, its sea level region, and its yearly coral heat if there is any.
export const YEARS = Array.from({ length: 42 }, (_, i) => heat.first + i);
export const byHeat = (dhw) => MathUtils.smoothstep(dhw ?? 0, 2.5, 12.5); // NOAA's scale: bleaching from about 4, widespread deaths from about 8
export const place = (id) => { const [lat, lon, sea] = WHERE[id], list = heat.places[id]; return { lat, lon, sea, data: { updated: null, years: YEARS.map((year, i) => ({ year, dhw: list?.[i] ?? null })) } }; };

// Records counted on the spot: people, oysters, tigers, lake size. `at` holds only the years somebody counted. `before` is the last count before 1985.
export const lastCount = (own, year) => { const years = Object.keys(own.at).map(Number).filter((y) => y <= year), y = years.length ? Math.max(...years) : null; return y ? [y, own.at[y]] : own.before ?? null; };
export const between = (own, year) => { // a straight line between counts, only for moving the shore
  const all = [...(own.before ? [own.before] : []), ...Object.entries(own.at).map(([y, v]) => [+y, v])], j = all.findIndex(([y]) => y >= year);
  if (j < 0) return all.at(-1)[1]; if (j === 0) return all[0][1]; const [a, s] = all[j - 1], [b, t] = all[j]; return s + ((t - s) * (year - a)) / (b - a);
};
