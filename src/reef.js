import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { LITE } from "./quality.js";
import { DEPTH } from "./glsl.js";
import { underwater } from "./water.js";
import { grown } from "./roots.js";

// How each scan sits: rotate so it grows upward, cut off its museum stand, and sink its base into the sand.
// live = [shadowed colour, main colour], tip = growing edge, up = where the paler tips are, cav = how the texture marks hollows.
const MANGROVE = { turn: [0, 0, 0], base: 0, live: ["#ffffff", "#ffffff"], tip: "#cdbf95", up: "smoothstep(.02,.2,vO.y)", tips: 0, gain: 1.25, own: "mix(vec3(1.7,1.55,1.3),vec3(.9,1.2,.5),smoothstep(.42,.7,pat)*.75)*(.75+.7*up)", round: 0.4, grown: true };
const KINDS = {
  elkhorn: { turn: [-Math.PI / 2, 0, 0], cut: ["z", -0.215], base: 0.2, live: ["#b8641c", "#f0a947"], tip: "#ffe9b8", up: "smoothstep(.22,.5,max(length(vO.xy)*1.05,vO.z))", tips: 0.62 },
  staghorn: { turn: [Math.PI, 0, 0], base: 0.14, live: ["#cf8427", "#ffc566"], tip: "#fff3d2", up: "smoothstep(.05,.52,length(vO*vec3(1.,1.3,1.)))", tips: 0.62 },
  brain: { turn: [0, 0, 0], base: 0.21, live: ["#4d9a52", "#dcb45c"], tip: "#d9bb6c", up: ".35", tips: 0, cav: [0.16, 0.42], round: 0.46 },
  needle: { turn: [0, 0, 0], cut: ["y", -0.3], base: 0.26, live: ["#ee4a74", "#ffa0a4"], tip: "#fff0e2", up: "smoothstep(.16,.62,length(vO+vec3(0.,.22,0.)))", tips: 0.75, gain: 2.1, cav: [0.02, 0.28] },
  hood: { turn: [0, 0, 0], cut: ["y", -0.165], base: 0.12, live: ["#e0248c", "#ff78bd"], tip: "#ffd9ec", up: "smoothstep(.18,.56,length(vO+vec3(0.,.12,0.)))", tips: 0.5, gain: 1.45 },
  galaxy: { turn: [0, 0, 0], cut: ["y", -0.095], base: 0.06, live: ["#2f7d4d", "#9fd45c"], tip: "#f2ffc4", up: "smoothstep(.05,.42,vO.y+.1)*smoothstep(.2,.5,lum)", tips: 0.7, gain: 1.3 },
  table: { turn: [0.28, 0, 0], cut: ["y", -0.172], base: 0.15, live: ["#2c1f6e", "#9a7fe0"], tip: "#dfe6ff", up: "smoothstep(.3,.6,length(vO.xz)*.8+vO.y*.55)*smoothstep(.22,.5,lum)", tips: 0.75, gain: 1.35, cav: [0.12, 0.5] },
  honeycomb: { turn: [0, 0, 0], base: 0.27, live: ["#7a3f14", "#f0b347"], tip: "#ffe7a6", up: "smoothstep(.25,.6,lum)", tips: 0.5, gain: 1.25, cav: [0.06, 0.45], round: 0.46 },
  starfish: { turn: [0, 0, 0], base: 0.055, live: ["#0a3fd0", "#2f86ff"], tip: "#7cc0ff", up: ".3", tips: 0.2, gain: 1.5, cav: [0.05, 0.5], round: 0.44 },
  clamshell: { turn: [0, 0, 0], base: 0.2, live: ["#ffffff", "#ffffff"], tip: "#fff4e6", up: ".2", tips: 0, gain: 1.5, own: true, round: 0.44 },
  cauliflower: { turn: [0, 0, 0], base: 0.2, live: ["#23603f", "#b9cf4e"], tip: "#f6ffd0", up: "smoothstep(.2,.55,length(vO+vec3(0.,.15,0.)))", tips: 0.6, gain: 1.3 },
  suncoral: { turn: [0, 0, 0], base: 0.2, live: ["#b8300a", "#ff8a1c"], tip: "#ffd75e", up: "smoothstep(.2,.5,length(vO+vec3(0.,.1,0.)))*smoothstep(.15,.5,lum)", tips: 0.7, gain: 1.45, cav: [0.04, 0.45], round: 0.46 },
  lobster: { turn: [0, 0, 0], base: 0.14, live: ["#ffffff", "#ffffff"], tip: "#ff9a50", up: ".2", tips: 0, gain: 1, own: "vec3(1.15,.5,.25)", round: 0.46 },
  oyster: { turn: [-Math.PI / 2, 0, 0], cut: ["z", 0], base: 0.0, tilt: 0.55, live: ["#2e2f22", "#93896a"], tip: "#b9b08c", up: ".3", tips: 0.3, gain: 1.15, cav: [0.08, 0.6] },
  oysterteeth: { turn: [Math.PI / 2, 0, 0], base: 0.2, live: ["#ffffff", "#ffffff"], tip: "#fff4e6", up: ".2", tips: 0, gain: 1.5, own: true, round: 0.46 },
  oysterpipe: { turn: [-Math.PI / 2, 0, 0], base: 0.09, live: ["#ffffff", "#ffffff"], tip: "#fff4e6", up: ".2", tips: 0, gain: 1.6, own: true, round: 0.46 },
  oysterpipe2: { turn: [0, 0, 0], base: 0.15, live: ["#ffffff", "#ffffff"], tip: "#fff4e6", up: ".2", tips: 0, gain: 1.6, own: true, round: 0.46 },
  bluecrab: { turn: [0, 0, 0], base: 0.1, live: ["#ffffff", "#ffffff"], tip: "#9fd0ff", up: ".2", tips: 0, gain: 1, own: true, round: 0.46, paint: crabPaint },
  roots: MANGROVE, roots2: MANGROVE, root: { ...MANGROVE, base: 0.28, round: 0.36 },
  mushroom: { turn: [0, 0, 0], base: 0.13, live: ["#7d4a2c", "#d99a5b"], tip: "#f1cfa0", up: ".3", tips: 0.3, gain: 1.25, cav: [0.05, 0.4], round: 0.48 },
};

