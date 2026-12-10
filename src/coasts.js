import florida from "./data/florida_keys.json";
import aqaba from "./data/gulf_of_aqaba.json";
import luzon from "./data/northern_philippines.json";
import reef from "./data/gbr_northern.json";
import galapagos from "./data/galapagos.json";
import louisiana from "./data/louisiana.json";
import sundarbans from "./data/sundarbans.json";
import plastic from "./data/plastic.json";
import { MathUtils } from "three";
import { byHeat } from "./records.js";
import { MORE } from "./coasts-more.js";

// Worldwide estimate of floating plastic, in trillions of pieces. It ends in 2019, so later years hold that value.
export const plasticIn = (year) => plastic.years.find((y) => y.year === year) ?? plastic.years.at(-1);
export const PLASTIC_END = plastic.years.at(-1).year;

// Coasts without reefs still use the coral scale, so the words say so.
const coralScale = (y, d) => (y.dhw >= 4 ? [`Heat stress reached ${d}.`, `The scale is made for corals. At ${y.dhw >= 8 ? "8, many would die" : "4, they would start to turn white"}.`] : [d === "0.0" ? "A calm year." : `Heat stress reached ${d}.`, "The sea stayed close to its usual summer heat."]);

// Oysters on Louisiana's public beds, in millions of barrels, from the state's yearly stock reports. Up to 2005 it was 3 million or more. Years between these are
// filled in evenly, and the way of counting may have changed along the way.
const STOCK = [[2005, 3], [2008, 2.178], [2010, 1.224], [2013, 1.707], [2014, 1.881], [2016, 0.9], [2019, 0.25], [2020, 0.363], [2022, 0.472], [2024, 1.231], [2025, 1.036]];
const stock = (year) => { const j = STOCK.findIndex(([y]) => y >= year); if (j === 0) return 3; if (j < 0) return STOCK.at(-1)[1]; const [a, s] = STOCK[j - 1], [b, t] = STOCK[j]; return s + ((t - s) * (year - a)) / (b - a); };

