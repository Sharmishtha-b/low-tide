import people from "./data/people.json";
import { topic, warmer } from "./topics.js";
import { changes, residents } from "./special.js";
import { ANIMALS } from "./animals.js";

// Years that changed things, marked on the timeline. Every line has a source in SOURCES or in the cards below.
export const MOMENTS = {
  world: {
    1998: "The first global coral bleaching event.",
    2010: "The second global coral bleaching event.",
    2014: "The third global bleaching event begins. It lasts three years.",
    2023: "The fourth global bleaching event begins.",
    2025: "The fourth event ends around the middle of the year. It put 84% of the world’s reef area under bleaching-level heat.",
  },
  florida: {
    2014: "A deadly coral disease is first reported, off Miami. It later spreads through Florida’s reefs.",
    2019: "Mission: Iconic Reefs begins, to rebuild seven reefs in the Keys.",
    2023: "A summer heatwave kills nearly all the elkhorn and staghorn in the Keys.",
  },
  aqaba: {
    2008: "Fish farms leave the gulf after more than 20 years of damage to the seabed.",
    2024: "The first mass bleaching recorded along the gulf.",
    2026: "Jordan’s Aqaba Marine Reserve becomes a World Heritage site.",
  },
  manila: {
    1988: "Toxic red tides appear in the bay, from August to October.",
    2008: "The Supreme Court orders government agencies to clean up the bay.",
    2019: "The bay is declared a no-swimming zone as a big clean-up starts.",
    2023: "The government pauses all 22 projects to build new land in the bay.",
  },
  cairns: {
    1998: "A mass bleaching, during the first global event.",
    2004: "A third of the marine park is closed to fishing.",
    2016: "A mass bleaching, with five more by 2025.",
    2026: "UNESCO decides not to list the reef as “in danger”, but asks for a progress report in 2028.",
  },
  galapagos: {
    1998: "The sea around the islands becomes a marine reserve.",
    2001: "The tanker Jessica runs aground and spills 660,000 litres of fuel.",
    2022: "A second reserve, Hermandad, protects another 60,000 km² of ocean.",
    2026: "A new El Niño is under way.",
  },
  louisiana: {
    2005: "Hurricanes Katrina and Rita strike.",
    2010: "The largest marine oil spill in history.",
    2023: "Work starts on a channel to carry the river’s mud back to the marsh.",
    2025: "The state cancels the channel for the river’s mud.",
  },
  sundarbans: {
    1997: "The Bangladesh side becomes a World Heritage Site, ten years after the Indian side.",
    2007: "A storm surge several metres high floods the delta.",
    2014: "Two otters were found dead from swallowing oil.",
    2025: "India’s tiger reserve here grows by 1,045 km².",
  },
  venice: {
    2019: "A record year: 28 tides of 110 cm or more.",
    2020: "Sea gates close off the lagoon for the first time, on 3 October.",
    2023: "Blue crabs from the Atlantic take over the lagoon.",
  },
  maldives: {
    1998: "The first global bleaching event hits these islands hard.",
    2004: "A tsunami crosses the islands on 26 December.",
    2009: "Hanifaru Bay, where mantas gather to feed, becomes a protected area.",
  },
  mumbai: {
    2005: "944 mm of rain falls on 26 July, and the city floods.",
    2022: "Counters find more than 130,000 flamingos in Thane Creek.",
    2025: "A new coastal road is approved. About 45,000 mangroves are in its way.",
  },
};

