import { CARDS } from "./reports.js";

// Why the sea needs looking after, and what helps. Every claim has its source.
const link = ([name, url]) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
const CLEANUP = ["Resource Recycling", "https://resource-recycling.com/plastics/2026/08/26/bottles-most-recovered-waste-in-coastal-cleanup/"], RULES = ["European Commission", "https://commission.europa.eu/news/less-plastic-waste-means-cleaner-beaches-2024-08-14_en"];
const BAGS = ["University of Delaware", "https://www.udel.edu/udaily/2025/june/plastic-bag-bans-fees-shoreline-pollution-cleanup-beach-lake-river-policy/"], DEPOSIT = ["NSW EPA", "https://www.epa.nsw.gov.au/Your-environment/Litter/Data-and-targets/2022-23-litter-data-for-NSW/Container-deposit-scheme-beverage-container-litter"];
const REFILL = ["Plastic Free July", "https://www.plasticfreejuly.org/what-others-do/philippines-reducing-plastic-waste/"], OCEAN = ["Our World in Data", "https://ourworldindata.org/ocean-plastics"];

// What you learn when you pick a piece up: [name, what it does, what helps, sources]
const PIECES = {
  bottle: ["A plastic bottle", "Volunteers picked up 1.34 million of these in one worldwide cleanup in 2025. It was the thing they found most.", "Paying a little back for each one. In New South Wales, litter from bottles and cans with a deposit has dropped by 73%.", [CLEANUP, DEPOSIT]],
  bag: ["A plastic bag", "Sea turtles prefer soft, see-through plastic. It looks like jellyfish, which they eat.", "Banning bags, or charging for them. On US shores with rules like that, bags make up a 25% to 47% smaller share of the litter.", [["BMC Ecology", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4032385"], BAGS]],
  cap: ["A bottle cap", "Volunteers picked up 885,854 of these in one worldwide cleanup in 2025.", "Keeping it on the bottle. Since July 2024, bottles sold in the EU must have caps that stay attached.", [CLEANUP, RULES]],
  sachet: ["A single-use sachet", "It’s used once, then thrown away. People in the Philippines use about 163 million a day, by a 2019 count.", "Refills. A project in Metro Manila lets people refill their own containers at corner shops. It says it has saved 3.9 million sachets.", [["GAIA", "https://www.no-burn.org/?p=94006"], REFILL]],
  cup: ["A plastic cup", "Plastic only reaches the sea when waste isn’t collected, or isn’t kept in properly.", "Better waste collection. Researchers call it essential to fixing this.", [OCEAN]],
  straw: ["A plastic straw", "When plastic touches a coral, its chance of disease goes from 4% to 89%. That’s from a study of 124,000 corals.", "Not making it at all. The EU stopped plastic straws, plates and cutlery being sold in 2021.", [["Science, via NOAA", "https://repository.library.noaa.gov/view/noaa/59997"], ["European Commission", "https://environment.ec.europa.eu/topics/plastics/single-use-plastics_en"]]],
};
export const piece = (what) => { const [name, harm, help, sources] = PIECES[what]; return { name, harm, help, sources: sources.map(link).join(", ") }; };

const WHY = [
  ["500 million", "people and more depend on reefs for food, income and protection.", ["NOAA", "https://www.noaa.gov/education/resource-collections/marine-life/coral-reef-ecosystems"]],
  ["1 in 4", "living things in the sea need a reef at some point, by one estimate.", ["US EPA", "https://www.epa.gov/coral-reefs/basic-information-about-coral-reefs"]],
  ["Half a degree", "could decide it. At 1.5°C of warming, reefs are expected to shrink by 70% to 90%. At 2°C, by more than 99%.", ["IPCC report, via Wikipedia", "https://en.wikipedia.org/wiki/Special_Report_on_Global_Warming_of_1.5_%C2%B0C"]],
];
// The last item is a place on the globe to go and see it.
const WORKED = [
  ["Leaving the fish alone", "At Cabo Pulmo in Mexico, local people stopped the fishing and kept watch. In ten years the weight of fish grew by 463%.", ["PLOS ONE", "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0023601"]],
  ["Cleaning a beach", "Volunteers cleared Versova beach in Mumbai. In 2018, turtles hatched there for the first time in 20 years.", ["Culture Trip", "https://theculturetrip.com/asia/india/articles/endangered-sea-turtles-return-to-mumbai-after-two-decades"], "mumbai"],
  ["A court order", "Judges told the government to clean up Manila Bay. Sewage bacteria fell by more than half between 2019 and 2022, though it’s still far from clean.", ["Inquirer", "https://newsinfo.inquirer.net/1714543/denr-water-quality-in-manila-bay-has-improved"], "manila"],
  ["Charging for bags", "On US shores with bag bans or fees, bags make up a 25% to 47% smaller share of the litter.", BAGS],
];
const DO = [
  ["Cut the heat first", "It’s what turns corals white. Two big ones are what you eat and how you travel: changing what we eat is the best way to cut the emissions from food, and roads make three quarters of the emissions from transport.", [["Food", "https://ourworldindata.org/environmental-impacts-of-food"], ["Transport", "https://ourworldindata.org/co2-emissions-from-transport"]]],
  ["Ask for the rules that work", "Bag charges and bottle deposits cut litter for everyone at once. Tell your council, your shop or your school you want them.", [["Bags", BAGS[1]], ["Deposits", DEPOSIT[1]]]],
  ["Use less throwaway plastic", "Refill a bottle, carry a bag, and buy the big pack instead of sachets.", [OCEAN]],
  ["Join a cleanup", "More than 630,000 people did in September 2025. They took about 3,600 tonnes of rubbish off shores and out of waterways.", [["Find one", "https://oceanconservancy.org/trash-free-seas/international-coastal-cleanup/"], CLEANUP]],
  ["Be gentle in the water", "Don’t touch or stand on coral, choose reef-friendly sun protection, and go easy on garden fertiliser. It washes out to sea.", [["US EPA", "https://www.epa.gov/coral-reefs/what-you-can-do-help-protect-coral-reefs"]]],
];

export function care(el, coast, coasts, go) {
  const here = coast && CARDS[coast.id]?.help, item = ([h, t, src, id]) => `<li><b>${h}</b> ${t} ${link(src)}${id && id !== coast?.id ? ` <button type="button" data-id="${id}">Go there</button>` : ""}</li>`;
  el.innerHTML = `<h2 id="care-h">What helps</h2>
  <p class="lead">The sea is in trouble, but it can heal when people let it. Here’s why that matters, what has worked, and what you can do.</p>
  <ul class="why">${WHY.map(([n, t, src]) => `<li><b>${n}</b> ${t} ${link(src)}</li>`).join("")}</ul>
  <h3>What you can do</h3><ol class="do">${DO.map(([h, t, src]) => `<li><b>${h}</b> ${t} ${src.map(link).join(", ")}</li>`).join("")}</ol>
  ${here ? `<h3>What’s being done at ${coast.name}</h3><ul class="worked">${here.map(([h, t, who, url]) => item([h, t, [who, url]])).join("")}</ul>` : ""}
  <h3>What has worked${here ? " elsewhere" : ""}</h3><ul class="worked">${WORKED.filter((w) => w[3] !== coast?.id).map(item).join("")}</ul>
  <form method="dialog"><button>${coast ? "Back to the water" : "Back to the globe"}</button></form>`;
  el.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => { el.close(); go(coasts.findIndex((c) => c.id === b.dataset.id)); }));
  el.showModal(); el.scrollTop = 0;
}