// The crab scan is a bare shape. A male: olive shell, blue legs and claws, red claw tips. The claws reach towards +z, and their tips curl in to the middle.
function crabPaint(x, y, z) {
  const s = THREE.MathUtils.smoothstep, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), out = Math.abs(x);
  let c = mix([0.16, 0.19, 0.1], [0.07, 0.22, 0.42], s(Math.hypot(x * 0.8, z - 0.02), 0.2, 0.32)); // shell, then legs
  c = mix(c, [0.05, 0.24, 0.62], s(z, 0.17, 0.24)); c = mix(c, [0.72, 0.12, 0.05], s(z, 0.22, 0.28) * s(0.17 - out, 0, 0.07)); // claws and tips
  return mix(c, [0.62, 0.64, 0.58], s(-y, 0.02, 0.06) * 0.75); // pale underneath
}

function coralMaterial(src, kind, water) {
  const k = KINDS[kind], mat = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, aoMap: src.aoMap, roughness: 0.78, metalness: 0, vertexColors: !!KINDS[kind].paint });
  const [c0, c1] = k.cav ?? [0.05, 0.5], col = (h) => ({ value: new THREE.Color(h) });
  return underwater(mat, water, (s) => {
    Object.assign(s.uniforms, { uA: col(k.live[0]), uB: col(k.live[1]), uTip: col(k.tip) });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aState,aThen; varying vec2 vState,vThen;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvState=aState; vThen=aThen;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vState,vThen; uniform vec3 uA,uB,uTip;")
      .replace("#include <map_fragment>", `
        vec3 scan=texture2D(map,vMapUv).rgb; float lum=dot(scan,vec3(.3,.6,.1));
        float up=${k.up}; float cav=smoothstep(${c0.toFixed(3)},${c1.toFixed(3)},lum);
        float pat=noise3(vW*1.5)*.6+noise3(vW*5.)*.4;
        vec3 live=mix(uA,uB,clamp(cav*.75+(pat-.5)*.7,0.,1.)); live=mix(live,uTip,up*up*${k.tips.toFixed(2)}); live*=(.8+.5*cav)*${(k.gain ?? 1).toFixed(2)};${k.own ? ` live=scan*${k.own === true ? k.gain.toFixed(2) : k.own};` : ""}
        vec3 bone=mix(vec3(.80,.78,.72),vec3(1.06,1.05,1.0),smoothstep(.05,.45,lum))*(.92+.3*smoothstep(.03,.4,lum))*${Math.min(1.35, k.gain ?? 1).toFixed(2)};
        vec3 turf=mix(vec3(.22,.21,.13),vec3(.45,.40,.27),clamp(pat*1.1+lum*.5-.15,0.,1.))*(.6+.5*cav);
        vec2 st=gl_FragCoord.x<uSplit?vThen:vState; float b=smoothstep(-.18,.18,st.x*1.36-.18-(pat*.75+(1.-up)*.25));
        float dd=smoothstep(-.2,.2,st.y*1.4-.2-pat);
        diffuseColor.rgb*=mix(mix(live,bone,b),turf,dd);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2); totalEmissiveRadiance+=mix(uTip*vec3(1.,.8,.55),vec3(.8,.95,1.),b)*rim*.14*(1.-dd); }`);
  }, kind);
}

