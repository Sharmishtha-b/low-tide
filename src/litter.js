import * as THREE from "three";
import { DEPTH } from "./glsl.js";
import { underwater } from "./water.js";

// Plain, unbranded litter. Each piece drifts on the water until someone picks it up.
const rnd = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(41);

function crumple(geo, amount, seed) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 7 + seed) * Math.cos(v.z * 9 + seed * 2) + Math.sin((v.x + v.z) * 13 + seed * 3) * 0.5; p.setY(i, v.y + n * amount); }
  geo.computeVertexNormals(); return geo;
}
const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);

// Thin clear plastic: nearly invisible face-on, bright at its edges.
const clear = (color, base, edge, water, extra) => underwater(new THREE.MeshStandardMaterial({ color, roughness: 0.16, transparent: true, side: THREE.DoubleSide, depthWrite: false }), water, (s) => {
  extra?.(s);
  s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `float g=1.-abs(dot(normalize(normal),normalize(vViewPosition))); diffuseColor.a=clamp(${base.toFixed(2)}+${edge.toFixed(2)}*pow(g,1.7)+dot(reflectedLight.directSpecular,vec3(.5)),0.,.96); outgoingLight*=1.25; #include <opaque_fragment>`.replace("; #include", ";\n#include"));
});
const solid = (color, water, o = {}) => underwater(new THREE.MeshStandardMaterial({ color, roughness: 0.42, side: THREE.DoubleSide, ...o }), water);

