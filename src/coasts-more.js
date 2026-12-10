import { place, byHeat } from "./records.js";

// Three more coasts with a full record: a city that is emptying, a country that is barely above the sea, and a city that grew out into it.
export const MORE = [
  {
    id: "venice", name: "Venice", sand: "Venice", ...place("venice"), reefless: true,
    lead: "Fewer and fewer people live here, and the water keeps coming in.",
    intro: ["Venice, built on 126 islands.", "The sea gets in more often, and the people are moving out. Drag through the years to watch the city empty."],
    plants: [], fans: [], creatures: [["jellyfish", { n: 9 }], "gull"],
    fish: { count: 22, back: [0.16, 0.22, 0.2], side: [0.66, 0.72, 0.62], stripe: [0.5, 0.54, 0.36] },
    water: { absorb: [0.19, 0.05, 0.095], deep: [0.03, 0.3, 0.25], cloud: 0.16 }, sandTone: [[0.42, 0.37, 0.29], [0.56, 0.5, 0.4]],
    scenery: [["posts", {}], ["rocks", { skin: "limestone", n: 6, size: 0.75, seed: 91 }], ["seagrass", { n: 1500, length: 0.55, patch: 0.58, seed: 53, colors: ["#2d4a1c", "#7c8a35"] }]],
    own: {
      name: "Residents", unit: "people", label: "people living in the old city of Venice", before: [1981, 95222], at: { 1991: 78165, 2001: 66386, 2011: 58991, 2018: 52996, 2021: 50434 },
      source: ["City of Venice counts, via We Are Here Venice", "https://www.weareherevenice.org//wp-content/uploads/2017/08/Report-Popolazione-di-Venezia-Ottobre-2019.pdf"],
      say: {
        1991: ["78,165 people lived in the old city.", "Ten years before, it was 95,222."], 2001: ["66,386 people lived in the old city.", "About 12,000 fewer than ten years before."],
        2011: ["58,991 people lived in the old city.", "Tourists now come in the tens of millions each year."], 2018: ["52,996 people lived in the old city.", "Homes near San Marco had become holiday lets, and families kept leaving."],
        2021: ["50,434 people lived in the old city.", "Almost half as many as in 1981."],
      },
    },
  },
  {
    id: "maldives", name: "Maldives", sand: "Maldives", ...place("maldives"),
    lead: "The lowest country on Earth. Its corals have bleached badly three times since 1998, and its sea is rising.",
    intro: ["The Maldives, the lowest country on Earth.", "Most of it is about 1.5 metres above the sea. Drag to 1998, then try Sea level. The biggest fish in the world may swim past."],
    plants: [
      ["table", 4.0, 0.2, 3.3, 0.2, true], ["table", 7.0, -2.2, 3.2, 5.9, false], ["table", -5.4, -2.7, 3.2, 5.8, false], ["table", 1.8, -4.6, 3.0, 0.7, false], ["table", -8.0, 0.4, 2.8, 2.0, false],
      ["hood", 0.6, -1.5, 1.8, 0.4, true], ["hood", 8.2, 1.0, 1.8, 1.2, false], ["hood", -3.6, -5.2, 2.0, 2.2, false], ["needle", -3.0, -3.4, 2.3, 4.0, true], ["needle", 5.2, -5.4, 2.4, 2.2, false],
      ["galaxy", 4.6, -2.6, 1.7, 0.5, true], ["galaxy", -6.4, -0.6, 1.7, 2.6, false], ["clamshell", -4.3, 0.8, 1.5, 0.5, true],
    ],
    fans: [], creatures: ["whaleshark", "manta", "turtle"],
    fish: { count: 40, back: [0.03, 0.2, 0.62], side: [0.2, 0.6, 0.95], stripe: [0.95, 0.85, 0.2] },
    water: { absorb: [0.235, 0.022, 0.006], deep: [0, 0.54, 0.76], cloud: 0.075 }, sandTone: [[0.95, 0.86, 0.74], [1, 0.97, 0.91]],
    // White corals follow the heat. After 1998, coral cover in surveys fell from about 40% to under 2%, so 11 of the 12 corals here die, then come back evenly by 2014. We found no yearly count for that.
    look: (year, heat, kind, i) => (kind === "clamshell" ? { bleach: 0, dead: 0 } : { bleach: byHeat(heat), dead: year >= 1999 && [3, 8, 0, 10, 5, 2, 11, 7, 1, 9, 4].indexOf(i) >= Math.round((11 * Math.max(0, year - 2000)) / 14) ? 1 : 0 }),
    tell(y, d) {
      if (y.year === 1998) return [`Heat stress reached ${d}.`, "Surveyed reefs went from about 40% live coral to under 2%. Next year, look how few are left."];
      if (y.year === 1999) return ["Almost all of the coral had died.", "It grew back over the years that followed. We found no yearly count, so the steady pace here is our guess."];
      if (y.year === 2016) return [`Heat stress reached ${d}.`, "About 73% of the corals bleached. It was the worst since 1998."];
      if (y.year === 2024) return [`Heat stress reached ${d}.`, "The third big bleaching here since 1998."];
      if (y.year === 2026) return ["No heat map for 2026 yet.", "NOAA makes this one when the year ends."];
    },
    own: {
      name: "People", unit: "people", label: "people living in the Maldives", before: [1977, 142832], at: { 2006: 298968, 2022: 515132 }, source: ["Maldives census, via Wikipedia", "https://en.wikipedia.org/wiki/Demographics_of_the_Maldives"],
      say: { 2006: ["298,968 people lived in the Maldives.", "Twice as many as in 1977."], 2022: ["515,132 people lived in the Maldives.", "211,908 of them are in the capital, Malé, on 1.9 km² of land."] },
    },
  },
  {
    id: "mumbai", name: "Mumbai", sand: "Mumbai", ...place("mumbai"), reefless: true, mangrove: true, litter: true,
    more: "The Ocean Cleanup estimates that about 5 million kilos of plastic reach the sea through this city’s drains every year.",
    lead: "Seven islands joined into one city, with millions more people and fewer mangroves to protect them.",
    intro: ["Mumbai, where the sea was filled in.", "The city was built by joining seven islands. Pick up some litter, and look up for flamingos."],
    plants: [["roots", 5.6, -2.0, 5.2, 0.4, true], ["roots2", -6.4, -3.0, 5.2, 3.6, false], ["roots", 1.4, -5.2, 4.8, 5.2, false], ["root", 0.4, -1.4, 1.6, 0.5, true], ["root", 7.2, 1.2, 1.5, 2.6, false]],
    fans: [], creatures: ["flamingo", ["dolphin", { n: 2, as: "humpbackdolphin" }]],
    fish: { count: 18, back: [0.28, 0.3, 0.24], side: [0.7, 0.7, 0.6], stripe: [0.6, 0.56, 0.4] },
    water: { absorb: [0.15, 0.085, 0.15], deep: [0.15, 0.26, 0.21], cloud: 0.2 }, sandTone: [[0.36, 0.31, 0.25], [0.49, 0.43, 0.35]],
    look: () => ({ bleach: 0, dead: 0 }),
    own: {
      name: "People", unit: "people", label: "people living in Mumbai city", before: [1981, 8243405], at: { 1991: 9925891, 2001: 11978450, 2011: 12442373 }, source: ["Census of India, via City Population", "https://www.citypopulation.de/en/india/maharashtra/_/2742201000__greater_mumbai/"],
      say: { 1991: ["9.9 million people in the city.", "It had grown by more than 1.6 million in ten years."], 2001: ["12 million people in the city.", "Two million more than ten years before."], 2011: ["12.4 million people in the city.", "This was India’s last census. The next one was put off, so there’s no newer count."] },
    },
  },
];
