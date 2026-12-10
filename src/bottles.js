import * as THREE from "three";
import { underwater } from "./water.js";

// Seven bottles, in seven of the pools. Each comes up only in the right year, and the clues say which. What's been found stays in the visitor's browser.
export const BOTTLES = {
  florida: { year: 2023, clue: "Two corals were nearly lost here in one summer. Go to that summer.", hint: "Florida Keys, 2023",
    title: "They haven’t given up", note: "In August 2026, divers waited 12 nights for the last elkhorn and staghorn corals to spawn. They went home with 108,000 baby corals. Labs will raise them for up to two years, then take them back to the reef.", from: "A-Z Animals, 9 December 2026", url: "https://www.yahoo.com/news/science/articles/florida-elkhorn-staghorn-corals-nearly-123900440.html" },
  aqaba: { year: 2024, clue: "It had the highest heat stress on Earth one year, and most corals kept their colour. Find that year.", hint: "Gulf of Aqaba, 2024",
    title: "Survivors of a hot doorway", note: "Why are these corals so tough? One idea: after the last ice age, corals moving into the Red Sea had to cross its very hot southern end. Only the toughest made it through, and these are their descendants.", from: "Krueger and colleagues, 2017", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5451809/" },
  manila: { year: 2008, clue: "A court told a whole government to clean up its bay. Find the year of the order.", hint: "Manila Bay, 2008",
    title: "A ship that eats rubbish", note: "In 2026 the bay got its own cleaning ship, the MV Nilad, a gift from South Korea. It can scoop up 10 tons of litter in one go. A survey counted over 6.5 million pieces along the shore, and 91% were plastic.", from: "The Manila Times, 1 July 2026", url: "https://www.manilatimes.net/2026/07/01/news/marcos-says-korean-vessel-to-boost-manila-bay-rehab/2375982" },
  cairns: { year: 2004, clue: "On the biggest reef of all, a third of the park was closed to fishing. Find out when.", hint: "Great Barrier Reef, 2004",
    title: "The hidden tower", note: "In 2020, scientists mapping the seabed found a reef nobody had known about. It stands alone, over 500 metres tall. That’s higher than the Empire State Building.", from: "Schmidt Ocean Institute", url: "https://schmidtocean.org/australian-scientists-discover-500-meter-tall-coral-reef-in-the-great-barrier-reef-first-to-be-discovered-in-over-120-years/" },
  galapagos: { year: 1998, clue: "El Niño pushed a cool sea to the highest number on this whole site. Find the place and the year.", hint: "Galápagos, 1998",
    title: "The lizards that shrink", note: "When El Niño kills the algae they eat, marine iguanas get shorter, by as much as a fifth. Their bones shrink too. When the food comes back, they grow again.", from: "Wikelski and Thom, Nature, 2000", url: "https://www.nature.com/articles/47396" },
  louisiana: { year: 2005, clue: "Two hurricanes, K and R, hit the same coast in one year. Go there.", hint: "Louisiana, 2005",
    title: "The island that moved house", note: "Isle de Jean Charles has lost 98% of its land since 1955. In 2018 the state bought new ground about 40 miles north for the people who lived there.", from: "State of Louisiana", url: "https://isledejeancharles.la.gov/article/state-louisiana-buys-land-isle-de-jean-charles-resettlement" },
  sundarbans: { year: 2014, clue: "Tigers swim here. Go to the year a tanker spilled its oil.", hint: "Sundarbans, 2014",
    title: "A face on the back of your head", note: "Tigers like to attack from behind. So people working in this forest tried wearing masks on the backs of their heads. Some say it worked for a while, until the tigers saw through it. Others say it never worked.", from: "NPR and others", url: "https://www.npr.org/sections/parallels/2016/05/20/478387211/in-indias-sundarbans-people-and-tigers-try-to-coexist-in-a-shrinking-space" },
};
const IDS = Object.keys(BOTTLES), KEY = "low-tide-bottles";
const found = new Set((() => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]").filter((id) => IDS.includes(id)); } catch { return []; } })());
export const tally = () => [found.size, IDS.length];
export const all = () => found.size === IDS.length;
export function find(id) { const fresh = !found.has(id); found.add(id); try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch {} return fresh; }

const link = (b) => `<a href="${b.url}" target="_blank" rel="noopener">${b.from}</a>`;
export const noteFor = (id, fresh) => { const b = BOTTLES[id], [n, of] = tally(); return `<p class="count">${fresh ? `Bottle ${n} of ${of}` : "You’ve read this one"}</p><h2 id="note-h">${b.title}</h2><p class="lead">${b.note}</p><p class="fine">${link(b)}</p>${fresh && n === of ? `<p><b>That’s all seven.</b> You’ve unlocked the night swim. Look for it at the top of the page, then move your hand through the water.</p>` : ""}<form method="dialog"><button>Back to the water</button></form>`; };
export function list(names) {
  const [n, of] = tally();
  return `<h2 id="note-h">Seven bottles</h2><p class="lead">${n === of ? "You found them all. The night swim is yours." : `Seven of the ten main coasts hide one, with a message inside. Each comes up in one year only.${n ? ` You have ${n}.` : ""} Find all seven and the sea will do something for you.`}</p>
  <ol class="clues">${IDS.map((id) => { const b = BOTTLES[id]; return found.has(id) ? `<li class="got"><b>${b.title}</b> ${b.note} <small>${names[id]}, ${b.year}. ${link(b)}</small></li>` : `<li><b>${b.clue}</b><details><summary>Tell me</summary>${b.hint}</details></li>`; }).join("")}</ol><form method="dialog"><button>Back to the water</button></form>`;
}

// The bottle itself: green glass, a cork, and a rolled note you can see through the side.
export class Bottle {
  constructor(water, id) {
    this.id = id; this.year = BOTTLES[id].year; this.up = 0; this.want = 0; this.group = new THREE.Group(); this.centre = new THREE.Vector3(); this.radius = 1.25; const inner = new THREE.Group();
    const shape = [[0, 0.05], [0.25, 0], [0.36, 0.04], [0.38, 0.14], [0.38, 1.18], [0.35, 1.32], [0.24, 1.5], [0.155, 1.66], [0.14, 2.02], [0.175, 2.04], [0.175, 2.13], [0.13, 2.14]].map(([r, y]) => new THREE.Vector2(r, y - 1));
    const glass = underwater(new THREE.MeshStandardMaterial({ color: "#4fae86", roughness: 0.08, transparent: true, side: THREE.DoubleSide, depthWrite: false }), water, (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float g=1.-abs(dot(normalize(normal),normalize(vViewPosition))); diffuseColor.a=clamp(.22+.75*pow(g,1.6)+dot(reflectedLight.directSpecular,vec3(.6)),0.,.97); outgoingLight*=1.3;\n#include <opaque_fragment>"); }, "bottle");
    const solid = (color) => underwater(new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }), water, undefined, "note");
    const roll = []; for (let i = 0; i <= 60; i++) { const a = i * 0.32, r = 0.07 + i * 0.0024; roll.push(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new THREE.BufferGeometry(), pos = [], idx = []; for (let i = 0; i <= 60; i++) { pos.push(roll[i * 2], -0.62, roll[i * 2 + 1], roll[i * 2], 0.5, roll[i * 2 + 1]); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const paper = new THREE.Mesh(geo, solid("#fff0cf")), band = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.222, 0.09, 28, 1, true), solid("#d8452c")), cork = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.36, 20).translate(0, 1.16, 0), solid("#b98a58")), shell = new THREE.Mesh(new THREE.LatheGeometry(shape, 44), glass); shell.renderOrder = 2;
    inner.add(paper, band, cork, shell); inner.rotation.z = -Math.PI / 2 + 0.1; inner.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); this.group.add(inner); this.group.visible = false;
  }
  set(year, now) { this.want = year === this.year ? 1 : 0; if (now) this.up = this.want; return this.want; }
  hit(ray) { return this.up > 0.5 && ray.intersectsSphere(new THREE.Sphere(this.centre, this.radius)); }
  update(dt, t, narrow) {
    this.up += (this.want - this.up) * (1 - Math.exp(-dt * 1.6)); this.group.visible = this.up > 0.02; if (!this.group.visible) return;
    const x = (narrow ? 1.1 : 2.7) + Math.sin(t * 0.17) * 0.3, z = (narrow ? -0.4 : 1.35) + Math.cos(t * 0.14) * 0.22; this.centre.set(x, -0.2, z);
    this.group.position.set(x, -0.2 - (1 - this.up) * 2.4 + Math.sin(t * 1.15) * 0.06, z); this.group.rotation.set(Math.sin(t * 0.9) * 0.12, 0.5 + Math.sin(t * 0.21) * 0.25, Math.sin(t * 0.75) * 0.09); this.group.scale.setScalar(0.5 + 0.5 * this.up);
  }
}