// plants: [kind, x, z, size, spin, detailed, lift off the sand]
export const COASTS = [
  {
    id: "florida", creatures: ["loggerhead", "nurseshark"], name: "Florida Keys", sand: "Low Tide", lat: 24.75, lon: -81.6, data: florida,
    line: "Too hot, too often. Two corals are nearly gone.",
    intro: ["A Florida reef, and 42 years of heat.", "Touch the water. Lift a coral. Then drag through the years."],
    plants: [
      ["elkhorn", 3.7, 0.5, 3.0, 0.5, true], ["elkhorn", 5.6, -1.9, 2.7, 2.5, false], ["elkhorn", 1.7, -3.0, 2.5, 4.2, false], ["elkhorn", 7.9, 0.2, 2.6, 5.4, false], ["elkhorn", 4.4, -5.0, 2.9, 1.2, false],
      ["staghorn", -4.5, -2.2, 2.7, 0.3, true], ["staghorn", -6.1, -3.1, 2.8, 2.1, false], ["staghorn", -3.3, -4.2, 2.5, 4.0, false], ["staghorn", -5.2, -5.0, 2.9, 5.2, false], ["staghorn", -7.6, -1.4, 2.4, 3.2, false], ["staghorn", 7.6, 2.0, 1.9, 1.0, false],
      ["brain", 0.0, -1.1, 1.75, 0.6, true], ["brain", -6.9, 1.9, 1.5, 2.4, false], ["brain", -0.7, -5.6, 2.2, 4.4, false], ["brain", 7.5, -3.4, 1.8, 1.5, false], ["brain", 1.4, -1.9, 0.95, 3.5, false],
    ],
    fans: [[-2.5, -3.0, 2.1, 0.5, -0.34, "#a868d0", 0], [2.9, -1.7, 1.7, -0.55, -0.4, "#c47fdc", 1], [-8.3, 0.5, 2.2, 0.9, -0.3, "#9a63cc", 1], [5.9, 1.5, 1.5, 0.35, -0.42, "#b673d8", 0], [2.6, -6.2, 2.4, 0.2, -0.3, "#a868d0", 0], [-5.0, 0.3, 1.25, -0.3, -0.45, "#d08ae0", 1], [8.6, -2.0, 2.0, -0.7, -0.3, "#a062cc", 0]],
    fish: { count: 34, back: [0.1, 0.22, 0.28], side: [0.8, 0.9, 0.92], stripe: [0.95, 0.78, 0.25] },
    water: { absorb: [0.235, 0.026, 0.012], deep: [0, 0.5, 0.66], cloud: 0.085 }, sandTone: [[0.93, 0.77, 0.62], [1, 0.91, 0.81]],
    look: (year, heat, kind) => ({ bleach: byHeat(heat), dead: year >= 2024 && kind !== "brain" ? 1 : 0 }),
    tell(y, d) {
      if (y.year === 2023) return [`Heat stress reached ${d}.`, "That is more than double any year before it."];
      if (y.year === 2024) return ["Elkhorn and staghorn did not recover.", `Too few survived 2023 to build reefs here. Heat stress reached ${d} this year.`];
      if (y.year === 2026) return [`This year reached ${d}.`, "The second highest heat stress since 1985, and the year isn’t over."];
      if (y.year === 2014) return [`Heat stress reached ${d}.`, "It has passed the bleaching line every year since."];
    },
  },
  {
    id: "aqaba", creatures: ["turtle", ["dolphin", { n: 2 }]], name: "Gulf of Aqaba", sand: "Aqaba", lat: 28.9, lon: 34.75, data: aqaba,
    line: "Extreme heat, and most corals held on.",
    intro: ["Extreme heat, and a reef that held on.", "Drag to 2024, then count the white corals."],
    plants: [
      ["hood", 3.5, 0.5, 2.5, 0.4, true], ["hood", 5.7, -1.2, 2.6, 2.2, false], ["hood", 1.9, -2.9, 2.3, 4.1, false], ["hood", 7.8, 0.7, 2.3, 5.2, false], ["hood", 4.2, -4.3, 2.7, 1.1, false], ["hood", -6.7, 1.6, 1.9, 3.1, false],
      ["needle", -4.7, -2.2, 2.5, 0.3, true], ["needle", -6.6, -3.2, 2.6, 2.2, false], ["needle", -3.1, -4.1, 2.3, 4.0, false], ["needle", -8.0, -0.9, 2.2, 5.0, false], ["needle", 7.1, -3.4, 2.4, 1.3, false], ["needle", 6.0, 2.4, 1.7, 0.6, false], ["needle", 0.4, -6.2, 2.6, 2.7, false],
      ["galaxy", 0.1, -1.2, 2.1, 0.5, true], ["galaxy", -5.3, -5.4, 2.5, 2.6, false], ["galaxy", 2.4, -5.9, 2.4, 4.4, false], ["galaxy", -5.0, 0.2, 1.5, 1.7, false], ["galaxy", 3.6, -1.9, 1.7, 3.6, false], ["galaxy", 9.0, -1.7, 2.2, 0.9, false],
    ],
    fans: [],
    fish: { count: 34, back: [0.85, 0.25, 0.1], side: [1, 0.46, 0.12], stripe: [0.95, 0.5, 0.75] },
    water: { absorb: [0.235, 0.026, 0.002], deep: [0, 0.42, 0.86], cloud: 0.088 }, sandTone: [[0.9, 0.7, 0.52], [1, 0.87, 0.72]],
    // Follows surveys, not heat alone: in 2024, 1 coral of the 19 here (about 5%) turns white, then recovers.
    look: (year, heat, kind, i) => ({ bleach: year === 2024 && i === 13 ? 1 : 0, dead: 0 }),
    tell(y, d) {
      if (y.year === 2024) return [`Heat stress reached ${d}.`, "The highest on Earth that year. Yet one lead scientist estimates only about 5% of corals off Eilat bleached."];
      if (y.year === 2025) return ["Most of the bleached corals recovered.", `And heat stress still reached ${d}, far past the point where many reefs lose corals.`];
      if (y.year === 2026) return [`This year reached ${d}.`, "Scientists warn that even this refuge may be nearing its limit."];
      if (y.year === 1988) return [`Heat stress reached ${d}.`, "That’s where bleaching usually starts. Here, the corals kept their colour."];
      if (y.dhw >= 8) return [`Heat stress reached ${d}.`, "Past 8, many reefs bleach widely. Scientists didn’t record that here."];
      if (y.dhw >= 4) return [`Heat stress reached ${d}.`, "Past 4, many corals turn white. These are unusually tough."];
    },
  },
  {
    id: "manila", creatures: [["jellyfish", { n: 8 }], "gull"], more: "By that estimate, the river brought about 6 more kilos while the pool was clear.", name: "Manila Bay", sand: "Manila", lat: 14.5, lon: 120.75, data: luzon, region: "the northern Philippines, not the bay alone",
    line: "Fed by the river that carries the most plastic.",
    intro: ["About 2 kilos of plastic, every second.", "One study’s estimate for the Pasig River, which flows into this bay. Click the litter to pick it up."],
    plants: [
      ["mushroom", 0.2, -1.3, 1.5, 0.5, true], ["mushroom", 3.1, 0.6, 1.35, 2.0, false], ["mushroom", 4.6, -0.7, 1.15, 3.7, false], ["mushroom", -6.3, 1.2, 1.3, 1.2, false], ["mushroom", 1.7, -4.4, 1.4, 5.1, false], ["mushroom", 7.4, 1.4, 1.2, 0.2, false],
      ["galaxy", 5.9, -2.9, 2.2, 0.8, true], ["galaxy", -3.6, -5.0, 2.2, 3.0, false], ["galaxy", 8.5, -1.0, 1.7, 2.0, false],
      ["needle", -5.2, -2.4, 2.4, 0.4, true], ["needle", -7.4, -3.4, 2.3, 2.6, false], ["needle", 4.2, -6.0, 2.4, 1.0, false],
    ],
    fans: [], litter: true,
    fish: { count: 14, back: [0.14, 0.2, 0.2], side: [0.72, 0.78, 0.74], stripe: [0.6, 0.62, 0.4] },
    water: { absorb: [0.24, 0.07, 0.15], deep: [0.13, 0.4, 0.31], cloud: 0.145 }, sandTone: [[0.6, 0.52, 0.43], [0.76, 0.68, 0.57]],
    look: (year, heat) => ({ bleach: byHeat(heat), dead: 0 }),
    tell(y, d) {
      if (y.year === 1998) return [`Heat stress reached ${d}.`, "This was the year of the first global bleaching event."];
      if (y.year === 2024) return [`Heat stress reached ${d}.`, "The highest in this record. Living corals were still growing near the mouth of the bay in 2019."];
      if (y.year === 2026) return [`This year reached ${d}.`, "Heat and plastic at once. A reef has to survive both."];
    },
  },
  {
    id: "cairns", creatures: ["turtle", "manta", ["reefshark", { as: "greyreef" }]], name: "Great Barrier Reef", sand: "Cairns", lat: -16.75, lon: 145.97, data: reef, region: "the northern part of the reef, not Cairns alone",
    line: "Six mass bleachings in ten years, and still growing back.",
    intro: ["The Great Barrier Reef, off Cairns.", "It has bleached six times since 2016. Drag through the years, or lift a coral, the clam or a blue star."],
    plants: [
      ["table", 3.9, 0.1, 3.5, 0.2, true], ["table", 6.9, -1.7, 3.3, 5.9, false], ["table", 2.0, -3.3, 3.1, 0.7, false], ["table", -5.1, -2.5, 3.3, 5.8, false], ["table", -7.9, -3.4, 3.0, 0.5, false], ["table", 5.0, -4.7, 3.1, 0.1, false], ["table", -2.5, -5.1, 3.0, 6.1, false],
      ["honeycomb", 0.2, -1.4, 1.8, 0.6, true], ["honeycomb", -6.9, 1.1, 1.7, 2.1, false], ["honeycomb", 8.1, 1.0, 1.7, 4.0, false], ["honeycomb", 0.1, -6.0, 2.1, 1.0, false], ["honeycomb", 8.9, -3.9, 2.0, 3.0, false],
      ["hood", -3.5, -3.5, 1.8, 0.4, false], ["hood", 6.8, 2.3, 1.6, 2.2, false], ["hood", 1.7, -1.9, 1.2, 4.1, false], ["hood", -5.9, -0.5, 1.6, 1.3, false],
      ["galaxy", -8.2, -0.7, 1.8, 0.5, false], ["galaxy", 4.5, -2.5, 1.5, 2.6, false], ["galaxy", 7.3, -5.4, 2.2, 4.4, false],
      ["needle", 1.5, 0.3, 1.3, 0.3, false], ["needle", -5.6, -5.2, 2.2, 2.2, false], ["needle", 3.0, -5.9, 2.1, 4.0, false],
      ["starfish", 5.2, 1.5, 1.25, 0.4, true, 0.03], ["starfish", -3.6, -0.9, 1.25, 2.2, false, 0.15], ["starfish", 2.5, 1.3, 1.05, 4.0, false, 0],
      ["clamshell", -4.4, 0.7, 1.5, 0.5, true],
    ],
    fans: [[-1.3, -3.4, 1.8, 0.4, -0.34, "#e2683c", 0], [7.9, -0.5, 1.6, -0.5, -0.4, "#d9552f", 1], [-7.0, -1.7, 1.7, 0.7, -0.3, "#ea8046", 1]],
    fish: { count: 36, back: [0.03, 0.42, 0.62], side: [0.35, 0.95, 0.92], stripe: [0.55, 1, 0.8] },
    water: { absorb: [0.235, 0.024, 0.008], deep: [0, 0.48, 0.78], cloud: 0.08 }, sandTone: [[0.93, 0.83, 0.7], [1, 0.95, 0.87]],
    // Bleaching follows the heat. Deaths follow the surveys between Cooktown and Proserpine, which include Cairns: coral cover fell from 33.2% to 28.6%
    // after 2024 (3 of the 22 corals here), then 31.6% in 2026 (1 of them). The starfish and the empty clam shell never change.
    look: (year, heat, kind, i) => (kind === "starfish" || kind === "clamshell" ? { bleach: 0, dead: 0 } : { bleach: byHeat(heat), dead: (year === 2025 && [4, 12].includes(i)) || (year >= 2025 && i === 1) ? 1 : 0 }),
    tell(y, d) {
      if (y.year === 1998) return [`Heat stress reached ${d}.`, "Low here, yet this was a mass bleaching year for the reef. This reading covers only its northern part."];
      if (y.year === 2016) return [`Heat stress reached ${d}.`, "More than any year before it. This was the first of six mass bleachings in ten years."];
      if (y.year === 2017) return [`Heat stress reached ${d}.`, "The highest in this record, and a second mass bleaching just a year after the last."];
      if (y.year === 2020) return [`Heat stress reached ${d}.`, "The third mass bleaching in five years."];
      if (y.year === 2022) return [`Heat stress reached ${d}.`, "The fourth mass bleaching since 2016."];
      if (y.year === 2024) return [`Heat stress reached ${d}.`, "The fifth mass bleaching since 2016. Cyclones and coral-eating starfish hit the reef too."];
      if (y.year === 2025) return ["Coral cover fell from 33.2% to 28.6%.", `That’s the stretch of reef around Cairns, so 3 of the 22 corals here have died. Heat stress reached ${d}, and the reef bleached again.`];
      if (y.year === 2026) return ["Coral cover is back to 31.6%.", `That’s the stretch around Cairns, though the rise is within the margin of error. Heat stress reached ${d} this year.`];
    },
  },
  {
    id: "galapagos", then: "just after an El Niño killed over 90% of the coral", creatures: ["hammerhead", ["sealion", { as: "galapagoslion" }]], name: "Galápagos", sand: "Galápagos", lat: -0.6, lon: -90.4, data: galapagos, region: "the whole island group",
    line: "The highest heat stress of any coast here.",
    intro: ["The Galápagos, in the open Pacific.", "El Niño years turn this cool sea hot. Drag to 1998, or lift a coral or the lobster."],
    plants: [
      ["cauliflower", 3.8, 0.2, 2.5, 0.4, true], ["cauliflower", 6.4, -1.8, 2.5, 2.1, false], ["cauliflower", 1.9, -3.2, 2.4, 3.6, false], ["cauliflower", -4.9, -2.4, 2.6, 5.0, false], ["cauliflower", -7.6, -3.4, 2.5, 1.2, false], ["cauliflower", 4.9, -5.0, 2.7, 0.2, false], ["cauliflower", -2.6, -5.2, 2.6, 4.3, false], ["cauliflower", 8.2, 1.0, 1.9, 5.4, false], ["cauliflower", -6.7, 1.1, 1.8, 2.8, false],
      ["suncoral", 0.1, -1.4, 1.7, 0.6, true], ["suncoral", 5.2, -2.9, 1.5, 2.0, false], ["suncoral", -3.3, -3.4, 1.6, 4.2, false], ["suncoral", -6.2, -0.8, 1.5, 1.1, false], ["suncoral", 8.6, -3.6, 1.8, 3.0, false], ["suncoral", 1.4, -1.9, 1.0, 5.1, false], ["suncoral", 0.2, -6.0, 1.9, 2.5, false],
      ["lobster", 5.9, 1.6, 2.1, 0.7, true], ["lobster", -3.9, 0.4, 1.8, 3.9, false],
    ],
    fans: [],
    fish: { count: 38, back: [0.2, 0.24, 0.28], side: [0.5, 0.56, 0.58], stripe: [1, 0.82, 0.1] },
    water: { absorb: [0.25, 0.03, 0.014], deep: [0, 0.36, 0.55], cloud: 0.1 }, sandTone: [[0.42, 0.37, 0.34], [0.6, 0.55, 0.5]],
    // The 1982-83 El Niño killed over 90% of the shallow coral, so 8 of the 9 cauliflower corals start dead. A review says coral at Darwin was
    // visibly rising again by 2000 to 2002, and a survey found thriving reefs there and at Wolf in 2017. So they come back evenly between those years. Sun coral has no algae to lose, so it never bleaches.
    look: (year, heat, kind, i) => (kind === "cauliflower" ? { bleach: byHeat(heat), dead: [5, 1, 8, 0, 3, 6, 2, 7, 4].indexOf(i) > Math.round((8 * MathUtils.clamp(year - 2000, 0, 17)) / 17) ? 1 : 0 } : { bleach: 0, dead: 0 }),
    tell(y, d) {
      if (y.year === 1985) return ["Most of the coral here is already dead.", "The El Niño of 1982–83 killed over 90% of the shallow coral in the islands, just before these years begin."];
      if (y.year === 1998) return [`Heat stress reached ${d}.`, "That’s five times the level where coral deaths are likely. El Niño is when warm water spreads across the Pacific."];
      if (y.year === 2017) return ["The reefs came back, in places.", `At Darwin and Wolf islands, some spots were over 80% live coral. Further east it was only 1 to 3%. Heat stress reached ${d}.`];
      if (y.year === 2026) return [`This year reached ${d}.`, "El Niño is back, and this is the most heat since 1998. Scientists expect corals to be among the biggest losers."];
    },
  },
  {
    id: "louisiana", creatures: ["pelican", ["dolphin", { n: 2 }]], name: "Louisiana", sand: "Louisiana", lat: 29.2, lon: -90.1, data: louisiana, reefless: true, marsh: true,
    heatNote: "NOAA has no reef station here, so the heat is our own sum from its yearly maps of the sea within 100 km. They cover 1986 to 2025.",
    lead: "This coast lost more than twice as much land as it gained.",
    shoreNote: "Levees stop the river’s mud from rebuilding the marsh, and canals help break it up.",
    intro: ["Louisiana, where the land is vanishing.", "Choose Shoreline to watch it go, or drag to 2010. Then lift an oyster: one grew on a set of false teeth."],
    plants: [
      ["oyster", 3.4, 0.2, 1.5, 0.4, true], ["oyster", 4.3, -0.3, 1.4, 2.3, false], ["oyster", 3.9, 0.9, 1.25, 4.1, false], ["oyster", 4.9, 0.5, 1.2, 5.5, false],
      ["oyster", -5.4, -2.4, 1.5, 1.1, false], ["oyster", -4.5, -2.8, 1.4, 3.0, false], ["oyster", -5.0, -1.6, 1.3, 5.0, false], ["oyster", -6.2, -1.9, 1.3, 0.2, false],
      ["oyster", 1.6, -3.4, 1.5, 2.0, false], ["oyster", 2.5, -3.7, 1.4, 4.4, false], ["oyster", 2.1, -2.7, 1.25, 0.9, false],
      ["oyster", 7.5, -2.6, 1.6, 3.4, false], ["oyster", 8.3, -2.0, 1.4, 1.5, false], ["oyster", 7.1, -1.8, 1.3, 5.8, false],
      ["oyster", -7.5, 1.2, 1.4, 2.7, false], ["oyster", -6.8, 0.6, 1.2, 0.6, false], ["oyster", -2.4, -5.2, 1.6, 1.8, false], ["oyster", -1.5, -4.9, 1.4, 4.8, false],
      ["oysterteeth", 0.5, -1.1, 1.8, 0.35, true], ["oysterpipe2", 6.2, 1.5, 1.9, 5.6, true], ["oysterpipe", -7.6, -0.6, 2.0, 0.3, true],
      ["bluecrab", -4.0, 0.5, 1.9, 0.6, true], ["bluecrab", 5.6, -1.9, 1.6, 5.2, false], ["bluecrab", -0.2, -3.2, 1.5, 2.6, false],
    ],
    fans: [],
    fish: { count: 44, back: [0.2, 0.32, 0.24], side: [0.78, 0.82, 0.8], stripe: [0.7, 0.72, 0.5] },
    water: { absorb: [0.17, 0.08, 0.1], deep: [0.2, 0.27, 0.2], cloud: 0.16 }, sandTone: [[0.5, 0.43, 0.36], [0.66, 0.58, 0.5]],
    own: {
      name: "Oysters", unit: "million barrels", label: "oysters on Louisiana’s public beds, in millions of barrels", at: Object.fromEntries(STOCK), events: [1985, 2010, 2019, 2024], source: ["State stock reports", "https://www.wlf.louisiana.gov/page/commercial-oyster"],
      say: { 2005: ["3 million barrels of oysters, or more.", "That’s what the state counted on its public beds in the years up to 2005. Then came two hurricanes."] },
    },
    oil: (year) => (year === 2010 ? 1 : 0),
    // No corals here. White shells are empty oysters. The share that is empty follows the state's own count of its public beds (see STOCK above).
    look: (year, heat, kind, i) => {
      if (kind !== "oyster") return { bleach: 0, dead: 0 };
      const empty = Math.round(18 * (1 - stock(year) / 3));
      return { bleach: (i * 7 + 3) % 18 < empty ? 1 : 0, dead: 0 };
    },
    tell(y, d) {
      if (y.year === 1985) return ["Oysters built this coast’s reefs.", "One can filter up to 190 litres of water a day. Back then the state’s beds held 3 million barrels or more."];
      if (y.year === 2005) return [`Heat stress reached ${d}.`, "Passing 8 for the first time here. Warm water feeds hurricanes, and two huge ones came that year."];
      if (y.year === 2010) return ["Oil spread across the Gulf.", "A well called Deepwater Horizon leaked 4.9 million barrels. Between 4 and 8.3 billion oysters were lost. White shells are empty ones."];
      if (y.year === 2019) return ["Oysters hit their lowest point.", "The state counted about 250,000 barrels on its public beds, from 3 million or more up to 2005. White shells are empty ones."];
      if (y.year === 2024) return ["Oysters are coming back, a little.", "The state counted 1.23 million barrels, about five times 2019’s low."];
      if (y.year === 2023) return [`Heat stress reached ${d}.`, "More than double any year before it. The scale is made for corals, and 8 is enough to kill them."];
      if (y.year === 2026) return ["No heat map for 2026 yet.", "NOAA makes this one when the year ends. In 2025 heat stress reached 15.4."];
      return coralScale(y, d);
    },
  },
  {
    id: "sundarbans", creatures: ["crocodile"], name: "Sundarbans", sand: "Sundarbans", lat: 21.8, lon: 89.6, data: sundarbans, reefless: true, mangrove: true,
    heatNote: "NOAA has no reef station here, so the heat is our own sum from its yearly maps of the sea within 100 km. They cover 1986 to 2025.",
    lead: "This coast lost three times as much land as it gained. Its tigers are slowly coming back.",
    shoreNote: "The sea is rising here, mostly because the ground is sinking.",
    intro: ["The Sundarbans, where tigers swim.", "The largest mangrove forest on Earth, shared by India and Bangladesh. Drag to 2007, or lift a root."],
    plants: [
      ["roots", 3.9, 0.0, 5.6, 0.4, true],
      ["roots2", 7.3, -2.4, 5.4, 2.4, false],
      ["roots2", -5.4, -2.2, 5.4, 3.6, true],
      ["roots", 1.5, -3.8, 5.0, 5.2, false],
      ["roots", -8.4, 0.9, 4.6, 1.3, false],
      ["roots", -2.6, -5.6, 5.2, 0.2, false],
      ["roots2", 5.2, -5.8, 5.2, 4.4, false],
      ["roots2", 0.6, -1.9, 4.2, 1.1, false], ["roots", 8.6, 1.2, 4.4, 3.3, false],
      ["root", 0.4, -1.1, 1.7, 0.5, true], ["root", -3.1, 0.1, 1.5, 2.6, false], ["root", 6.5, 1.6, 1.6, 5.8, false], ["root", -1.2, -2.9, 1.5, 4.0, false],
    ],
    fans: [],
    fish: { count: 30, back: [0.3, 0.33, 0.26], side: [0.74, 0.74, 0.64], stripe: [0.6, 0.58, 0.4] },
    water: { absorb: [0.13, 0.1, 0.19], deep: [0.15, 0.215, 0.22], cloud: 0.25 }, sandTone: [[0.31, 0.28, 0.24], [0.43, 0.39, 0.34]],
    own: {
      name: "Tigers", unit: "tigers", label: "tigers on the Bangladesh side of the forest", at: { 2015: 106, 2018: 114, 2024: 125 }, events: [1985, 2007, 2014, 2018], source: ["Mongabay", "https://news.mongabay.com/2024/10/tiger-population-census-in-bangladesh-shows-a-hopeful-upward-trend-in-the-sundarbans/"],
      say: { 2015: ["106 tigers on the Bangladesh side.", "Camera traps photographed them, and each tiger’s stripes are different."], 2024: ["125 tigers on the Bangladesh side.", "Up from 106 in 2015. This count was made in 2023 and 2024."] },
    },
    oil: (year) => (year === 2014 ? 0.6 : 0),
    // Pale roots are trees hit by Cyclone Sidr. Satellites found 11% of the forest affected in 2007, so 2 of the 13 here turn pale. By mid-2018
    // about half of that had recovered, so one of them gets its colour back then. Nothing in between is measured.
    look: (year, heat, kind, i) => ({ bleach: (i === 1 && year >= 2007) || (i === 2 && year >= 2007 && year < 2018) ? 1 : 0, dead: 0 }),
    tell(y, d) {
      if (y.year === 1985) return ["The largest mangrove forest on Earth.", "It covers 10,277 km², about a third of its size 200 years ago."];
      if (y.year === 1998) return [`Heat stress reached ${d}.`, "The first time in this record that it passed 8. The scale is made for corals, and 8 is enough to kill them."];
      if (y.year === 2007) return ["Cyclone Sidr tore through the forest.", "Satellites found 11% of it affected. Pale roots are trees the storm hit. Mangroves take the force out of storms before they reach people."];
      if (y.year === 2014) return ["350,000 litres of oil spilled in the river.", "A tanker was hit on 9 December. Local people and the navy helped clean up, and about 70,000 litres were collected."];
      if (y.year === 2018) return ["About half of the damage had healed.", "Eleven years after Cyclone Sidr, satellites showed 48% of the forest it hit still hadn’t recovered. The year’s tiger count was 114."];
      if (y.year === 2024) return [`Heat stress reached ${d}.`, "The highest in this record. Yet tigers are up: 125 on the Bangladesh side, from 106 in 2015."];
      if (y.year === 2026) return ["No heat map for 2026 yet.", "NOAA makes this one when the year ends. In 2025 heat stress reached 12.4."];
      return coralScale(y, d);
    },
  },
  ...MORE,
];