export class Litter {
  constructor(water) {
    this.group = new THREE.Group(); this.items = []; this.time = { value: 0 }; this.picked = 0; this.refill = 0; this.count = 0; this.then = 0;
    const body = [[0, 0], [0.2, 0], [0.31, 0.03], [0.335, 0.12]]; for (let i = 0; i <= 22; i++) body.push([0.335 - 0.016 * (i % 2) * (i < 7 || i > 15 ? 1 : 0.25), 0.16 + i * 0.055]);
    body.push([0.33, 1.42], [0.29, 1.6], [0.2, 1.78], [0.13, 1.9], [0.125, 2.0]);
    const bottle = lathe(body).translate(0, -1, 0), label = new THREE.CylinderGeometry(0.341, 0.341, 0.5, 40, 1, true).translate(0, -0.24, 0), cap = new THREE.CylinderGeometry(0.155, 0.155, 0.17, 24).translate(0, 1.06, 0);
    const cup = lathe([[0, 0], [0.27, 0], [0.28, 0.03], [0.37, 0.98], [0.4, 1], [0.4, 1.03]]).translate(0, -0.5, 0);
    const makeBottle = (tint, band, lid) => { const g = new THREE.Group(), inner = new THREE.Group(); inner.add(new THREE.Mesh(bottle, clear(tint, 0.2, 0.75, water)), new THREE.Mesh(label, solid(band, water)), new THREE.Mesh(cap, solid(lid, water))); inner.rotation.z = Math.PI / 2; g.add(inner); return [g, 1.05]; };
    const makeBag = (tint) => {
      const geo = new THREE.PlaneGeometry(2.5, 3, 34, 40).rotateX(-Math.PI / 2), c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(16, 40, 224, 210); x.fillRect(38, 2, 52, 60); x.fillRect(166, 2, 52, 60); x.globalCompositeOperation = "destination-out"; x.beginPath(); x.ellipse(128, 34, 40, 44, 0, 0, 7); x.fill();
      const k = document.createElement("canvas"); k.width = k.height = 256; const y = k.getContext("2d"); y.fillRect(0, 0, 256, 256); y.drawImage(c, 0, 0);
      const m = clear(tint, 0.42, 0.5, water, (s) => { s.uniforms.uTime = this.time; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <beginnormal_vertex>", `
        float A=uTime*.8; vec2 bq=position.xz; float f1=bq.x*2.3+bq.y*1.1+A, f2=bq.y*3.1-bq.x*1.7-A*.8, f3=(bq.x*5.2+bq.y*4.1)+A*1.2; vec3 objectNormal=normalize(vec3(-(cos(f1)*.23*2.3-cos(f2)*.13*1.7+cos(f3)*.045*5.2),1.,-(cos(f1)*.23*1.1+cos(f2)*.13*3.1+cos(f3)*.045*4.1)));`)
        .replace("#include <begin_vertex>", "vec3 transformed=position; transformed.y+=sin(f1)*.23+sin(f2)*.13+sin(f3)*.045; transformed.xz*=.86+.06*sin(A*.7);"); });
      m.alphaMap = new THREE.CanvasTexture(k); m.alphaTest = 0.01; m.onBeforeCompile = ((was) => (s) => { was(s); s.fragmentShader = s.fragmentShader.replace("#include <alphamap_fragment>", "if(texture2D(alphaMap,vAlphaMapUv).g<.5) discard;").replace("#include <alphatest_fragment>", ""); })(m.onBeforeCompile);
      return [new THREE.Mesh(geo, m), 1.35];
    };
    const wrapper = (color, ink) => { // a small foil packet: crimped ends, a printed panel, a notch to tear
      const c = document.createElement("canvas"); c.width = 192; c.height = 268; const g = c.getContext("2d"); g.fillStyle = color; g.beginPath(); g.moveTo(0, 8);
      for (let x = 0; x <= 192; x += 8) g.lineTo(x, (x / 8) % 2 ? 0 : 8); for (let x = 192; x >= 0; x -= 8) g.lineTo(x, (x / 8) % 2 ? 268 : 260); g.fill(); g.globalCompositeOperation = "source-atop";
      g.fillStyle = "#e9edf0"; g.fillRect(0, 0, 192, 30); g.fillRect(0, 238, 192, 30); g.fillStyle = "#0002"; for (let y = 2; y < 30; y += 5) { g.fillRect(0, y, 192, 2); g.fillRect(0, y + 236, 192, 2); }
      g.fillStyle = ink; g.beginPath(); g.ellipse(96, 112, 70, 46, -0.25, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.ellipse(96, 112, 48, 27, -0.25, 0, 7); g.fill(); g.fillStyle = ink; for (const [y, w] of [[178, 120], [194, 92], [210, 106]]) g.fillRect(96 - w / 2, y, w, 6);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    const makeSachet = (color, i) => [new THREE.Mesh(crumple(new THREE.PlaneGeometry(0.75, 1.05, 14, 18).rotateX(-Math.PI / 2), 0.035, i), solid("#ffffff", water, { map: wrapper(color, i % 2 ? "#fff4d8" : "#20303c"), alphaTest: 0.5, roughness: 0.25, metalness: 0.25 })), 0.65];
    const makeCup = () => { const g = new THREE.Group(), m = new THREE.Mesh(cup, clear("#f4fbff", 0.3, 0.65, water)); m.rotation.z = 1.35; g.add(m); return [g, 0.65]; };
    const makeCap = (color) => [new THREE.Mesh(cap.clone().translate(0, -1.06, 0), solid(color, water)), 0.45];
    const makeStraw = (color) => [new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2, 10).rotateZ(Math.PI / 2), solid(color, water)), 0.7];
    // [what, x, z, depth below the surface]
    const list = [ // in the order they turn up as the years get worse
      [makeBottle("#dff4ff", "#2f6fd0", "#f4f7fa"), 2.6, 2.2, 0.1],
      [makeSachet("#e0366f", 1), 0.9, 0.4, 0.06],
      [makeBag("#ffffff"), 4.5, 1.2, 0.5],
      [makeCap("#e5452f"), 1.9, 0.9, 0.05],
      [makeBottle("#d6ffe6", "#e8e3d2", "#27945a"), -4.6, 1.5, 0.1],
      [makeSachet("#2fa36b", 2), -6.6, -0.6, 0.06],
      [makeCap("#2d7fd1"), -5.6, -1.6, 0.05],
      [makeBottle("#dff4ff", "#f0b52c", "#2460b8"), 6.9, -1.5, 0.1],
      [makeCup(), -2.9, 2.0, 0.12],
      [makeSachet("#f2c230", 3), 3.5, -2.2, 0.06],
      [makeBag("#bfe3ff"), -4.0, -3.3, 0.6],
      [makeSachet("#d9d9e2", 5), 6.3, 1.9, 0.06],
      [makeBottle("#e8f6ff", "#d8422f", "#d8422f"), 1.0, -3.3, 0.12],
      [makeStraw("#f06a5a"), 5.2, -0.4, 0.05],
      [makeSachet("#3b6fd6", 4), -1.0, -4.3, 0.06],
    ];
    const what = ["bottle", "sachet", "bag", "cap", "bottle", "sachet", "cap", "bottle", "cup", "sachet", "bag", "sachet", "bottle", "straw", "sachet"];
    for (const [[mesh, radius], x, z, deep] of list) {
      const late = { value: 0 }; mesh.traverse((o) => { if (!o.isMesh) return; const m = o.material, was = m.onBeforeCompile; m.defines = { ...m.defines, LATE: "" }; m.onBeforeCompile = (s) => { was(s); s.uniforms.uLate = late; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLate;").replace("#include <map_fragment>", "if(uLate>.5&&gl_FragCoord.x<uSplit) discard; // not here yet in 1985\n#include <map_fragment>"); }; });
      mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      const it = { mesh, late, what: what[this.items.length], radius, x, z, deep, spin: rnd() * 6.28, turn: (rnd() - 0.5) * 0.12, ph: rnd() * 6.28, gone: 1, off: true, centre: new THREE.Vector3() };
      this.items.push(it); this.group.add(mesh);
    }
  }
  show(n, now = false) { // how many pieces are afloat this year
    this.count = n; this.refill = 0;
    this.items.forEach((i, k) => { const off = k >= n; if (off && !i.off) { i.off = true; if (!i.gone) i.gone = 0.001; } else if (!off && (i.off || i.gone)) { i.off = false; i.gone = 0; i.enter = now ? 0 : 1; } if (now) i.gone = off ? 1 : 0; });
  }
  set first(n) { this.then = n; this.items.forEach((i, k) => (i.late.value = k >= n ? 1 : 0)); } // how many were afloat in 1985
  left() { const on = this.items.filter((i) => !i.off); return on.length ? on.filter((i) => !i.gone || i.gone < 0).length / on.length : 0; }
  shade(edge) { for (const i of this.items) { const cast = !(i.late.value && edge(i.centre)); if (cast !== i.cast) { i.cast = cast; i.mesh.traverse((o) => (o.castShadow = o.isMesh && cast)); } } } // no shadow where the piece itself is hidden
  find(ray) { let best = null, bd = Infinity; const s = new THREE.Sphere(), p = new THREE.Vector3(); for (const i of this.items) if (!i.gone && ray.intersectSphere(s.set(i.centre, i.radius), p)) { const d = p.distanceTo(ray.origin); if (d < bd) { bd = d; best = i; } } return best; }
  take(item) { item.gone = 0.001; this.picked++; if (this.items.every((i) => i.gone || i.off)) this.refill = 3.2; return { picked: this.picked, left: this.items.filter((i) => !i.gone).length }; }
  update(dt, t) {
    this.time.value = t; let back = false;
    if (this.refill > 0 && (this.refill -= dt) <= 0) { back = true; for (const i of this.items) if (!i.off) { i.gone = 0; i.enter = 1; } }
    for (const i of this.items) {
      if (i.gone) i.gone = Math.min(1, i.gone + dt * 1.6); if (i.enter) i.enter = Math.max(0, i.enter - dt * 0.3); i.mesh.visible = i.gone < 1;
      const e = (i.enter ?? 0) ** 2, x = i.x + Math.sin(t * 0.13 + i.ph) * 0.45 - e * 9, z = i.z + Math.cos(t * 0.11 + i.ph * 1.7) * 0.35 - e * 2, g = i.gone * i.gone * (3 - 2 * i.gone);
      i.mesh.position.set(x, Math.max(-DEPTH + 0.2, -i.deep + Math.sin(t * 1.2 + i.ph) * 0.04) + g * 1.5, z); i.mesh.rotation.set(Math.sin(t * 0.8 + i.ph) * 0.07, i.spin + t * i.turn + g * 1.5, Math.cos(t * 0.7 + i.ph) * 0.07); i.mesh.scale.setScalar(1 - g); i.centre.set(x, -i.deep, z);
    }
    return back;
  }
}
