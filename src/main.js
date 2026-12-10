import * as THREE from "three";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/figtree";
import "./style.css";
import { Water, Surface, SPLIT } from "./water.js";
import { compare } from "./compare.js";
import { WARMING, SURVIVE, hasReef, riseIn, lookAhead } from "./ahead.js";
import { piece } from "./care.js";
import { Sand } from "./sand.js";
import { loadReef } from "./reef.js";
import { plasticIn } from "./coasts.js";
import { ALL, MAIN } from "./all.js";
import { topic, pinFor, warmer } from "./topics.js";
import { Globe } from "./globe.js";
import { loadHeatMaps } from "./heatmaps.js";
import { Litter } from "./litter.js";
import { Life } from "./life.js";
import { Shore } from "./shore.js";
import { Scenery } from "./scenery.js";
import { Creatures } from "./creatures.js";
import { Weather } from "./weather.js";
import { mountUI } from "./ui.js";
import { Specimen } from "./specimen.js";
import { plop, crackle, hearLine } from "./sound.js";
import { Bottle, BOTTLES, find } from "./bottles.js";
import { LITE, PIXELS } from "./quality.js";
import { SLANT } from "./glsl.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.querySelector("#pool");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.autoClear = false;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd8d0);
const camera = new THREE.PerspectiveCamera(31, 1, 1, 60);
const sun = new THREE.DirectionalLight(0xffe9c6, 3.5);
sun.position.set(-SLANT[0], 1, -SLANT[1]).multiplyScalar(14); sun.castShadow = true;
sun.shadow.mapSize.setScalar(LITE ? 768 : 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 2, far: 28 });
scene.add(sun, sun.target, new THREE.HemisphereLight(0xcfeaf2, 0xffd9a6, 0.85));

const water = new Water(renderer), sand = new Sand(renderer, water); scene.add(sand.mesh);
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LITE ? 0 : 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
const surface = new Surface(water, target), shore = new Shore(surface), weather = new Weather(surface, water);

let globe = null, scale = 1; // drops if frames run long
const look = new THREE.Vector3(0, -1.6, 0), home = new THREE.Vector3(0, 11.4, 8.4);
function resize() {
  const w = innerWidth, h = innerHeight, a = w / h, d = Math.min(devicePixelRatio, 1.5, Math.sqrt(PIXELS / (w * h))) * scale;
  renderer.setPixelRatio(d); renderer.setSize(w, h, false); target.setSize(Math.round(w * d), Math.round(h * d));
  camera.aspect = a; camera.fov = a < 1 ? 47 : 31; look.z = a < 1 ? 2.1 : 0; camera.updateProjectionMatrix();
  surface.u.uTall.value = w <= 820 ? 1 : 0;
  if (globe) { globe.pos.set(a < 1 ? 1.25 : -1.9, 0, a < 1 ? -0.05 : -0.35); globe.r = a < 1 ? 0.7 : 0.95; }
  camera.position.copy(home); camera.lookAt(look); camera.updateMatrixWorld(); shore.fit(camera);
  sand.place(a < 1 ? 0 : -1.5, a < 1 ? 1.1 : 1.7, a < 1 ? 4.7 : 8.6);
}
addEventListener("resize", resize); resize();

const specimen = new Specimen(); globe = new Globe(water, ALL, MAIN); resize();