export function tellHeat(coast, y) {
  const d = (y.dhw ?? 0).toFixed(1), own = coast.tell?.(y, d);
  if (own) return own;
  if (y.dhw === null) return [`No heat map for ${y.year}${y.year === 2026 ? " yet" : ""}.`, y.year === 2026 ? "NOAA makes this one when the year ends." : "NOAA’s yearly maps start in 1986."];
  const first = coast.data.years.find((o) => o.dhw >= 4);
  if (y === first) return [`Heat stress reached ${d}.`, "The first time in this record that it passed 4, where bleaching usually starts."];
  if (y.dhw >= 8) return [`Heat stress reached ${d}.`, "Past 8, widespread bleaching and deaths are likely."];
  if (y.dhw >= 4) return [`Heat stress reached ${d}.`, "Past 4, corals usually start to turn white."];
  if (y.dhw >= 1) return [`Heat stress reached ${d}.`, "Warm, but below the point where corals bleach."];
  return ["A calm year.", d === "0.0" ? "The water never got too warm for the reef." : "The water barely got too warm for the reef."];
}

const fiji = "This is a real one, from Fiji. The U.S. Exploring Expedition collected it between 1838 and 1842.";
const ROOTS = { latin: "Mangrove roots", name: "Tangled roots", fact: "Under the mud, one tree’s roots spread far and sideways. They hold the bank together and take the force out of storms.", origin: "We found no free scan of a mangrove, so we grew this shape in code. The bark on it is real, scanned from an ordinary tree." };
export const SPECIMENS = {
  elkhorn: { latin: "Acropora palmata", name: "Elkhorn coral", fact: "After the 2023 heatwave, too few are left in Florida to build reefs. Scientists now call it functionally extinct there.", origin: "This is a real one. General Totten collected it in Florida in 1862." },
  staghorn: { latin: "Acropora cervicornis", name: "Staghorn coral", fact: "It once grew in thickets that sheltered fish. Like elkhorn, it is now functionally extinct in Florida.", origin: "This is a real one, from the Dry Tortugas. Dr. Edward Palmer collected it in 1884." },
  brain: { latin: "Pseudodiploria strigosa", name: "Symmetrical brain coral", fact: "Each winding valley is lined with tiny animals living side by side. The colour is theirs. Too much heat, and only white skeleton shows.", origin: "This is a real one, from the Dry Tortugas. Dr. Waldo Schmitt collected it in the summer of 1932." },
  needle: { latin: "Seriatopora hystrix", name: "Needle coral", fact: "Its branches taper to points as fine as needles. Small crabs and fish shelter between them.", origin: fiji },
  hood: { latin: "Stylophora pistillata", name: "Hood coral", fact: "In lab tests, hood corals from the Gulf of Aqaba only began to bleach above 33°C.", origin: fiji },
  galaxy: { latin: "Galaxea fascicularis", name: "Galaxy coral", fact: "Every star is one animal in its own cup. It can reach out with long stinging tentacles to keep its neighbours away.", origin: fiji },
  table: { latin: "Acropora cytherea", name: "Table coral", fact: "It grows wide and flat, like a table, to catch more sunlight. Corals in its family are among the first to bleach.", origin: "This is a real one, from Tahiti. James Dwight Dana used it when he named the species in 1846." },
  honeycomb: { latin: "Goniastrea favulus", name: "Lesser star coral", fact: "One animal lives in each little valley. A whole colony spawns just once a year.", origin: "This is a real one, from Heron Island on the Great Barrier Reef. S. Rosso collected it in July 1955." },
  starfish: { latin: "Linckia laevigata", name: "Blue sea star", fact: "Stars of this group can regrow a lost arm. Look for the short ones on this star.", origin: "This is a real one, from Guam, collected in 1974. It faded after it was collected, so in the pool we gave the blue back." },
  clamshell: { latin: "Tridacna squamosa", name: "Fluted giant clam", fact: "A living one is lined with colourful flesh. Tiny algae inside it turn sunlight into food for the clam, as they do for coral.", origin: "This is half of a real shell. We found no record of where it was collected." },
  cauliflower: { latin: "Pocillopora inflata", name: "Cauliflower coral", fact: "It grows on rocky shores from Mexico to the Galápagos, in less than 10 metres of water. Nobody knows enough about it to say if it’s endangered.", origin: "This is a real one, from the Galápagos." },
  suncoral: { latin: "Tubastraea tagusensis", name: "Sun coral", fact: "Named for the sun, but it doesn’t need any. It has no algae inside, so it can live in caves and under boulders, and it doesn’t bleach.", origin: "This is a real one. The species was first described from the Galápagos." },
  lobster: { latin: "Scyllarides astori", name: "Slipper lobster", fact: "It has no big claws. The flat plates at the front are its antennae.", origin: "This is a real one, but we couldn’t confirm where it was collected." },
  oyster: { latin: "Crassostrea virginica", name: "Eastern oyster", fact: "One oyster can filter up to 190 litres of water a day. Oysters grow on top of each other, and the reefs they build shelter other animals.", origin: "This is a real one. We couldn’t confirm where it was collected." },
  oysterteeth: { latin: "Crassostrea virginica", name: "Oyster on false teeth", fact: "Young oysters settle on anything hard. This one chose a set of dentures that somebody lost in the water.", origin: "This is a real one, from Point Lookout in Maryland, not Louisiana. It was collected in 1898." },
  oysterpipe: { latin: "Crassostrea virginica", name: "Oyster on a pipe", fact: "Baby oysters drift for weeks, then glue themselves down for life. This one picked a smoking pipe.", origin: "This is a real one, from the Maryland area, not Louisiana." },
  oysterpipe2: { latin: "Crassostrea virginica", name: "Oyster on a pipe", fact: "To a young oyster, a lost pipe is as good as a rock. The museum has more than one of these.", origin: "This is a real one, from the Maryland area, not Louisiana." },
  bluecrab: { latin: "Callinectes sapidus", name: "Blue crab", fact: "Its Latin name means savoury beautiful swimmer. Males have blue claws with red tips. Louisiana catches more than 15,000 tonnes in a good year.", origin: "The shape is a real scan, but it came without colour. We painted this one as a male." },
  roots: ROOTS, roots2: ROOTS,
  root: { latin: "Pneumatophore", name: "Breathing roots", fact: "The mud here holds no oxygen. So mangroves push roots up out of it, like straws, to breathe air.", origin: "We found no free scan of a mangrove, so we grew this shape in code. The bark on it is real, scanned from an ordinary tree." },
  mushroom: { latin: "Lithophyllon repanda", name: "Mushroom coral", fact: "It isn’t fixed to the reef. The adult lies loose on the seabed, and the whole disc is one large animal.", origin: "This is a real one, from Zamboanga in the Philippines. J. B. Steere collected it." },
};
