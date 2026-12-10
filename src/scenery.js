import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LITE } from "./quality.js";
import { DEPTH } from "./glsl.js";
import { underwater } from "./water.js";

// What stands, grows or floats in a pool besides scans: rocks, sea stacks, ice, kelp, seagrass, reeds, stromatolites, salt and a wreck. All grown in code.
const rand = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { smoothstep: ss, lerp } = THREE.MathUtils;
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const n3 = (x, y, z) => { const i = [x, y, z].map(Math.floor), f = [x - i[0], y - i[1], z - i[2]].map((v) => v * v * (3 - 2 * v)); let s = 0; for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; s += hash(i[0] + o[0], i[1] + o[1], i[2] + o[2]) * o.reduce((p, b, j) => p * (b ? f[j] : 1 - f[j]), 1); } return s; };
const fbm = (x, y, z, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 11; a *= 0.5; } return s; };

// A lump: a fine ball pushed in and out by noise. Flat facets cut across it make it look broken rather than blown up.
function lump(seed, { rough = 0.35, cuts = 7, flat = 0, tall = 1, detail = LITE ? 12 : 34 } = {}) {
  const ball = new THREE.IcosahedronGeometry(1, detail); ball.deleteAttribute("uv"); ball.deleteAttribute("normal"); const g = mergeVertices(ball, 1e-5), p = g.attributes.position, r = rand(seed), v = new THREE.Vector3();
  const planes = Array.from({ length: cuts }, () => [new THREE.Vector3(r() * 2 - 1, r() * 1.4 - 0.5, r() * 2 - 1).normalize(), 0.62 + r() * 0.3]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + rough * (fbm(v.x * 1.6 + seed, v.y * 1.6, v.z * 1.6) - 0.5) * 2; v.multiplyScalar(k); for (const [n, d] of planes) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o * 0.88); } v.multiplyScalar(1 + (fbm(v.x * 7, v.y * 7 + seed, v.z * 7) - 0.5) * 0.12); if (flat) v.y = Math.min(v.y, flat + (v.y - flat) * 0.12); v.y *= tall; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

