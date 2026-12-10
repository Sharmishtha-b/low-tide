import { COASTS } from "./coasts.js";
import { PLACES, GROUPS } from "./places.js";
import { place, byHeat } from "./records.js";
import { WHERE } from "./where.js";

// Everywhere you can go: ten coasts with a full record first, then the waters to visit. Their position in ALL is their number on the globe.
const CORAL = ["elkhorn", "staghorn", "brain", "needle", "hood", "galaxy", "table", "honeycomb", "mushroom", "cauliflower", "suncoral"], STILL = ["clamshell", "starfish", "roots", "roots2", "root"];
for (const c of COASTS) c.sea ??= WHERE[c.id][2];
for (const p of PLACES) {
  p.visit = true; p.plants ??= []; p.fans ??= []; Object.assign(p, place(p.id)); p.reefless = !p.plants.some(([k]) => CORAL.includes(k));
  p.look = (year, heat, kind) => ({ bleach: STILL.includes(kind) ? 0 : byHeat(heat), dead: 0 });
}
for (const c of COASTS) c.look ??= () => ({ bleach: 0, dead: 0 });
export const ALL = [...COASTS, ...PLACES];
export const MAIN = COASTS.length;
export { GROUPS };
