import * as THREE from "three";

// Mangrove roots, grown in code because we found no free scan of one: long cable roots that snake through the mud, with breathing roots standing up along them.
// The bark on them is real, cut from a Poly Haven scan of an ordinary tree's root (scripts/build-bark.mjs).
let bark;
const surface = () => (bark ??= Promise.all(["bark", "bark-normal"].map((f) => new THREE.TextureLoader().loadAsync(`./models/${f}.webp`))).then(([map, normalMap]) => {
  for (const t of [map, normalMap]) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace; return { map, normalMap, aoMap: null };
}));

// A tube with a wandering centre line, a changing width and knobbly skin. points: [x, y, z, radius]
function tube(out, points, sides, seed, rough = 1) {
  const start = out.pos.length / 3, curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), n = points.length * 3, frames = curve.computeFrenetFrames(n), long = curve.getLength(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n, at = curve.getPoint(t), k = t * (points.length - 1), a = Math.min(Math.floor(k), points.length - 2), r = THREE.MathUtils.lerp(points[a][3], points[a + 1][3], k - a), N = frames.normals[i], B = frames.binormals[i];
    for (let j = 0; j <= sides; j++) {
      const w = (j / sides) * Math.PI * 2, skin = 1 + rough * (0.16 * Math.sin(w * 2 + i * 0.9 + seed) + 0.12 * Math.sin(w * 3 - i * 1.7 + seed * 2.3) + 0.1 * Math.sin(i * 2.6 + seed * 5));
      v.copy(at).addScaledVector(N, Math.cos(w) * r * skin).addScaledVector(B, Math.sin(w) * r * skin); out.pos.push(v.x, v.y, v.z);
      { const fleck = Math.sin(v.x * 91 + seed) * Math.sin(v.z * 83) * Math.sin(v.y * 77 + i), dark = THREE.MathUtils.clamp(0.62 + (skin - 1) * 1.5 + fleck * 0.22, 0.2, 1.1), moss = THREE.MathUtils.smoothstep(Math.sin(v.x * 17 + seed) + Math.sin(v.z * 19 + v.y * 11), 0.3, 1.5) * 0.7; out.tone.push(dark * (1.0 - 0.45 * moss), dark * (1.28 - 0.2 * moss), dark * (1.5 - 0.95 * moss)); } // seen when lifted out: wet bark, moss, dark hollows out.uv.push((t * long) / 0.34 + seed * 0.37, (j / sides) * 2);
      if (i < n && j < sides) { const q = start + i * (sides + 1) + j, s = q + sides + 1; out.index.push(q, q + 1, s, q + 1, s + 1, s); }
    }
  }
}

// One breathing root: thick at the foot, blunt at the tip, never quite straight.
function peg(out, x, y, z, tall, wide, rnd, sides, steps) {
  const lean = rnd() * 6.283, far = tall * (0.04 + 0.13 * rnd()), pts = [];
  for (let i = 0; i <= steps; i++) { const t = i / steps; pts.push([x + Math.cos(lean) * far * t * t + (rnd() - 0.5) * wide * 0.3, y - 0.02 + tall * t, z + Math.sin(lean) * far * t * t + (rnd() - 0.5) * wide * 0.3, wide * (t > 0.97 ? 0.15 : 1 - 0.6 * t)]); }
  tube(out, pts, sides, rnd() * 6, 0.22);
}

function grow(seed) {
  const out = { pos: [], uv: [], index: [], tone: [] }; let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cable = (x, z, dir, long, wide, depth) => {
    const pts = [], steps = Math.max(4, Math.round(long / 0.06)); let bend = (rnd() - 0.5) * 0.5; const start = rnd() * 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, r = wide * (1 - 0.72 * t); pts.push([x, Math.sin(i * 0.62 + start) * wide * 1.15 + wide * 0.15 - t * wide * 0.3, z, r]);
      if (i > 1 && i < steps && rnd() < 0.72) { const side = dir + 1.57, o = (rnd() - 0.5) * 0.13; peg(out, x + Math.cos(side) * o, 0, z + Math.sin(side) * o, 0.06 + 0.13 * rnd() * rnd() + 0.04 * rnd(), 0.0065 + 0.0045 * rnd(), rnd, 7, 4); }
      if (depth && i > 1 && i < steps - 2 && rnd() < 0.27) cable(x, z, dir + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), long * (1 - t) * 0.8, r * 0.7, depth - 1);
      bend = bend * 0.75 + (rnd() - 0.5) * 0.55; dir += bend * 0.6; x += (Math.cos(dir) * long) / steps; z += (Math.sin(dir) * long) / steps;
    }
    tube(out, pts, 9, rnd() * 6);
  };
  const arms = 5; for (let i = 0; i < arms; i++) cable((rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.08, (i / arms) * 6.283 + rnd() * 0.7, 0.46 + 0.2 * rnd(), 0.019 + 0.009 * rnd(), 2);
  return out;
}

export async function grown(kind) {
  let out;
  if (kind === "root") { out = { pos: [], uv: [], index: [], tone: [] }; let s = 91; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const along = []; // a short length of cable root with a row of breathing roots
    for (let i = 0; i <= 9; i++) { const t = i / 9; along.push([t - 0.5, -0.3 + Math.sin(i * 1.1) * 0.018, Math.sin(i * 0.8) * 0.05, 0.042 * (1 - 0.35 * t) * (i === 0 || i === 9 ? 0.6 : 1)]); if (i > 0 && i < 9) peg(out, t - 0.5 + (rnd() - 0.5) * 0.05, -0.29, Math.sin(i * 0.8) * 0.05 + (rnd() - 0.5) * 0.03, 0.26 + 0.34 * rnd(), 0.017 + 0.006 * rnd(), rnd, 14, 8); }
    tube(out, along, 20, 2, 0.8); } else out = grow(kind === "roots" ? 4021 : 977);
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.Float32BufferAttribute(out.pos, 3)); geometry.setAttribute("uv", new THREE.Float32BufferAttribute(out.uv, 2)); geometry.setAttribute("color", new THREE.Float32BufferAttribute(out.tone, 3)); geometry.setIndex(out.index); geometry.computeVertexNormals();
  return { geometry, material: await surface() };
}