const place = (mesh, list) => { const o = new THREE.Object3D(); list.forEach(([x, y, z, sx, sy, sz, spin, tilt = 0], i) => { o.position.set(x, y, z); o.rotation.set(tilt, spin, tilt * 0.7, "YXZ"); o.scale.set(sx, sy, sz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }); mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh; };

// Stone, salt and living crusts share one skin: two colours mixed by noise, dark in the cracks, with growth on top.
const SKINS = {
  granite: [["#4b4a47", "#a39d92"], "#6f7a44", 0.35, 5], basalt: [["#141517", "#4a4b4d"], "#3d4a2c", 0.2, 6], limestone: [["#7c776b", "#d2ccba"], "#3f5a2c", 0.5, 4],
  stromatolite: [["#3a2c20", "#8d7350"], "#2c2018", 0.75, 9], salt: [["#cfe0e2", "#ffffff"], "#ffffff", 0.2, 11], karst: [["#5f6259", "#c4c2b4"], "#2f4d1f", 1.5, 3], rust: [["#3a1a10", "#a85a2e"], "#6f6250", 0.25, 8],
};
function skin(water, name) {
  const [[a, b], top, grow, scale] = SKINS[name], col = (h) => ({ value: new THREE.Color(h) });
  return underwater(new THREE.MeshStandardMaterial({ roughness: name === "salt" ? 0.35 : 0.9 }), water, (s) => {
    Object.assign(s.uniforms, { uA: col(a), uB: col(b), uT: col(top) });
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uA,uB,uT;").replace("#include <color_fragment>", `
      float q=noise3(vW*${scale.toFixed(1)}*.5)*.55+noise3(vW*${(scale * 2.3).toFixed(1)}*.5)*.3+noise3(vW*${(scale * 6).toFixed(1)}*.5)*.15; float up=clamp(normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)).y,0.,1.);
      diffuseColor.rgb=mix(uA,uB,smoothstep(.3,.72,q)); float g=smoothstep(.52,.9,up*${grow.toFixed(2)}+noise3(vW*3.+7.)*.55); diffuseColor.rgb=mix(diffuseColor.rgb,uT*(.55+.9*noise3(vW*14.)),g); diffuseColor.rgb*=.62+.62*smoothstep(.25,.6,noise3(vW*9.+3.));`);
  }, "skin" + name);
}

const spread = (n, seed, { x = 8.8, z0 = -6.2, z1 = 2.6, keep = 2.3 } = {}) => { const r = rand(seed), out = []; for (let tries = 0; out.length < n && tries < n * 40; tries++) { const a = [(r() * 2 - 1) * x, lerp(z0, z1, r())]; if (Math.hypot(a[0] + 2.2, (a[1] - 1.9) * 1.5) < 2.9 || out.some((b) => Math.hypot(b[0] - a[0], b[1] - a[1]) < keep)) continue; out.push(a); } return out; };

function rocks(group, water, { skin: name = "granite", n = 12, size = 1, tall = 0.75, seed = 5, keep = 1.9, rise = 0 }) {
  const mat = skin(water, name), dome = name === "stromatolite", spots = spread(n, seed * 131, { keep });
  for (let k = 0; k < 3; k++) { const r = rand(seed * 77 + k * 13), mine = spots.filter((_, i) => i % 3 === k); if (!mine.length) continue; group.add(place(new THREE.InstancedMesh(lump(seed + k * 9, dome ? { rough: 0.22, cuts: 0, flat: 0.55 } : name === "salt" ? { rough: 0.6, cuts: 2 } : {}), mat, mine.length), mine.map(([x, z]) => { const s = size * (0.45 + r() * 0.75); return [x, -DEPTH + s * 0.15 * tall + rise, z, s, s * tall, s * (0.8 + r() * 0.4), r() * 6.28, dome ? 0 : (r() - 0.5) * 0.4]; }))); }
}
// Limestone towers with forest on top, standing out of the water.
function stacks(group, water, { list, skin: name = "karst" }) {
  const g = lump(31, { rough: 0.5, cuts: 5, detail: LITE ? 12 : 44 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0.1 && y > -0.1 ? 0.9 : 1; p.setX(i, p.getX(i) * k * (1 - 0.12 * y)); p.setZ(i, p.getZ(i) * k * (1 - 0.12 * y)); } g.computeVertexNormals();
  group.add(place(new THREE.InstancedMesh(g, skin(water, name), list.length), list.map(([x, z, w, h], i) => [x, -DEPTH * 0.45, z, w, h + DEPTH * 0.5, w * 0.85, i * 2.1, 0])));
}

// Plants that bend in the swell: thin blades, many at once.
function blades(water, count, { length, width, colors, sway = 0.12, above = false, key }) {
  const g = new THREE.PlaneGeometry(1, 1, 1, LITE ? 4 : 7).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - 0.85 * p.getY(i) ** 3)); const tint = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); g.setAttribute("aTint", tint);
  const time = { value: 0 }, m = underwater(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), water, (s) => {
    s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime; attribute vec4 aTint; varying vec3 vTint; varying float vUp;").replace("#include <begin_vertex>", `vec3 transformed=position*vec3(${width.toFixed(3)},${length.toFixed(3)},1.); vTint=aTint.rgb; vUp=position.y;
      { vec3 o=instanceMatrix[3].xyz; float k=position.y*position.y; float a=sin(uTime*.8+o.x*.55+o.z*.4)+.45*sin(uTime*1.7+aTint.w*6.3); transformed.z+=(aTint.w-.35)*k*${(length * 0.55).toFixed(3)}+a*k*${(sway * length).toFixed(3)}; transformed.y*=1.-.18*k; }`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTint; varying float vUp;").replace("#include <color_fragment>", "diffuseColor.rgb=vTint*(.35+.85*vUp)*(.8+.4*noise3(vW*8.));").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=vTint*.10*vUp;");
  }, "blade" + key);
  const mesh = new THREE.InstancedMesh(g, m, count); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.time = time; const c = colors.map((h) => new THREE.Color(h)), r = rand(4421); for (let i = 0; i < count; i++) { const q = c[0].clone().lerp(c[1], r()); tint.setXYZW(i, q.r, q.g, q.b, r()); } return mesh;
}
function seagrass(group, water, { n = 5200, length = 0.95, colors = ["#2c5a22", "#8fae3c"], seed = 3, patch = 0.5 }) {
  const count = Math.round(n * (LITE ? 0.25 : 1)), mesh = blades(water, count, { length, width: 0.05, colors, key: "grass" + length }), r = rand(seed * 991), o = new THREE.Object3D(); let i = 0;
  for (let tries = 0; i < count && tries < count * 14; tries++) { const x = (r() * 2 - 1) * 10.5, z = lerp(-7.8, 4.6, r()), bare = Math.hypot((x + 1.4) / 4.4, (z - 1.9) / 1.7); if (fbm(x * 0.32 + seed, 2, z * 0.32, 3) < patch * 0.85 + 0.35 * Math.max(0, 1.25 - bare)) continue; o.position.set(x, -DEPTH - 0.02, z); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(0.6 + r() * 0.7); o.updateMatrix(); mesh.setMatrixAt(i++, o.matrix); }
  mesh.count = i; group.add(mesh); return (t) => (mesh.time.value = t);
}
function reeds(group, water, { n = 1500, at = [[-8.2, -4.6, 2.6], [7.8, -4.4, 2.8], [9, 0.4, 1.4]], length = 3.4, colors = ["#5f7a2a", "#c9b65a"] }) {
  const count = Math.round(n * (LITE ? 0.3 : 1)), mesh = blades(water, count, { length, width: 0.07, colors, sway: 0.05, key: "reed" }), r = rand(611), o = new THREE.Object3D(); for (let i = 0; i < count; i++) { const [x, z, s] = at[i % at.length], a = r() * 6.28, d = Math.sqrt(r()) * s; o.position.set(x + Math.cos(a) * d * 1.3, -DEPTH, z + Math.sin(a) * d * 0.8); o.rotation.set((r() - 0.5) * 0.2, r() * 6.28, (r() - 0.5) * 0.2); o.scale.setScalar(0.75 + r() * 0.4); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); } mesh.castShadow = true; group.add(mesh); return (t) => (mesh.time.value = t);
}
// Giant kelp: each rope climbs from the sand, then streams along the surface.
function kelp(group, water, { n = 15, seed = 8, colors = ["#5b3d0c", "#c08a1e"] }) {
  const per = LITE ? 16 : 40, ropes = spread(n, seed * 57, { keep: 1.5, z0: -6.6, z1: 3 }), count = ropes.length * per, g = new THREE.PlaneGeometry(1, 1, 3, 8).translate(0, 0.5, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setX(i, x * 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, y * 0.93 + 0.05)), 0.6)); p.setZ(i, Math.sin(y * 17 + x * 4) * 0.028 * (0.3 + Math.abs(x) * 2)); p.setY(i, y * 1.15); } g.computeVertexNormals();
  const info = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4), time = { value: 0 }; g.setAttribute("aRope", info); const col = colors.map((c) => new THREE.Color(c));
  const path = `uniform float uTime; attribute vec4 aRope;
    vec3 rope(vec3 o,float s,float ph){ float climb=${(DEPTH - 0.06).toFixed(2)}, up=min(s,climb), along=max(s-climb,0.); float a=.55+.35*sin(uTime*.13+ph)+.12*sin(uTime*.5+ph*2.+s*.7); float lean=up*up*.10; vec2 d=vec2(cos(a),sin(a)*.55); return vec3(o.x+d.x*(lean+along)+sin(uTime*.6+ph+s)*.05*up,o.y+up-.02*along-.05,o.z+d.y*(lean+along)+sin(along*1.4-uTime*.8+ph)*.10*along*.5); }`;
  const body = `vec3 o=instanceMatrix[3].xyz; float s=aRope.x, ph=aRope.y; vec3 r0=rope(o,s,ph), r1=rope(o,s+.08,ph), f=normalize(r1-r0); float w=aRope.z*6.28+sin(uTime*.7+s*2.+ph)*.35; vec3 side=normalize(cross(f,vec3(.02,1.,.05))), u2=cross(side,f);
    vec3 dir=normalize(f*.55+(side*cos(w)+u2*sin(w)*step(s,${(DEPTH - 0.3).toFixed(1)})*.8)*.9+vec3(0.,-.04,0.)), wide=normalize(cross(dir,vec3(.1,1.,.2))); vec3 q=position*aRope.w; vec3 world=r0+dir*q.y+wide*q.x+vec3(0.,1.,0.)*(q.z+sin(uTime*1.1-q.y*3.+ph+s*3.)*.05*q.y); vec3 transformed=world-o;`;
  const bend = (s) => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + path).replace("#include <begin_vertex>", body); };
  const m = underwater(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.38 }), water, (s) => { bend(s); Object.assign(s.uniforms, { uA: { value: col[0] }, uB: { value: col[1] } }); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uA,uB;").replace("#include <color_fragment>", "float v=noise3(vW*3.+vO*4.); diffuseColor.rgb=mix(uA,uB,smoothstep(.25,.75,v))*(.75+.5*noise3(vec3(vO.x*60.,vO.y*9.,1.)))*(1.-.35*smoothstep(.012,.0,abs(vO.x)));").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=uB*.12;"); }, "kelp");
  const mesh = new THREE.InstancedMesh(g, m, count), r = rand(seed * 3301), o = new THREE.Object3D(); let i = 0; ropes.forEach(([x, z], k) => { const len = DEPTH + 2.2 + r() * 2.2; for (let j = 0; j < per; j++, i++) { o.position.set(x, -DEPTH, z); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); info.setXYZW(i, 0.25 + (j / per) * len, k * 1.9, r(), 0.6 + r() * 0.55); } });
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); mesh.customDepthMaterial.onBeforeCompile = bend; mesh.customDepthMaterial.customProgramCacheKey = () => "kelp"; group.add(mesh); return (t) => (time.value = t);
}

// Floating ice: bright above the waterline, blue below it, drifting and slowly turning.
function ice(group, water, { n = 12, size = 1, seed = 4, flat = 0.5, black = 0 }) {
  const mat = underwater(new THREE.MeshStandardMaterial({ roughness: 0.3 }), water, (s) => { s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `float q=noise3(vW*2.2)*.6+noise3(vO*9.)*.4, sub=smoothstep(.06,-.12,vW.y); vec3 air=mix(vec3(.42,.72,.92),vec3(.74,.90,1.),smoothstep(.22,.58,q)); // bluer than it looks, because the sun here is warm
       float band=smoothstep(.06,.0,abs(noise3(vO*1.7+4.)-.5))*.55; air=mix(air,vec3(.20,.56,.78),band); air=mix(air,vec3(.10,.10,.11),${black.toFixed(2)}*smoothstep(.56,.72,noise3(vO*vec3(3.,12.,3.)+9.))); diffuseColor.rgb=mix(air,vec3(.16,.62,.78)*(.7+.6*q),sub);`).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=mix(vec3(.10,.17,.25),vec3(.02,.20,.30),smoothstep(.05,-.2,vW.y));"); }, "ice" + black);
  const r = rand(seed * 419), spots = spread(n, seed * 83, { keep: 2.0 * size, x: 10, z0: -7, z1: 3.6 }), all = [], meshes = [0, 1, 2].map((k) => { const mine = spots.filter((_, i) => i % 3 === k), m = new THREE.InstancedMesh(lump(seed * 5 + k * 17, { rough: 0.5, cuts: 16, flat: 0.42 }), mat, Math.max(1, mine.length)); m.count = mine.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); mine.forEach(([x, z], i) => { const s = size * (0.35 + Math.pow(r(), 1.6) * 1.25); all.push({ m, i, x, z, s, h: s * flat * (0.7 + r() * 0.7), a: r() * 6.28, ph: r() * 20 }); }); return m; });
  const o = new THREE.Object3D(); return (t, dt, cursor) => { for (const b of all) { const dx = b.x - cursor.x, dz = b.z - cursor.z, d = Math.hypot(dx, dz); if (d < b.s + 0.7 && d > 0.01) { b.x += (dx / d) * dt * 0.5; b.z += (dz / d) * dt * 0.5; } b.x += dt * (0.05 + 0.03 * Math.sin(b.ph)); b.z += Math.sin(t * 0.05 + b.ph) * dt * 0.03; if (b.x > 12.5) b.x = -12.5; b.a += dt * 0.02 * Math.sin(b.ph * 3); for (const c of all) if (c !== b) { const ex = b.x - c.x, ez = b.z - c.z, e = Math.hypot(ex, ez), min = (b.s + c.s) * 0.92; if (e < min && e > 0.01) { const push = (min - e) * 0.5 * Math.min(1, dt * 3); b.x += (ex / e) * push; b.z += (ez / e) * push; c.x -= (ex / e) * push; c.z -= (ez / e) * push; } }
    o.position.set(b.x, b.h * 0.02 - b.h * 0.18 + Math.sin(t * 0.8 + b.ph) * 0.025, b.z); o.rotation.set(Math.sin(t * 0.6 + b.ph) * 0.03, b.a, Math.cos(t * 0.5 + b.ph) * 0.03); o.scale.set(b.s, b.h, b.s * 0.86); o.updateMatrix(); b.m.setMatrixAt(b.i, o.matrix); } for (const m of meshes) m.instanceMatrix.needsUpdate = true; };
}

// A fishing boat that floats until the shore passes it, then lies stranded on the sand, ribs showing.
function wreck(group, water, { at = [3.6, -0.75], spin = 1.05, size = 5.4 }) {
  const g = new THREE.BufferGeometry(), pos = [], idx = [], U = 60, V = 18; for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) { const u = i / U, v = (j / V) * 2 - 1, beam = 0.17 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)), 0.7) * (1 - 0.25 * u), a = v * 1.45; pos.push(Math.sin(a) * beam * (1.05 - 0.1 * Math.cos(a)), 0.2 - Math.cos(a) * 0.17 * (1 - 0.3 * u ** 4) + 0.1 * u ** 3, 0.5 - u); }
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, hole = fbm(i * 0.16, j * 0.3, 3, 3); if (hole > 0.62) continue; idx.push(a, a + V + 1, a + 1, a + 1, a + V + 1, a + V + 2); } g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mat = skin(water, "rust"); mat.side = THREE.DoubleSide; const boat = new THREE.Group(); boat.name = "boat"; boat.add(new THREE.Mesh(g, mat)); for (let k = 0; k < 11; k++) { const u = 0.1 + k * 0.078, beam = 0.17 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)), 0.7) * (1 - 0.25 * u), rib = new THREE.Mesh(new THREE.TorusGeometry(beam * 0.97, 0.006, 6, 24, Math.PI), mat); rib.rotation.z = Math.PI; rib.position.set(0, 0.2, 0.5 - u); boat.add(rib); }
  const house = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.17, 4, 4, 4), mat); house.position.set(0, 0.24, -0.2); boat.add(house); boat.position.set(at[0], -0.22, at[1]); boat.rotation.set(0.04, spin, 0.2); boat.scale.setScalar(size); boat.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); group.add(boat);
}

// Mooring posts, as in Venice: oak trunks in threes, leaning on each other, dark and weedy below the tide.
function posts(group, water, { at = [[5.6, -2.6], [7.6, 0.2], [-6.8, -3.6], [1.6, -5.6], [-9.2, 0.4]] }) {
  const g = new THREE.CylinderGeometry(0.12, 0.17, 1, 14, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (n3(p.getX(i) * 14, p.getY(i) * 5, p.getZ(i) * 14) - 0.5) * 0.34; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
  const mat = underwater(new THREE.MeshStandardMaterial({ roughness: 0.9 }), water, (s) => { s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "float q=noise3(vec3(vW.x*22.,vW.y*2.2,vW.z*22.)); vec3 wood=mix(vec3(.16,.10,.06),vec3(.48,.36,.24),q); float wet=smoothstep(.45,-.05,vW.y+noise3(vW*5.)*.25); diffuseColor.rgb=mix(wood,mix(vec3(.05,.08,.03),vec3(.22,.30,.10),noise3(vW*9.)),wet*.85);"); }, "post");
  const all = at.flatMap(([x, z], j) => [0, 1, 2].map((k) => { const a = k * 2.094 + j, h = DEPTH + 1.1 + 0.35 * Math.sin(j * 3 + k * 5); return { x: x + Math.cos(a) * 0.34, z: z + Math.sin(a) * 0.34, h, a }; })), mesh = new THREE.InstancedMesh(g, mat, all.length), o = new THREE.Object3D();
  all.forEach((b, i) => { o.position.set(b.x - Math.cos(b.a) * 0.12, -DEPTH + b.h / 2, b.z - Math.sin(b.a) * 0.12); o.rotation.set(-Math.sin(b.a) * 0.11, 0, Math.cos(b.a) * 0.11); o.scale.set(1, b.h, 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh);
}

const MAKE = { posts, rocks, stacks, seagrass, reeds, kelp, ice, wreck };
export class Scenery {
  constructor(water, coast) { this.group = new THREE.Group(); this.moves = (coast.scenery ?? []).map(([kind, o = {}]) => MAKE[kind](this.group, water, o)).filter(Boolean); }
  update(dt, t, cursor) { for (const f of this.moves) f(t, dt, cursor); }
}
export { ss };