// [heading, words, source name, link]
export const CARDS = {
  venice: {
    harm: [
      ["High water", "2019 had 28 tides of 110 cm or more. That’s the most in the whole record.", "ISPRA", "https://indicatoriambientali.isprambiente.it/en/node/5087"],
      ["Hungry crabs", "Blue crabs had been here since about 1950. In 2023 their numbers exploded and they ate the clams. In 2024 it was declared an emergency.", "ABC News", "https://abcnews.com/Lifestyle/wireStory/italians-enter-uneasy-truce-invasive-blue-crabs-exporting-136134790"],
      ["An emptying city", "The old city had 95,222 residents in 1981 and 50,434 in 2021.", "Wikipedia", "https://en.wikipedia.org/wiki/Venice"],
    ],
    help: [
      ["Gates in the sea", "Since October 2020, gates on the seabed rise to shut the lagoon when a high tide is coming. They stand at all three ways in from the sea.", "Wikipedia", "https://en.wikipedia.org/wiki/MOSE"],
      ["It’s working", "Since then, only three tides have passed 110 cm inside the city.", "ISPRA", "https://indicatoriambientali.isprambiente.it/en/node/5087"],
      ["Crabs for sale", "Fishers now sell the crabs abroad instead of burning them.", "ABC News", "https://abcnews.com/Lifestyle/wireStory/italians-enter-uneasy-truce-invasive-blue-crabs-exporting-136134790"],
    ],
  },
  maldives: {
    harm: [
      ["Heat", "The 1998 bleaching cut live coral from about 40% to under 2% at surveyed reefs.", "UN Maldives", "https://maldives.un.org/en/node/316976"],
      ["Rising water", "More than 80% of the land is less than one metre above the sea.", "NASA", "https://science.nasa.gov/earth/earth-observatory/preparing-for-rising-seas-in-the-maldives-148158/"],
      ["New land, buried reef", "Islands are being made bigger with sand from the seabed. A 2023 report found that some projects harmed the people living there.", "Human Rights Watch", "https://www.hrw.org/report/2023/10/18/we-still-havent-recovered/local-communities-harmed-reclamation-projects-maldives"],
    ],
    help: [
      ["A higher island", "Hulhumalé is a new island next to the capital, built about 2 metres above the sea.", "NASA", "https://science.nasa.gov/earth/earth-observatory/preparing-for-rising-seas-in-the-maldives-148158/"],
      ["A bay for mantas", "Hanifaru Bay has been protected since 2009. Up to 245 mantas have been counted there in one day.", "PeerJ", "https://peerj.com/articles/11992"],
      ["Islands can move", "Satellite studies show that most of these islands have stayed the same size or grown in recent decades.", "NASA", "https://science.nasa.gov/earth/earth-observatory/preparing-for-rising-seas-in-the-maldives-148158/"],
    ],
  },
  mumbai: {
    harm: [
      ["Plastic", "The Ocean Cleanup estimates that nearly 5,000 tonnes a year reach the sea through about 50 drains.", "Outlook India", "https://www.outlookindia.com/national/the-sea-is-returning-mumbais-garbage-how-2500-tonnes-of-waste-washed-up-on-the-citys-beaches"],
      ["A road through the mangroves", "A coastal road from Versova to Bhayandar would affect about 45,000 mangroves.", "Down To Earth", "https://www.downtoearth.org.in/topic/versova-bhayandar-coastal-road"],
      ["Filled-in sea", "The city was seven islands once. Joining them took the space where water used to go.", "Wikipedia", "https://en.wikipedia.org/wiki/Mumbai"],
    ],
    help: [
      ["Turtles came back", "After volunteers cleaned Versova beach, about 80 olive ridley turtles hatched there in 2018. They were the first in 20 years.", "Culture Trip", "https://theculturetrip.com/asia/india/articles/endangered-sea-turtles-return-to-mumbai-after-two-decades"],
      ["A city of flamingos", "About 100,000 flamingos have wintered here. Part of Thane Creek is now a sanctuary for them.", "Smithsonian Magazine", "https://www.smithsonianmag.com/travel/mumbai-is-embracing-100000-flamingos-that-winter-on-its-coast-180981343/"],
    ],
  },
  florida: {
    harm: [
      ["Heat", "In 2023, at least 97.8% of the elkhorn and staghorn that scientists tracked here died.", "USC", "https://dornsife.usc.edu/news/stories/two-iconic-coral-species-are-now-functionally-extinct-off-florida-study-finds/"],
      ["Disease", "Stony coral tissue loss disease has hit more than 20 of Florida’s 45 or so reef-building corals.", "Florida DEP", "https://floridadep.gov/rcp/coral/content/stony-coral-tissue-loss-disease-response"],
      ["Dirty runoff", "Fertiliser, pesticides and loose soil wash off the land and make it harder for corals to survive.", "NOAA", "https://sanctuaries.noaa.gov/news/aug18/coral-disease-mystery-florida-keys.html"],
    ],
    help: [
      ["Rebuilding seven reefs", "Live coral covered about 2% of them in 2019. The plan is to reach 25% in around 20 years.", "NOAA", "https://sanctuaries.noaa.gov/news/dec19/noaa-launches-mission-iconic-reefs-to-save-florida-keys-coral-reefs.html"],
      ["Why it’s hard", "Of 200 corals planted in the Lower Keys, only 3 lived through the summer of 2023.", "USC", "https://dornsife.usc.edu/news/stories/two-iconic-coral-species-are-now-functionally-extinct-off-florida-study-finds/"],
    ],
  },
  aqaba: {
    harm: [
      ["Heat", "Mass bleaching was recorded along the gulf for the first time in 2024.", "Global reef report", "https://doi.org/10.59387/LFPR6347.RSGA"],
      ["Building and shipping", "Across the Red Sea, new coastline, ships and waste from land bring mud, anchor damage and chemicals.", "Global reef report", "https://doi.org/10.59387/LFPR6347.RSGA"],
      ["Old fish farms", "After more than 20 years of fish cages, the seabed under them was found largely lifeless.", "Green Prophet", "https://www.greenprophet.com/?p=102082"],
    ],
    help: [
      ["The cages are gone", "They were moved out in 2008. Sea life, including seagrass, has slowly been coming back.", "Green Prophet", "https://www.greenprophet.com/?p=102082"],
      ["A protected stretch", "Jordan’s marine reserve, with 157 kinds of hard coral, joined the World Heritage list in 2026.", "World Heritage Sites", "https://www.naturalworldheritagesites.org/sites/aqaba-marine-reserve"],
      ["Tough corals", "Off Eilat, one lead scientist put the 2024 bleaching at about 5% of corals. Most recovered.", "Mongabay", "https://news.mongabay.com/2025/04/even-the-gulf-of-aqabas-supercorals-bleached-during-2024-heat-wave/"],
    ],
  },
  manila: {
    harm: [
      ["Sewage", "In October 2022 the water held about 500 times the sewage bacteria allowed for safe swimming.", "Inquirer", "https://newsinfo.inquirer.net/1714543/denr-water-quality-in-manila-bay-has-improved"],
      ["Plastic", "A computer model puts the Pasig River’s load at about 63,000 tonnes a year.", "Climate Change Commission", "https://climate.gov.ph/news/508"],
      ["Sinking ground", "Pumping out groundwater has sunk land north of the bay by 4 to 6 cm a year since 2003.", "Inquirer", "https://newsinfo.inquirer.net/1121449/sinking-ph-areas-slow-onset-disaster"],
    ],
    help: [
      ["A court order", "In 2008 the Supreme Court ordered agencies to clean up the bay and keep reporting on it.", "Supreme Court", "https://lawphil.net/judjuris/juri2008/dec2008/gr_171947_2008.html"],
      ["Cleaner, not clean", "Sewage bacteria fell by more than half between 2019 and October 2022.", "Inquirer", "https://newsinfo.inquirer.net/1714543/denr-water-quality-in-manila-bay-has-improved"],
      ["New land on hold", "In August 2023 all 22 projects to build land in the bay were paused for review.", "Inquirer", "https://newsinfo.inquirer.net/1814914/denr-clarifies-all-manila-bay-reclamation-projects-are-suspended"],
    ],
  },
  cairns: {
    harm: [
      ["Heat", "Six mass bleachings between 2016 and 2025. The ones before that were in 1998, 2002 and 2006.", "Great Barrier Reef Foundation", "https://www.barrierreef.org/the-reef/threats/coral-bleaching"],
      ["Coral-eating starfish", "Crown-of-thorns starfish eat live coral. Surveys in 2026 point to the start of a fifth wave since the 1960s.", "Phys.org", "https://phys.org/news/2026-08-monsoon-cooling-great-barrier-reef.html"],
      ["Farm runoff", "Floods wash mud, fertiliser and pesticides out to the reef. Over 90% of that pollution comes from farms.", "Wikipedia", "https://en.wikipedia.org/wiki/Environmental_threats_to_the_Great_Barrier_Reef"],
    ],
    help: [
      ["Culling the starfish", "Divers killed close to 74,000 crown-of-thorns starfish in 2024–25, one injection at a time.", "Newsport", "https://archive.newsport.com.au/2026/january/waging-a-new-war-on-crown-of-thorns-starfish/"],
      ["A third left alone", "In 2004 the area closed to fishing grew from under 5% of the marine park to a third.", "Wikipedia", "https://en.wikipedia.org/wiki/Great_Barrier_Reef_Marine_Park"],
      ["UNESCO is watching", "In July 2026 it kept the reef off its “in danger” list, and asked for a progress report in 2028.", "World’s Best Dives", "https://worldsbestdives.com/briefs/2026-07-27-gbr-whc-decision/"],
    ],
  },
  galapagos: {
    harm: [
      ["El Niño", "The 1982–83 El Niño killed over 90% of the shallow coral here. Another began in 2026.", "Mongabay", "https://news.mongabay.com/2018/01/corals-thrive-on-remotest-islands-in-the-galapagos/"],
      ["Other people’s plastic", "Only 2% of the larger plastic found here came from the islands. The worst beaches had over 400 pieces per square metre.", "University of Exeter", "https://news-archive.exeter.ac.uk/2021/may/articles/plasticingalapagosseawate.html"],
      ["Oil", "In 2001 the tanker Jessica spilled 660,000 litres of fuel. Marine iguanas on Santa Fe island were hit hard.", "Wikipedia", "https://en.wikipedia.org/wiki/MV_Jessica"],
    ],
    help: [
      ["A huge marine reserve", "138,000 km² of sea around the islands is protected. That’s bigger than England.", "Galapagos Conservation Trust", "https://galapagosconservation.org.uk/galapagos-ocean-protection-swimway-hermandad-cmar/"],
      ["And a second one", "Hermandad added 60,000 km² in 2022. No fishing is allowed in half of it, on a route sharks and turtles travel.", "Galapagos Conservation Trust", "https://galapagosconservation.org.uk/galapagos-ocean-protection-swimway-hermandad-cmar/"],
      ["Watching closely", "Scientists on the islands count animals and record temperatures year after year, so they can see what each El Niño changes.", "Charles Darwin Foundation", "https://www.darwinfoundation.org/en/news/all-news-stories/el-nino-2026-in-galapagos/"],
    ],
  },
  louisiana: {
    harm: [
      ["Land turning to water", "About 4,833 km² went in the last century. Levees hold back the river’s mud, canals break up the marsh, and the ground is sinking.", "Wikipedia", "https://en.wikipedia.org/wiki/Coastal_erosion_in_Louisiana"],
      ["Oil", "The 2010 spill killed between 51,000 and 84,000 birds and cost between 4 and 8.3 billion oysters.", "NOAA", "https://blog.response.restoration.noaa.gov/node/187"],
      ["The dead zone", "Each summer part of the Gulf loses its oxygen. It covered 11,400 km² in 2025. In 2026 a storm helped shrink it to 3,450 km².", "Gulf Hypoxia", "https://gulfhypoxia.net/noaa-and-partners-find-smaller-than-anticipated-hypoxic-zone-in-gulf-of-america/"],
    ],
    help: [
      ["An island rebuilt", "West Grand Terre got back 1.8 km² of beach, dune and marsh, made from dredged mud and sand. It was named a best restored beach in 2026.", "CPRA", "https://coastal.la.gov/news/cpras-west-grand-terre-project-named-2026-asbpa-best-restored-beach/"],
      ["More land on the way", "A plan approved in October 2026 would restore up to 6.9 km² near New Orleans and on Raccoon Island.", "CPRA", "https://coastal.la.gov/news/cpra-announces-approval-of-major-coastal-restoration-plan-for-east-orleans-landbridge-and-raccoon-island/"],
      ["A big idea, dropped", "A channel to let the Mississippi rebuild the marsh broke ground in 2023. The state cancelled it in 2025.", "Wikipedia", "https://en.wikipedia.org/wiki/Mid-Barataria_Sediment_Diversion"],
    ],
  },
  sundarbans: {
    harm: [
      ["Rising water", "A 2012 study found the coast pulling back by up to 200 metres a year in places. Lohachara island has gone under, and Ghoramara is half submerged.", "Wikipedia", "https://en.wikipedia.org/wiki/Sundarbans"],
      ["Salt", "Higher seas and less fresh river water are making the forest saltier.", "Wikipedia", "https://en.wikipedia.org/wiki/Sundarbans"],
      ["Coal next door", "A coal power station stands 14 km north of the forest. At full power it would need 4.72 million tonnes of coal a year, brought in from abroad.", "Wikipedia", "https://en.wikipedia.org/wiki/Rampal_Power_Station"],
    ],
    help: [
      ["More tigers", "Camera traps counted 125 on the Bangladesh side in 2023–24. It was 114 in 2018 and 106 in 2015.", "Mongabay", "https://news.mongabay.com/2024/10/tiger-population-census-in-bangladesh-shows-a-hopeful-upward-trend-in-the-sundarbans/"],
      ["More room for them", "In August 2025, India’s tiger reserve here grew by 1,045 km². It is now the country’s second largest.", "Down To Earth", "https://www.downtoearth.org.in/amp/story/wildlife-biodiversity/sundarbans-tiger-reserve-now-indias-second-largest-after-national-board-for-wildlife-approves-bengals-proposal-to-increase-area"],
      ["Planting it back", "One group in Bangladesh says it has replanted about 1,800 hectares of mangroves, with more than 400 women doing the work.", "Mongabay", "https://news.mongabay.com/2024/08/in-the-sundarbans-women-are-embracing-mangrove-restoration-as-an-alternative-livelihood/"],
    ],
  },
};