// Some scans include their museum stand: drop every triangle below the coral's foot.
function cutStand(geometry, axis, at) {
  const p = geometry.attributes.position, get = axis === "y" ? (i) => p.getY(i) : (i) => p.getZ(i), idx = geometry.index.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) if (get(idx[i]) > at && get(idx[i + 1]) > at && get(idx[i + 2]) > at) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  geometry.setIndex(keep);
}

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath("./draco/"));
const scans = {}, pending = {};
const loadScan = (file) => (pending[file] ??= (KINDS[file.replace("-far", "")].grown ? grown(file.replace("-far", "")) : loader.loadAsync(`./models/${file}.glb`).then((gltf) => { let mesh; gltf.scene.traverse((o) => o.isMesh && (mesh = o)); return mesh; })).then((mesh) => {
  const kind = file.replace("-far", ""), paint = KINDS[kind].paint;
  if (paint) {
    const p = mesh.geometry.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(paint(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
    mesh.geometry.setAttribute("color", new THREE.BufferAttribute(c, 3)); mesh.material.map = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); mesh.material.map.needsUpdate = true;
  }
  for (const t of [mesh.material.map, mesh.material.normalMap, mesh.material.aoMap]) if (t) t.anisotropy = 4;
  if (KINDS[kind].cut) cutStand(mesh.geometry, ...KINDS[kind].cut);
  scans[file] = { geometry: mesh.geometry, material: mesh.material }; if (LITE) scans[kind] = scans[file];
}));

export async function loadReef(coast, water) {
  const kinds = [...new Set(coast.plants.map((p) => p[0]))], group = new THREE.Group(), picks = [], states = [], lefts = [];
  const close = (k) => coast.plants.some((p) => p[0] === k && p[5]);
  await Promise.all(kinds.flatMap((k) => (LITE || !close(k) ? [k + "-far"] : [k, k + "-far"]).map(loadScan)));
  if (!LITE) for (const k of kinds) if (!close(k)) loadScan(k); // the sharp version is only needed if someone lifts it out
  for (const kind of kinds) for (const near of LITE ? [false] : [true, false]) {
    const list = coast.plants.map((p, id) => [...p.slice(0, 6), id, p[6] ?? 0]).filter((p) => p[0] === kind && (LITE || p[5] === near)); if (!list.length) continue;
    const scan = scans[kind + (near ? "" : "-far")], k = KINDS[kind], geometry = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(scan.geometry.attributes)) geometry.setAttribute(name, a);
    geometry.setIndex(scan.geometry.index); const state = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2); geometry.setAttribute("aState", state);
    const first = coast.data.years[0], then = new Float32Array(list.length * 2); list.forEach((p, i) => { const l = coast.look(first.year, first.dhw, kind, p[6]); then.set([l.bleach, l.dead], i * 2); }); const was = new THREE.InstancedBufferAttribute(then, 2); geometry.setAttribute("aThen", was);
    const mesh = new THREE.InstancedMesh(geometry, coralMaterial(scan.material, kind, water), list.length);
    const m = new THREE.Matrix4(), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(...k.turn)), lean = new THREE.Quaternion();
    list.forEach(([, x, z, size, spin, , id, rise], i) => {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin).multiply(lean.setFromEuler(new THREE.Euler(Math.sin(id * 5.1) * (k.tilt ?? 0), 0, Math.cos(id * 3.7) * (k.tilt ?? 0)))).multiply(turn), pos = new THREE.Vector3(x, -DEPTH + size * k.base + rise, z);
      m.compose(pos, q, new THREE.Vector3().setScalar(size)); mesh.setMatrixAt(i, m);
      picks.push({ kind, centre: pos.clone(), radius: size * (k.round ?? 0.42), mesh, index: i, matrix: m.clone() });
      states.push({ kind, id, attribute: state, at: i, bleach: 0, dead: 0 }); lefts.push({ kind, id, attribute: was, at: i, bleach: then[i * 2], dead: then[i * 2 + 1], first: { bleach: then[i * 2], dead: then[i * 2 + 1] } });
    });
    mesh.receiveShadow = true; mesh.castShadow = !near; mesh.frustumCulled = false; group.add(mesh);
    if (near) { // cast shadows from the light version: same outline, far less work
      const ghost = new THREE.InstancedMesh(scans[kind + "-far"].geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), list.length);
      ghost.instanceMatrix = mesh.instanceMatrix; ghost.castShadow = true; ghost.frustumCulled = false; group.add(ghost);
    }
  }
  const ease = (s, e) => { const a = s.attribute, x = a.getX(s.at), y = a.getY(s.at); if (Math.abs(x - s.bleach) + Math.abs(y - s.dead) < 1e-4) return; a.setXY(s.at, x + (s.bleach - x) * e, y + (s.dead - y) * e); a.needsUpdate = true; };
  return {
    group, picks, scans,
    set(year, heat, now = false) { for (const s of states) { Object.assign(s, coast.look(year, heat, s.kind, s.id)); if (now) ease(s, 1); } },
    ahead(act, path) { for (const s of states) Object.assign(s, path(s.kind, s.id)); for (const s of lefts) Object.assign(s, act(s.kind, s.id)); }, // two futures, one each side of the line
    present() { for (const s of lefts) Object.assign(s, s.first); }, // the left of the line is 1985 again
    update(dt) { const e = 1 - Math.exp(-dt * 3.2); for (const s of states) ease(s, e); for (const s of lefts) ease(s, e); },
  };
}