// Each coast is its own pool. They are built when first visited, then kept.
const pools = {}; let pool = null, reef, life, litter, bottle, scenery, creatures;
const prepare = (i) => (pools[i] ??= (async () => {
  tidy(i); const coast = ALL[i], reef = await loadReef(coast, water), life = new Life(water, coast), litter = coast.litter ? new Litter(water) : null, bottle = BOTTLES[coast.id] ? new Bottle(water, coast.id) : null, scenery = new Scenery(water, coast), creatures = new Creatures(water, coast), group = new THREE.Group();
  group.add(reef.group, life.group, scenery.group, creatures.group); if (bottle) group.add(bottle.group); if (litter) group.add(litter.group);
  return { i, coast, reef, life, litter, bottle, scenery, creatures, group };
})());
// Keep the last eight pools ready and let go of older ones, so a long trip doesn't fill the graphics memory.
async function tidy(next) { const old = Object.keys(pools).map(Number).filter((k) => k !== next && k !== pool?.i && k !== going?.i); for (const k of old.slice(0, Math.max(0, old.length - 7))) { const p = pools[k]; delete pools[k]; (await p).group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); o.dispose?.(); }); } }
const litterFor = (year) => Math.max(1, Math.round((plasticIn(year).mean / plasticIn(2019).mean) * 15));
function enter(p) {
  pool = p; ({ reef, life, litter, bottle, scenery, creatures } = p); bottle?.set(year, true); hear(p.coast, year); scene.add(p.group); const w = p.coast.water, i = p.i; globe.world = false; globe.zoom = 0; paintWater(w);
  const y = p.coast.data.years.find((o) => o.year === year); sand.tone(p.coast.sandTone); sand.write(p.coast.sand); weather.enter(p.coast); reef.set(year, y.dhw, true); litter?.show(litterFor(year), true); shore.enter(p.coast, year); shore.pick(globe.topic, year);
  globe.active = i; globe.face(i, true); ui.coast(p.coast, year); warm = warmth(year); settle(year); harm = surface.u.uLoss.value = trouble(year, 1); tick = 0; mode = "pool"; history.replaceState(null, "", "#" + p.coast.id);
}
// How loud the reef crackles: the share of its corals that are alive and in colour this year.
const hear = (coast, y) => (ahead ? crackle(hasReef(coast) ? SURVIVE : 0, 0) : coast.reefless ? crackle(0, 0) : crackle(alive(coast, 1985), alive(coast, y)));
function alive(coast, y) { const d = coast.data.years.find((o) => o.year === y).dhw, all = coast.plants.map(([kind], i) => [kind, i]).filter(([k]) => !["starfish", "clamshell", "lobster"].includes(k)); return !all.length ? 1 : all.reduce((sum, [k, i]) => { const l = coast.look(y, d, k, i); return sum + (1 - l.dead) * (1 - 0.8 * l.bleach); }, 0) / all.length; }
// How much trouble the pool is in, from 0 to 1: white or dead corals, and litter nobody has picked up. It takes the colour out of the water and thins the fish.
const trouble = (y, left) => Math.min(1, (1 - alive(pool.coast, y)) * 0.9 + (pool.litter ? (litterFor(y) / 15) * left * 0.5 : 0));
let harm = 0; const fishFor = (y) => Math.ceil(life.n * (1 - 0.75 * (1 - alive(pool.coast, y))));
function settle(y) { if (ahead) return settleAhead(); if (life.n) life.set(fishFor(1985), fishFor(y)); if (litter) litter.first = litterFor(1985); surface.u.uThen.value.x = warmth(1985); surface.u.uThen.value.y = trouble(1985, 1); }
// Two futures, one each side of the line. How the water looks is ours; the corals left and the sea's height come from ahead.js.
let ahead = 0, gone = 0; // the year being looked at, or 0 for the present, and how much trouble the right side is in
const hotter = (v) => THREE.MathUtils.clamp((v - 1.1) / 2, 0, 0.8);
function settleAhead() {
  const c = pool.coast, reefy = hasReef(c), w = WARMING[ahead], fish = (left) => Math.ceil(life.n * (1 - 0.75 * (1 - left)));
  if (life.n) life.set(reefy ? fish(SURVIVE) : life.n, reefy ? fish(0) : life.n); if (litter) { litter.first = litterFor(2026); litter.show(litterFor(2026)); }
  surface.u.uThen.value.x = hotter(w.act); warm = hotter(w.path); surface.u.uThen.value.y = reefy ? 0.15 : 0.05; gone = reefy ? 1 : 0.3;
}
function future(y) {
  ahead = y; if (mode !== "pool") { globe.topic = y ? "sea" : ui.topicId(); if (y) ALL.forEach((c, i) => (globe.heat[i] = THREE.MathUtils.clamp((riseIn(c, y)?.[1] ?? 0) * 1.1, 0, 1))); else mark(year); return; }
  if (y) { compare.start(); sand.write(""); reef.ahead(lookAhead(pool.coast, true), lookAhead(pool.coast, false)); shore.future(y, year); hear(pool.coast, year); settle(year); }
  else { compare.stop(); reef.present(); shore.future(0, year); showYear(year); }
}
// How warm the water looks: coral heat, or the air record when that is the topic.
const warmth = (y) => (globe.topic === "air" ? THREE.MathUtils.clamp((warmer(pool.coast, y) ?? 0) / 2.4, 0, 0.8) : Math.min((pool.coast.data.years.find((o) => o.year === y).dhw ?? 0) / 14, 1));
function paintWater(w) { for (const u of [surface.u, globe.u]) u.uDeep.value.set(...w.deep); surface.u.uAbsorb.value.set(...w.absorb); surface.u.uCloud.value = w.cloud; }
// The opening: the whole world, out on open water.
function world(zoom = 0) {
  if (pool) scene.remove(pool.group); pool = reef = life = litter = bottle = scenery = creatures = null; crackle(0, 0); ahead = 0; harm = surface.u.uLoss.value = 0; compare.stop(true); shore.leave(); weather.leave(); paintWater({ deep: [0, 0.3, 0.6], absorb: [0.34, 0.07, 0.01], cloud: 0.12 }); sand.write(""); warm = 0;
  globe.world = true; globe.zoom = zoom; globe.active = -1; mode = "world"; ui.world(); mark(year); tick = 0; history.replaceState(null, "", location.pathname + location.search);
}
function mark(y) { globe.setYear(y); globe.specks = plasticIn(y).mean * 10; ALL.forEach((c, i) => (globe.heat[i] = pinFor(topic(globe.topic), c, y).size)); }
// Going in: the globe swells until the coast fills the view, then the tide covers the change. Coming out is the same in reverse.
let year = 1985, mode = "world", wash = 0, going = null;
async function dive(i) {
  if (mode !== "world" || going) return; ui.leaveOpening(); const go = (going = { i, from: globe.zoom, t: 0, ready: null }); ui.stop(); globe.active = i; globe.face(i); plop(1.8); document.body.classList.add("going");
  const p = await prepare(i); scene.add(p.group); await renderer.compileAsync(scene, camera).catch(() => {}); if (pool !== p) scene.remove(p.group); go.ready = p;
}
function rise() { if (mode !== "pool" || going || specimen.kind) return; going = { out: true }; ui.stop(); ui.compare(false); plop(2); document.body.classList.add("going"); }
let warm = 0, down = null, tick = 0, hover = -1;
const ui = mountUI({
  coasts: ALL, main: MAIN, onSwim(on) { shore.swim(on); if (on && mode === "world") ui.say("Now pick a coast.", "The water will glow wherever it moves."); }, onTopic(id) { globe.topic = id; mark(year); shore.pick(id, year); if (pool) { warm = warmth(year); if (mode === "pool") settle(year); } }, onCompare(on) { if (on) compare.start(); else compare.stop(); sand.write(on ? "" : String(year)); }, onAhead: future, onClose: putBack, onHome: rise, onPick: dive, onPoint: (i) => { if (mode === "world" && !going) { globe.face(i); prepare(i); } },
  onYear(y) {
    year = y; mark(y); if (mode === "pool") showYear(y);
  },
});
function showYear(y) {
    const d = pool.coast.data.years.find((o) => o.year === y).dhw;
    sand.write(compare.on ? "" : String(y)); hear(pool.coast, y); if (bottle?.set(y) && bottle.up < 0.1) for (let i = 0; i < 4; i++) water.drop(2.7 + Math.random() * 0.6, 1.3, 0.8, 0.1); reef.set(y, d, still); litter?.show(litterFor(y)); shore.set(y); warm = warmth(y); settle(y);
}
const mouse = new THREE.Vector2(), par = new THREE.Vector2(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), prev = new THREE.Vector3();
hit.set(99, 0, 99);
const ball = new THREE.Sphere(), at = new THREE.Vector3();
const under = () => !reef ? null : reef.picks.map((p) => ({ p, d: ray.ray.intersectSphere(ball.set(p.centre, p.radius), at)?.distanceTo(ray.ray.origin) ?? Infinity })).filter((o) => o.d < Infinity).sort((a, b) => a.d - b.d)[0]?.p;
addEventListener("pointermove", (e) => {
  if (specimen.kind) return specimen.drag(e);
  if (mode === "world") { mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); if (fingers.size === 2) return pinch(e); hover = pinAt(e); canvas.classList.toggle("over", hover >= 0); return going ? null : globe.drag(e); }
  mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  ray.setFromCamera(mouse, camera);
  if (ray.ray.intersectPlane(plane, hit)) { const v = Math.min(hit.distanceTo(prev), 1); if (v > 0.04) { water.drop(hit.x, hit.z, 0.42, -0.012 - v * 0.035); prev.copy(hit); } }
  canvas.classList.toggle("over", !going && !!(globe.hit(ray.ray) || bottle?.hit(ray.ray) || litter?.find(ray.ray) || creatures?.find(ray.ray) || under()));
});
const aim = (e) => { mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); ray.setFromCamera(mouse, camera); ray.ray.intersectPlane(plane, hit); };
canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; if (specimen.kind) return specimen.grab(e); if (mode === "world") { fingers.set(e.pointerId, e); return going ? null : globe.grab(e); } aim(e); water.drop(hit.x, hit.z, 0.6, -0.12); plop(1.3); });
for (const k of ["pointerup", "pointercancel"]) addEventListener(k, (e) => { fingers.delete(e.pointerId); span = 0; globe.release(); });
// Two fingers or the wheel: closer to the globe, and past a point, into the nearest coast. In a pool, wheel back out.
const fingers = new Map(); let span = 0, back = 0, lastWheel = 0;
function closer(by) { if (mode === "world" && !going) { globe.toZoom = THREE.MathUtils.clamp(globe.toZoom + by, 0, 1); if (globe.toZoom > 0.5) dive(globe.nearest()); } }
function pinch(e) { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, e); const [a, b] = [...fingers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (span) closer((d - span) * 0.003); span = d; }
canvas.addEventListener("wheel", (e) => {
  e.preventDefault(); if (going || specimen.kind) return; const d = THREE.MathUtils.clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120); if (mode === "world") return closer(-d * 0.0011);
  if (e.timeStamp - lastWheel > 400) back = 0; lastWheel = e.timeStamp; back = Math.max(0, back + d); if (back > 300) { back = 0; rise(); }
}, { passive: false });
canvas.addEventListener("pointerup", (e) => {
  if (specimen.kind) return specimen.release();
  if (!down || going || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
  if (mode === "world") { const i = pinAt(e); if (i >= 0) dive(i); return; }
  aim(e); if (globe.hit(ray.ray)) return rise(); if (bottle?.hit(ray.ray)) { plop(1.5); return ui.bottle(bottle.id, find(bottle.id)); }
  const trash = litter?.find(ray.ray); if (trash) return pickUp(trash);
  const animal = creatures?.find(ray.ray); if (animal) { ui.stop(); plop(1.1); for (let i = 0; i < 3; i++) water.drop(hit.x + (Math.random() - 0.5) * 0.6, hit.z + (Math.random() - 0.5) * 0.6, 0.7, -0.08); return ui.meet(animal.fact); }
  const p = under(); if (p) lift(p);
});
const pinAt = (e) => { // the name under the pointer, or else the closest dot
  let best = -1, far = 24; globe.labels.forEach((l, i) => { if (l.front <= 0.1) return; const dx = e.clientX - l.x, dy = e.clientY - (l.at ?? l.y), name = l.width && Math.abs(dy) < 15 && dx > 12 && dx < l.width, d = name ? 3 : Math.hypot(dx, e.clientY - l.y); if (d < far) { far = d; best = i; } }); return best;
};
function pickUp(item) {
  const { picked, left } = litter.take(item); plop(0.9); for (let i = 0; i < 3; i++) water.drop(item.centre.x, item.centre.z, 0.7, 0.1); ui.stop();
  ui.found(piece(item.what), picked, left);
}
function lift(p) { ui.compare(false); compare.stop(true);
  for (let i = 0; i < 5; i++) water.drop(p.centre.x + (Math.random() - 0.5), p.centre.z + (Math.random() - 0.5), 0.9, 0.12); plop(1.7);
  specimen.lift(p, reef); ui.card(p.kind);
}
function putBack() {
  const p = specimen.pick; if (!p) return; specimen.back(reef); ui.card(null);
  for (let i = 0; i < 6; i++) water.drop(p.centre.x + (Math.random() - 0.5) * 0.8, p.centre.z + (Math.random() - 0.5) * 0.8, 1.0, -0.16); plop(2);
}

await document.fonts.load('500 100px "Newsreader Variable"', "Low Tide 0123456789");
await globe.ready; loadHeatMaps();
const first = ALL.findIndex((c) => "#" + c.id === location.hash); if (first >= 0) { const p = await prepare(first); year = 2026; enter(p); } else world();
// Keep it smooth on small graphics chips: trade a little sharpness for speed when frames run long.
let spent = 0;
const times = []; let tried = null, rest = 0, calm = 0, hold = 5000, raised = false; // the last drop in resolution, and when to look again
const setScale = (v) => { scale = v; const n = LITE ? 0 : v < 0.75 ? 2 : 4; if (target.samples !== n) { target.samples = n; target.dispose(); } resize(); };
function adapt(ms) { // judge by the typical frame, so one hitch while loading doesn't count
  if (performance.now() < rest) return; spent += ms; times.push(ms); if (times.length < 12 || spent < 1000) return; const typical = times.sort((a, b) => a - b)[times.length >> 1]; spent = times.length = 0;
  if (tried && typical > tried.typical * 0.9) { setScale(tried.scale); tried = null; rest = performance.now() + 30000; return; } // no help: something else is holding the page back, so stay sharp
  if (typical < 20 && scale < 1) { if (performance.now() - calm > hold) { calm = performance.now(); raised = true; tried = null; setScale(Math.min(1, scale * 1.3)); return; } } else calm = performance.now(); // quick again: take some sharpness back
  if (raised && typical > 23) { hold = Math.min(hold * 3, 3e5); raised = false; } // that was too much, so wait longer before the next try
  tried = null; if (typical > 23 && scale > 0.5) { tried = { scale, typical }; setScale(Math.max(0.5, scale * Math.max(0.6, Math.sqrt(19 / typical)))); }
}
const clock = new THREE.Timer(); let stepT = performance.now();
let lastFrame = -Infinity; const side = new THREE.Vector3();
function frame(now) {
  if (now - lastFrame < 13) return; // about 60 frames a second is plenty, and it saves battery on fast screens
  lastFrame = now;
  clock.update(now); const raw = clock.getDelta(), dt = THREE.MathUtils.clamp(raw, 0, 0.1), t = 20 + clock.getElapsed() * (still ? 0.25 : 1);
  par.lerp(still ? par : mouse, 1 - Math.exp(-dt * 2)); camera.position.set(home.x + par.x * 0.5, home.y, home.z - par.y * 0.3); camera.lookAt(look); camera.updateMatrixWorld();
  if (document.visibilityState === "visible" && dt > 0) adapt(raw * 1000); sand.update(dt, still); reef?.update(dt, t); life?.update(dt, t, hit); scenery?.update(dt, t, hit); creatures?.update(still ? dt * 0.35 : dt, t, hit); weather.update(dt, t, still); scenery?.group.getObjectByName("boat")?.traverse((o) => (o.castShadow = o.isMesh && surface.u.uShore.value.x < 0.1)); // once stranded, its shadow lies on the sand, not in the water
 bottle?.update(dt, t, innerWidth <= 820); if (litter?.update(dt, t)) ui.back(pool.coast.more);
  globe.update(dt, t, still); shore.update(dt); tide(dt); compare.update(dt); hearLine(compare.p); surface.u.uSplit.value = compare.p; SPLIT.value = compare.p * target.width;
  if (pool && !globe.world) { harm = ahead ? gone : trouble(year, litter ? litter.left() : 1); if (life.n) life.split = compare.p > 0; litter?.shade((c) => compare.p > 0 && side.copy(c).project(camera).x * 0.5 + 0.5 < compare.p); }
  surface.u.uLoss.value += (harm - surface.u.uLoss.value) * (1 - Math.exp(-dt * 2)); water.update(t, THREE.MathUtils.clamp(Math.round(dt * 60), 1, 3));
  specimen.update(dt); surface.u.uWarm.value += (warm - surface.u.uWarm.value) * (1 - Math.exp(-dt * 2)); surface.u.uDim.value = Math.max(specimen.amount, globe.world ? 1 : 0);
  renderer.shadowMap.needsUpdate = tick++ % (LITE ? 12 : scale < 0.75 ? 5 : 3) === 0;
  renderer.setRenderTarget(target); renderer.setClearColor(0x9fd8d0, 1); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
  surface.render(renderer, camera, t); if (!globe.world && wash < 0.3) shore.render(renderer, camera, specimen.amount); if (globe.cover < 1) globe.render(renderer, camera, t, specimen.amount); specimen.render(renderer);
  if (globe.world) ui.fade(1 - THREE.MathUtils.smoothstep(globe.zoom, 0.12, 0.3)), ui.labels(globe.labels, going ? going.i : -1, hover);
}
const smooth = THREE.MathUtils.smoothstep;
function tide(dt) {
  const fill = still ? 4 : 0.95;
  if (going?.out) { wash = Math.min(1, wash + dt * fill); if (wash === 1) { world(0.85); going = null; document.body.classList.remove("going"); } }
  else if (going) {
    going.t += dt / (still ? 0.3 : 1.9); globe.zoom = THREE.MathUtils.lerp(going.from, 1, smooth(going.t, 0, 1)); if (going.t > 0.5) wash = Math.min(1, wash + dt * fill);
    if (wash === 1 && going.ready) { const p = going.ready; going = null; globe.toZoom = 0; enter(p); document.body.classList.remove("going"); }
  } else { wash = Math.max(0, wash - dt * fill * 0.75); if (mode === "world") globe.zoom += (globe.toZoom - globe.zoom) * (1 - Math.exp(-dt * (wash > 0 ? 1.5 : 5))); if (Math.abs(globe.zoom - globe.toZoom) < 0.002) globe.zoom = globe.toZoom; }
  globe.cover = globe.world ? smooth(wash, 0.35, 0.95) : smooth(wash, 0.02, 0.3);
  surface.u.uWash.value = wash * wash * (3 - 2 * wash); document.body.classList.toggle("washing", wash > 0.45 && !!going);
}
 renderer.shadowMap.autoUpdate = false;
frame(performance.now());
document.body.classList.add("ready"); setTimeout(() => document.querySelector("#veil").remove(), 2200); if (mode === "world") ui.open();
if (LITE) { const hint = document.querySelector("#hint"); hint.hidden = false; document.querySelector("#hint-close").onclick = () => (hint.hidden = true); }
 renderer.setAnimationLoop(frame);
if (import.meta.env.DEV) Object.assign(window, { __lt: { shore, compare, step: (n = 1) => { stepT = Math.max(stepT, performance.now(), lastFrame); for (let i = 0; i < n; i++) frame((stepT += 16.7)); }, renderer, scene, camera, water, sand, get reef() { return reef; }, get life() { return life; }, get creatures() { return creatures; }, get scenery() { return scenery; }, weather, get litter() { return litter; }, get bottle() { return bottle; }, get pool() { return pool; }, globe, dive, rise, closer, pickUp, get mode() { return mode; }, get going() { return going; }, specimen, ui, lift, surface, sun, THREE } });