const near = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : (Math.round(n / 1000) * 1000).toLocaleString("en-GB"));

export function report(c) {
  const years = c.data.years, then = years.slice(0, 10), now = years.slice(-10), hot = (list) => list.filter((y) => y.dhw >= 4).length, top = (list) => Math.max(...list.map((y) => y.dhw)).toFixed(1);
  const p = people.coasts[c.id], reefy = topic("heat").has(c), span = (list) => `${list[0].year} to ${list.at(-1).year}`;
  const row = (name, a, b) => `<tr><th scope="row">${name}</th><td>${a}</td><td>${b}</td></tr>`;
  const list = (items) => `<ul>${items.map(([h, t, who, url]) => `<li><b>${h}</b> ${t} <a href="${url}" target="_blank" rel="noopener">${who}</a></li>`).join("")}</ul>`;
  return `<h2 id="report-h">${c.name}</h2>
  <p class="lead">${c.lead ?? `${hot(now) === 10 ? "All of the last 10 years" : `${hot(now)} of the last 10 years`} were hot enough to bleach coral. ${hot(then) ? `Only ${hot(then)}` : "None"} of the first 10 on record ${hot(then) === 1 ? "was" : "were"}.`}</p>
  <div class="strip" role="img" aria-label="${reefy ? "Reef heat" : "Air temperature"} for each year from ${years[0].year} to ${years.at(-1).year}">${years.map((y) => { const v = reefy ? y.dhw : warmer(c, y.year), [a, b] = reefy ? [4, 8] : [0.5, 1]; return `<i title="${y.year}: ${v === null ? "no record" : v.toFixed(1)}" class="${v >= b ? "hot" : v >= a ? "warm" : ""}"></i>`; }).join("")}</div>
  <p class="key"><span>${years[0].year}</span><span><i class="warm"></i>${reefy ? "bleaching starts" : "half a degree warmer"}</span><span><i class="hot"></i>${reefy ? "deaths likely" : "a whole degree warmer"}</span><span>${years.at(-1).year}</span></p>
  ${p || reefy ? `<table><thead><tr><td></td><th scope="col">Then</th><th scope="col">Now</th></tr></thead><tbody>` : "<table hidden><tbody>"}
  ${reefy ? row(`Worst heat stress <small>${span(then)}, and ${span(now)}</small>`, top(then), top(now)) : ""}
  ${p ? row("People within 100 km <small>1985, and 2025 (projected)</small>", near(p[1985]), near(p[2025])) : ""}
  </tbody></table>${changes(c, p || reefy)}
  <div class="two"><section><h3>What’s hurting it</h3>${list(CARDS[c.id].harm)}</section><section><h3>What’s being done</h3>${list(CARDS[c.id].help)}</section></div>
  ${ANIMALS[c.id] ? "" : residents(c)}${reefy && c.region ? `<p class="fine">Heat here is NOAA’s reading for ${c.region}.</p>` : ""}
  <form method="dialog"><button>Back to the water</button></form>`;
}
