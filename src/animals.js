// Who lives at each coast. Photos sit in src/animals/<id>.webp; a card without one still works.
const photos = import.meta.glob("./animals/*.webp", { eager: true, query: "?url", import: "default" });
const file = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;

export const ANIMALS = {
  florida: {
    list: [
      { id: "loggerhead", name: "Loggerhead turtle", latin: "Caretta caretta", status: "Threatened in the US",
        text: "Named for its big head. Its jaws can crush a conch shell, and it can live 70 years or more. Getting caught in fishing gear is its biggest threat.",
        links: [["NOAA", "https://www.fisheries.noaa.gov/species/loggerhead-turtle"]], photo: ["Loggerhead turtle off the coast of San Pedro Belize.jpg", "MarAlliance2018", "CC BY-SA 4.0"], alt: "A loggerhead turtle resting on seagrass in clear water" },
      { id: "sawfish", name: "Smalltooth sawfish", latin: "Pristis pectinata", status: "Endangered in the US",
        text: "It swings its saw through schools of fish to stun them. It used to live from North Carolina to Texas, and now it’s rarely found outside Florida. In 2024, 54 died in a mystery die-off. Toxic algae are the main suspect.",
        links: [["NOAA", "https://www.fisheries.noaa.gov/species/smalltooth-sawfish"], ["WLRN", "https://wusf.org/environment/2025-03-04/endangered-sawfish-turning-up-dead-again-south-florida-waters"]], photo: ["Pristis pectinata (smalltooth sawfish) (Bimini, western Bahamas).jpg", "James St. John", "CC BY 2.0"], alt: "A sawfish lying on pale sand in shallow water, its saw pointing left" },
      { id: "conch", name: "Queen conch", latin: "Aliger gigas", status: "Threatened in the US since 2024",
        text: "A giant sea snail, up to 30 cm long, that can live 25 to 30 years. People have taken too many, for too long, and illegal fishing goes on.",
        links: [["NOAA", "https://www.fisheries.noaa.gov/species/queen-conch"]], photo: ["Lobatus gigas (48740433566).jpg", "Auckland Museum", "CC BY 2.0"], alt: "A large spiked queen conch shell against black" },
    ],
  },
  aqaba: {
    list: [
      { id: "hawksbill", name: "Hawksbill turtle", latin: "Eretmochelys imbricata", status: "Critically endangered",
        text: "The only sea turtle that can live mostly on sponges. People still hunt it for its patterned shell. Scientists tracked one from this gulf by satellite. Like the other two in the study, it kept to its own feeding ground.",
        links: [["NOAA", "https://www.fisheries.noaa.gov/species/hawksbill-turtle"], ["Tracking study", "https://researchonline.jcu.edu.au/79344/"]], photo: ["Meeresschildkröte (Eretmochelys imbricata) DSCF9913WI.jpg", "Kora27", "CC BY-SA 4.0"], alt: "A hawksbill turtle diving down from the surface of the Red Sea" },
      { id: "clownfish", name: "Red Sea clownfish", latin: "Amphiprion bicinctus", status: "Not listed as threatened",
        text: "The only clownfish in the Red Sea. It can’t do without its anemone, and anemones bleach too. Farther south, scientists were following 168 of these fish when the 2023 heatwave hit. Only 7 were left by spring.",
        links: [["Mongabay", "https://news.mongabay.com/2025/10/losing-nemo-in-the-red-sea-clownfish-vanish-as-anemones-bleach/"], ["Boston University", "https://www.bu.edu/articles/2025/clownfish-are-disappearing-because-of-climate-change"]], photo: ["Pez payaso (Amphiprion bicinctus) en una anémona magnífica (Heteractis magnifica), mar Rojo, Egipto, 2023-04-18, DD 92.jpg", "Diego Delso", "CC BY-SA 4.0"], alt: "An orange and white clownfish tucked into a pale anemone" },
    ],
    note: ["At least 22 kinds of fish live along this gulf’s coast and nowhere else on Earth.", "Red Sea fish list, 2019", "https://doi.org/10.1007/978-3-319-99417-8_14"],
  },
  manila: {
    list: [
      { id: "ridley", name: "Olive ridley turtle", latin: "Lepidochelys olivacea", status: "Vulnerable",
        text: "One of the smallest sea turtles, and it still nests on this bay. Volunteers in the town of Naic collect the eggs at night and guard them. They released about 7,000 hatchlings in 2023.",
        links: [["BusinessMirror", "https://businessmirror.com.ph/2024/01/21/pawikan-hatchlings-released-to-cavite-coast/"], ["NOAA", "https://www.fisheries.noaa.gov/species/olive-ridley-turtle"]], photo: ["Olive ridley hatchling in Mexico (8218893828).jpg", "Steve Jurvetson", "CC BY 2.0"], alt: "A tiny grey olive ridley hatchling crossing sand" },
      { id: "spoonbill", name: "Black-faced spoonbill", latin: "Platalea minor", status: "Vulnerable, and recovering",
        text: "It visits for the winter and sweeps its spoon-shaped bill through the mud for food. In 2020, 24 were counted here. Worldwide, there were about 2,000 in 2008 and more than 6,000 in 2022.",
        links: [["Mongabay", "https://news.mongabay.com/2020/02/endangered-migratory-birds-on-collision-course-with-philippine-airport-project/"], ["Counts", "https://en.wikipedia.org/wiki/Black-faced_spoonbill"]], photo: ["Platalea minor okinawa.jpg", "spaceaero2", "CC BY 3.0"], alt: "A white spoonbill with a black face and a long flat bill, wading" },
      { id: "duck", name: "Philippine duck", latin: "Anas luzonica", status: "Not listed as threatened",
        text: "The only duck that belongs to the Philippines alone. It lives in the mangroves at the bay’s edge. Hunting and lost wetlands cut its numbers for decades, and they now seem steady.",
        links: [["Mongabay", "https://news.mongabay.com/2025/10/a-protected-mangrove-forest-stands-strong-as-metro-manilas-last-coastal-frontier/"], ["Status", "https://en.wikipedia.org/wiki/Philippine_duck"]], photo: ["Anas luzonica, Candaba Marsh, Luzon 1.jpg", "Mark A. Harper", "CC BY-SA 2.0"], alt: "A brown duck with a rust-coloured head among marsh plants" },
    ],
  },
  cairns: {
    list: [
      { id: "greenturtle", name: "Green turtle", latin: "Chelonia mydas", status: "Off the endangered list since 2025",
        text: "Raine Island, at the reef’s northern end, has the largest population of green turtles left. But warmer sand hatches more females. One study of the north found 99% of the young turtles were female.",
        links: [["Study", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7288305/"], ["Raine Island", "https://en.wikipedia.org/wiki/Raine_Island"], ["Status", "https://en.wikipedia.org/wiki/Green_sea_turtle"]], photo: ["Float with Me (rotated).jpg", "Perri Moustoukis", "CC BY-SA 4.0"], alt: "The patterned head of a green turtle, close up underwater" },
      { id: "dugong", name: "Dugong", latin: "Dugong dugon", status: "Vulnerable",
        text: "A gentle grazer that lives on seagrass, and can reach 70 years old. South of Cairns, from Mission Beach to Bundaberg, numbers have fallen by about 2.3% a year since 2005. This one was photographed in Egypt.",
        links: [["2022 survey", "https://phys.org/news/2023-09-long-term-decline-great-barrier-reef.html"], ["Status", "https://en.wikipedia.org/wiki/Dugong"]], photo: ["Dugong Marsa Alam.jpg", "Julien Willem", "CC BY-SA 3.0"], alt: "A dugong grazing on seagrass, with small yellow striped fish beside it" },
      { id: "giantclam", name: "Giant clam", latin: "Tridacna gigas", status: "Critically endangered",
        text: "The largest clam alive. It can grow 1.2 metres wide, weigh more than 200 kg and live over 100 years. It has vanished from many places where it used to be common. This one lives at Michaelmas Cay, off Cairns.",
        links: [["Size and status", "https://en.wikipedia.org/wiki/Giant_clam"]], photo: ["Giant clam (Tridacna gigas) Michaelmas Cay.jpg", "Charles J. Sharp", "CC BY-SA 4.0"], alt: "A giant clam on white sand, its shell covered in corals" },
    ],
  },
  galapagos: {
    list: [
      { id: "iguana", name: "Marine iguana", latin: "Amblyrhynchus cristatus", status: "Vulnerable",
        text: "The only lizard that feeds in the sea. It dives for seaweed that needs cool water. In the El Niño of 1982–83 the seaweed died back and 70% of them starved.",
        links: [["Status", "https://en.wikipedia.org/wiki/Marine_iguana"], ["El Niño", "https://en.wikipedia.org/wiki/Gal%C3%A1pagos_Islands"]], photo: ["Marine Iguana (Amblyrhynchus cristatus) feeding underwater off Fernandina Island, Galápagos Islands.jpg", "Sodacan", "CC BY-SA 4.0"], alt: "A marine iguana grazing on seaweed underwater" },
      { id: "penguin", name: "Galápagos penguin", latin: "Spheniscus mendiculus", status: "Endangered",
        text: "The only penguin that lives north of the equator. About 1,200 adults were left in 2018. El Niño cut their numbers by 77% in 1982–83 and by 65% in 1997–98.",
        links: [["Numbers and status", "https://en.wikipedia.org/wiki/Gal%C3%A1pagos_penguin"]], photo: ["Galápagos penguin (Spheniscus mendiculus) male.jpg", "Charles J. Sharp", "CC BY-SA 3.0"], alt: "A small black and white penguin floating on green water" },
      { id: "cormorant", name: "Flightless cormorant", latin: "Nannopterum harrisi", status: "Vulnerable",
        text: "The only cormorant that can’t fly. It lives on just two islands in the world, Fernandina and Isabela. A 2011 estimate counted 1,679 of them.",
        links: [["Numbers and status", "https://en.wikipedia.org/wiki/Flightless_cormorant"]], photo: ["Flightless cormorant (Phalacrocorax harrisi) drying wings.jpg", "Charles J. Sharp", "CC BY-SA 3.0"], alt: "A dark seabird holding out its short, ragged wings to dry" },
    ],
  },
  louisiana: {
    list: [
      { id: "riceswhale", name: "Rice’s whale", latin: "Balaenoptera ricei", status: "Critically endangered",
        text: "It lives only in the Gulf, and the best estimate is that 51 are left. The 2010 oil spill killed nearly a fifth of them. Scientists only recognised it as its own species in 2021.",
        links: [["Numbers and status", "https://en.wikipedia.org/wiki/Rice%27s_whale"]], photo: ["Rice's whale close to surface.jpg", "NOAA", "public domain"], alt: "A long grey whale just under the surface, seen from above" },
      { id: "pelican", name: "Brown pelican", latin: "Pelecanus occidentalis", status: "Least concern, after nearly vanishing",
        text: "Louisiana’s state bird was gone from Louisiana by 1963. Pesticides such as DDT had made its eggshells too thin. People brought it back between 1968 and 1980, and it came off the US endangered list in 2009. This one was photographed during the 2010 oil spill.",
        links: [["History and status", "https://en.wikipedia.org/wiki/Brown_pelican"]], photo: ["Brown pelican flying (4616090619).jpg", "Tom MacKenzie, USFWS", "public domain"], alt: "A brown pelican gliding over marsh grass, with bright water behind" },
    ],
  },
  sundarbans: {
    list: [
      { id: "tiger", name: "Bengal tiger", latin: "Panthera tigris tigris", status: "Endangered",
        text: "Tigers here swim between islands to hunt. Counts put 125 on the Bangladesh side and about 101 on the Indian side. Bangladesh is fencing villages off from the forest, because tigers and people have killed each other here for decades.",
        links: [["Bangladesh count", "https://news.mongabay.com/2024/10/tiger-population-census-in-bangladesh-shows-a-hopeful-upward-trend-in-the-sundarbans/"], ["India count", "https://www.downtoearth.org.in/amp/story/wildlife-biodiversity/sundarbans-tiger-reserve-now-indias-second-largest-after-national-board-for-wildlife-approves-bengals-proposal-to-increase-area"], ["Fences", "https://news.mongabay.com/2023/05/bangladesh-tries-fences-to-tackle-growing-human-tiger-conflict-in-sundarbans/"]], photo: ["Sundarbans Tigress West Bengal 09.jpg", "Dr. Raju Kasambe", "CC BY-SA 4.0"], alt: "A wet tigress climbing from the river onto a mudbank" },
      { id: "riverdolphin", name: "Ganges river dolphin", latin: "Platanista gangetica", status: "Endangered",
        text: "It is nearly blind. In water this cloudy it finds fish by sound instead, clicking and listening for the echo. A 2025 survey counted 6,324 in India. Bangladesh has six dolphin sanctuaries in the Sundarbans. This one is upstream, in the Bhagirathi River.",
        links: [["Numbers and status", "https://en.wikipedia.org/wiki/Ganges_river_dolphin"], ["Sight", "https://en.wikipedia.org/wiki/South_Asian_river_dolphin"]], photo: ["Ganges River Dolphin in the Bhagirathi River.jpg", "Munshi Abul Barakat", "CC BY 4.0"], alt: "A river dolphin lifting its long, thin snout out of the water" },
      { id: "terrapin", name: "Northern river terrapin", latin: "Batagur baska", status: "Critically endangered",
        text: "Only about 100 adults were left in the wild in 2018, mostly because people ate them and their eggs. In January 2022, ten raised in India were set free with GPS tags. By the end of February, four had swum hundreds of kilometres into Bangladesh.",
        links: [["Numbers and status", "https://en.wikipedia.org/wiki/Northern_river_terrapin"], ["The release", "https://www.tbsnews.net/node/383950"]], photo: ["Northern river terrapin in Sundarbans National Park March 2026 by Tisha Mukherjee 01.jpg", "Tisha Mukherjee", "CC BY-SA 4.0"], alt: "A terrapin swimming with its pale, upturned snout above brown water" },
    ],
  },
};

export function animals(c) {
  const { list, note } = ANIMALS[c.id], link = ([name, url]) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
  return `<h2 id="animals-h">Who lives here</h2><div class="creatures n${list.length}">${list.map((a) => {
    const src = photos[`./animals/${a.id}.webp`], [name, by, licence] = a.photo;
    return `<article>${src ? `<img src="${src}" alt="${a.alt}">` : ""}<h3>${a.name}</h3><p class="latin">${a.latin}</p><p class="status">${a.status}</p><p>${a.text}</p><p class="fine">${a.links.map(link).join(", ")}${src ? `. Photo: ${link([by, file(name)])}, ${licence}, cropped` : ""}</p></article>`;
  }).join("")}</div>${note ? `<p class="lead">${note[0]} ${link(note.slice(1))}</p>` : ""}<form method="dialog"><button>Back to the water</button></form>`;
}
