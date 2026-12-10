# Low Tide

**[Open the site](https://sharmishtha-b.github.io/low-tide/)** (best on a computer)

![The Great Barrier Reef off Cairns: 1985 on the left, bleached in 2024 on the right](docs/preview.jpg)

Low Tide shows what has happened to the world's coasts since 1985, and what lives there: heat, rising seas, lost shoreline, pollution and crowding. It is for anyone curious about the sea, not a scientific tool.

Spin a glass globe with 37 coasts, lakes and reefs on it, drag through 42 years of change, then zoom in to dive into one.

```
npm install
npm run dev
```

Add `?lite` to the address to see the light version used when a browser has no graphics acceleration. Add a place id, such as `#florida` or `#baikal`, to open straight on it. The ids are in `src/where.js`.

## Two kinds of place

- **Ten main coasts** (`src/coasts.js`, `src/coasts-more.js`): the fullest records, a report card and key years.
- **27 places to visit** (`src/places.js`): an intro, sourced facts, animals, scenery and whatever records exist.

`src/all.js` joins them. `src/topics.js` decides which buttons a place gets: each topic has a `has(c)`, so a button only appears where there is data. `own` on a place is a local count (residents, tigers, lake size) and gives it a button of its own.

## Animals, scenery and weather

All made in code, with no downloads.

- `src/creatures.js`: 34 animals (`KINDS`). A place lists them as `"kind"` or `["kind", { n, size, y, as }]`, where `as` picks another species' entry in `src/creature-facts.js`. Clicking one shows its fact.
- `src/scenery.js`: rocks, sea stacks, seagrass, reeds, kelp, ice, a stranded boat and mooring posts.
- `src/weather.js` with the water shader: northern lights, lightning, a frozen lake, a blue hole and rain. Each effect is compiled in only where a place needs it, because it costs frame time.
- `tide` on a place makes the sea go out and come back (Bay of Fundy, Wadden Sea).

If frames run slow, such as on battery, `adapt` in `src/main.js` lowers the resolution within a few seconds.

## The main coasts

- **Venice:** no corals. Residents are the old city's count.
- **Maldives:** bleaching follows yearly heat. Corals die from 1999 (surveys: about 40% cover to under 2%) and are back by 2014. That pace is a guess.
- **Mumbai:** litter follows the worldwide plastic totals, as in Manila. People are the census of Greater Mumbai.

- **Florida Keys:** coral colour follows each year's heat stress. Elkhorn and staghorn stay dead after 2023, when both became functionally extinct in Florida.
- **Gulf of Aqaba:** coral colour follows published surveys, not heat alone. In 2024, 1 of the 19 corals turns white, matching an estimate of about 5% off Eilat.
- **Manila Bay:** coral colour follows heat in NOAA's northern Philippines area. The bay's plastic figure is a modelled estimate for the Pasig River, about 63,000 tonnes a year. How much litter you see follows the worldwide plastic totals, because we found no yearly count for the bay.
- **Great Barrier Reef (off Cairns):** bleaching follows heat in NOAA's northern area. Deaths follow the surveys between Cooktown and Proserpine: 3 of 22 corals die in 2025 (cover fell from 33.2% to 28.6%) and 1 is still dead in 2026 (31.6%). The starfish and the clam shell never change.
- **Galápagos:** bleaching follows heat for the whole island group. The 1982-83 El Niño killed over 90% of the shallow coral before the record starts, so 8 of 9 cauliflower corals begin dead. They return evenly between 2000, when coral at Darwin was rising again, and 2017, when some reefs at Darwin and Wolf had over 80% live coral. That is the best case (the eastern islands had 1 to 3%) and the steady pace is a guess. Sun coral has no algae, so it never bleaches. No 2026 survey found yet.
- **Louisiana:** no corals. White shells are empty oysters: 18 × (1 − stock ÷ 3 million barrels), from the state's stock reports on its public beds (`STOCK` in `src/coasts.js`). Those figures were read as quoted in search results, not in the PDFs, and gaps are filled in evenly. An oil slick covers the water in 2010 only. The shore is marsh, drawn in the water shader. NOAA has no station here, so `scripts/build-mapheat.py` takes the 90th percentile of sea cells within 100 km in the yearly maps (1986 to 2025; 1985 and 2026 are null).
- **Sundarbans:** no corals, and no free scan of a mangrove. `src/roots.js` grows the roots in code and wraps them in bark cut from Poly Haven's `root_cluster_01` (CC0) by `scripts/build-bark.mjs`. Pale roots are trees hit by Cyclone Sidr: 2 of 13 in 2007 (satellites found 11% of the forest affected) and 1 from 2018 (47.6% of that had not recovered). A thinner oil slick shows in 2014. The mudbank and treetops are drawn in the water shader (`uMarsh` at 2). Heat comes from `build-mapheat.py`, as for Louisiana.

## Report cards and key years

Each coast has a report card: then and now, what is hurting it and what is being done. The dots on the timeline are key years. Both live in `src/reports.js`, with a link for every claim on a card.

## Who lives here

`src/animals.js` holds the animals for each coast, with sources and photo credits. `npm run photos` fetches the photos from Wikimedia Commons into `src/animals/<id>.webp`. A card without a photo still works, and the credit only shows when the photo is there.

## Harm you can see

`src/shore.js` turns the numbers into things in the pool. Press "Compare with 1985" for a line you can drag between then and now (`src/compare.js`): shaders draw 1985 to the left of `SPLIT`. `trouble()` in `src/main.js` takes colour, light and fish out of a pool in a bad year. Litter facts and the "What helps" page are in `src/care.js`.

- **Algae:** the water gets greener and murkier with that year's reports. At 15 or more it is as green as it gets.
- **People:** night falls and lights appear, one for every 100,000 people within 100 km (at least one).
- **Shoreline:** 1 unit of beach is 120 m of average change. 1985 shows the old shore, every later year the 2015 one, because the data is one total.

## What is real

- **Warming:** yearly air temperature against 1985 to 1994. World: NASA GISTEMP v4. Coasts: NASA POWER (MERRA-2), one map point each. `node scripts/build-climate.mjs` fetches it, with regional sea level, for every place in `src/where.js`.
- **Sea level:** yearly regional averages since 1993 from [NOAA STAR](https://www.star.nesdis.noaa.gov/socd/lsa/SeaLevelRise/). Whole seas, not beaches, and no sinking land.
- **Coral heat:** yearly peak Degree Heating Weeks from [NOAA Coral Reef Watch](https://coralreefwatch.noaa.gov/product/vs/data.php). Around 4, corals usually start to bleach. Around 8, widespread bleaching and deaths are likely.
- **Sea heat maps:** yearly maximum heat stress, 5 km, 1986 to 2025, from NOAA Coral Reef Watch.
- **Shoreline:** [Mentaschi et al. 2018](https://doi.org/10.1038/s41598-018-30904-w), European Commission Joint Research Centre. One total for 1984 to 2015. The folder's copyright file says CC BY 4.0, but the record's metadata also carries a "non-commercial" tag, so check before any commercial use.
- **People:** GHS-POP R2023A, European Commission Joint Research Centre, CC BY 4.0. Everyone within 100 km, every five years. 2025 is a projection.
- **Algae:** [HAEDAT](https://doi.org/10.25607/0wdrmq), IOC-UNESCO, CC BY 4.0. Counts of reports, which depend on who is looking.
- **Plastic:** yearly worldwide estimates, 1985 to 2019, from [Eriksen et al. 2023](https://doi.org/10.1371/journal.pone.0281596), CC BY 4.0. One speck on the globe is 100 billion pieces. The specks show how much there is, not where. Later years hold the 2019 value.
- **Corals:** 3D scans from the Smithsonian National Museum of Natural History, CC0: USNM 3968, 15478, 1137708, 346, 344, 49, 21139, 91274 and 229. Also a blue sea star (USNM E15868) and a fluted giant clam shell (file `usnm_1444w`, origin not found), and from the Galápagos set *Pocillopora inflata*, *Tubastraea tagusensis* and the slipper lobster *Scyllarides astori*, whose exact catalogue numbers we could not confirm. From the Louisiana set: four eastern oysters (*Crassostrea virginica*), one of them grown on false teeth (USNM 153104, Point Lookout, Maryland, 1898) and two on smoking pipes (from Maryland or the Potomac River), and a blue crab (*Callinectes sapidus*) whose scan has no colour, so `crabPaint` in `src/reef.js` adds it.
- **Globe:** land from [Natural Earth](https://www.naturalearthdata.com), public domain.

## Reasons to come back

- **Today** (`src/today.js`): NOAA's newest daily readings and reef headlines from `public/today.json`, plus live water temperature and the next low tide from Open-Meteo. `scripts/today.mjs` writes the file. The dev server refreshes it every 6 hours and each build checks it too, or run `npm run today`. NOAA's server doesn't allow reading from a web page, so the published site is as fresh as its last `npm run deploy`. Readings older than 6 days are shown with their date, not as "right now".
- **Since you were born** (`src/born.js`): the same records from a visitor's birth year, their age on every year, and a picture to save. The year stays in `localStorage`.
- **Places** (`src/travel.js`): the full list, and a button that picks somewhere you haven't been. Visits stay in `localStorage`.
- **Seven bottles** (`src/bottles.js`): in the seven oldest main coasts, each up in a single year, each with a sourced note. All seven unlock the **night swim**, where plankton glow wherever the water moves (`uGlow` in `src/water.js`; the ripple simulation's third channel remembers recent movement).
- **Sound** (`src/sound.js`): every year is a note, higher for a worse one, and a living reef crackles. With the line down a reef, each side crackles from its own side of the speakers. "Hear the difference" turns the sound on and slides the line across and back.
- **Two futures** (`src/ahead.js`, `src/data/ahead.json`): 2050 and 2100, past the end of the timeline. Left of the line is SSP1-1.9 ("If we act"), right is SSP2-4.5 ("If we carry on", close to today's policies). Sea level was read on 11 December 2026 from NASA's IPCC projection tool, at the nearest tide station. Places without a near station use the world average. Coral uses one world figure everywhere: 1 in 5 left at about 1.5°C, almost none at 2°C or more.

## Putting it online

`npm run deploy` fetches the newest readings, builds the site and pushes the result to the `gh-pages` branch, which GitHub Pages serves.

## What is not

The pools are artworks, not maps of real spots, and colour is not a count of surviving coral. The sea fans, fish, litter, beach and shore lights are made in code.

## Adding a place

For a place to visit: add its position to `src/where.js`, an entry to `src/places.js`, then run `node scripts/build-climate.mjs` and the Python scripts below.

For a main coast:

1. Add its NOAA station name to `scripts/build-data.mjs`, and its position to `COASTS` in `scripts/build-shore.py`, `build-people.py` (with its population tiles) and `build-algae.py`. Add the same tiles to `scripts/download.sh`. Run them all. If NOAA has no station there, add it to `scripts/build-mapheat.py` instead of `build-data.mjs`, and give the coast a `heatNote`.
2. Add the pool to `src/coasts.js`. New scans also need an entry in `SPECIMENS` there, `KINDS` in `src/reef.js`, `POSE` in `src/specimen.js` and the list in `scripts/build-models.mjs`.
3. Add its report card to `src/reports.js` and its animals to `src/animals.js`.

## Rebuilding the data

The raw files aren't in the repo. `bash scripts/download.sh` fetches the heat maps, shoreline, population and algae files (about 1 GB). Put the NOAA station text files, the scans (`elkhorn`, `staghorn`, `brain`, `needle`, `hood`, `galaxy`, `mushroom`, `table`, `honeycomb`, `starfish`, `clamshell`, `lobster`, `suncoral`, `cauliflower`, `oyster`, `oysterteeth`, `oysterpipe`, `oysterpipe2` and `bluecrab`, as `.glb`) and Natural Earth's 50m land as `land50.json` in `data/raw/`.

`npm run data`, `npm run models`, `npm run map` and `npm run fans` rebuild the older pieces. The newer ones use Python, kept in its own environment:

```
python -m venv .venv
.venv/Scripts/python -m pip install numpy netCDF4 tifffile imagecodecs pillow
.venv/Scripts/python scripts/build-heat.py
.venv/Scripts/python scripts/build-mapheat.py
.venv/Scripts/python scripts/build-shore.py
.venv/Scripts/python scripts/build-people.py
.venv/Scripts/python scripts/build-algae.py
```
