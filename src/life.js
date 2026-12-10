import * as THREE from "three";
import { LITE } from "./quality.js";
import { DEPTH } from "./glsl.js";
import { underwater } from "./water.js";

// --- Sea fans: vein networks grown by scripts/build-fans.mjs, swaying in the swell. ---
const loadFan = (name) => { const t = new THREE.TextureLoader().load(`./fans/${name}.webp`); t.anisotropy = 8; return t; };

// --- Fish: a small lofted body that swims by bending. ---
function fishGeometry() {
  const R = 10, N = 22, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N, body = Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(s, 0.62) * 0.98)), 0.8), tail = Math.max(0, (s - 0.83) / 0.17);
    const w = s < 0.86 ? 0.075 * body + 0.006 : 0.006, h = s < 0.84 ? 0.125 * body + 0.012 : 0.022 + 0.11 * tail;
    for (let j = 0; j < R; j++) { const a = (j / R) * Math.PI * 2; const notch = s > 0.9 ? Math.abs(Math.sin(a)) * 0.05 * tail : 0; pos.push(Math.cos(a) * w, Math.sin(a) * h, 0.5 - s - notch); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + ((j + 1) % R); idx.push(a, b, a + R, b, b + R, a + R); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class Life {
  constructor(water, coast) {
    this.group = new THREE.Group(); this.time = { value: 0 };
    const look = coast.fish ?? { count: 0, back: [0, 0, 0], side: [0, 0, 0], stripe: [0, 0, 0] }, vec = (v) => ({ value: new THREE.Vector3(...v) });
    const tex = [loadFan("a"), loadFan("b")], geo = new THREE.PlaneGeometry(1, 1, 14, 18).translate(0, 0.5, 0);
    const bend = (s) => { s.uniforms.uTime = this.time; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace("#include <begin_vertex>", `
      vec3 transformed=position; { vec3 o=modelMatrix[3].xyz; float k=position.y*position.y; transformed.z+=(sin(uTime*.9+o.x*.8+position.x*1.2)*.10+sin(uTime*.47+o.z)*.06)*k + cos(position.x*2.6)*.10*position.y; transformed.x+=sin(uTime*.6+o.x)*.03*k; }`); };
    for (const [x, z, size, spin, lean, color, ti] of coast.fans) {
      const m = underwater(new THREE.MeshStandardMaterial({ color, alphaMap: tex[ti], alphaTest: LITE ? 0.42 : 0.12, alphaToCoverage: !LITE, side: THREE.DoubleSide, roughness: 0.9 }), water, (s) => {
        bend(s); s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb*=mix(1.5,1.15,vO.y)*(.85+.3*noise3(vW*6.));"); });
      const fan = new THREE.Mesh(geo, m); fan.position.set(x, -DEPTH - 0.12, z); fan.rotation.set(lean, spin, 0, "YXZ"); fan.scale.setScalar(size); fan.castShadow = fan.receiveShadow = true;
      fan.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: tex[ti], alphaTest: 0.35, side: THREE.DoubleSide }); fan.customDepthMaterial.onBeforeCompile = bend;
      this.group.add(fan);
    }

    const N = (this.n = look.count); this.school = []; if (!N) return; const fg = fishGeometry(); this.phase = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); fg.setAttribute("aPhase", this.phase); this.here = new THREE.InstancedBufferAttribute(new Float32Array(N * 2).fill(1), 2); fg.setAttribute("aHere", this.here); this.now = this.was = N;
    const swim = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aPhase;").replace("#include <begin_vertex>", "vec3 transformed=position; { float k=.5-position.z; transformed.x+=sin(aPhase-k*5.2)*.085*k*k+sin(aPhase-k*5.2)*.012; }"); };
    const fm = underwater(new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.25 }), water, (s) => { swim(s); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aHere; varying vec2 vHere;").replace("void main() {", "void main() {\nvHere=aHere;"); Object.assign(s.uniforms, { uBack: vec(look.back), uSide: vec(look.side), uStripe: vec(look.stripe) }); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uBack,uSide,uStripe; varying vec2 vHere;");
      s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `if(uSplit>0.&&(gl_FragCoord.x<uSplit?vHere.x:vHere.y)<.5) discard; float u=vO.y*8.; diffuseColor.rgb=mix(uSide,uBack,smoothstep(-.1,.55,u)); diffuseColor.rgb=mix(diffuseColor.rgb,uStripe,smoothstep(.22,.1,abs(u-.12))*.8+smoothstep(-.36,-.46,vO.z)*.75);
        float eye=length((vO.zy-vec2(.395,.022))*vec2(1.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02),smoothstep(.017,.012,eye));`); });
    this.fish = new THREE.InstancedMesh(fg, fm, N); this.fish.castShadow = true; this.fish.frustumCulled = false; this.fish.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); this.fish.customDepthMaterial.onBeforeCompile = swim;
    this.school = Array.from({ length: N }, (_, i) => ({ p: new THREE.Vector3(-3 + Math.cos(i * 2.4) * 1.3 * Math.sqrt(i / N), -0.75 - (i % 7) * 0.1, 0.2 + Math.sin(i * 2.4) * 1.0 * Math.sqrt(i / N)), v: new THREE.Vector3(0.6, 0, 0.1), size: 0.36 + ((i * 37) % 17) / 100, ph: i, fear: 0 }));
    this.group.add(this.fish); this.dummy = new THREE.Object3D(); this.goal = new THREE.Vector3(); this.f = new THREE.Vector3(); this.d = new THREE.Vector3();
  }

  set(was, now) { if (this.now === now && this.was === was) return; this.was = was; this.now = now; for (let i = 0; i < this.n; i++) this.here.setXY(i, i < was ? 1 : 0, i < now ? 1 : 0); this.here.needsUpdate = true; } // how many fish in 1985, and in the chosen year
  update(dt, t, cursor) {
    this.time.value = t; if (dt <= 0 || !this.n) return;
    const { school, f, d, dummy, goal } = this;
    goal.set(Math.sin(t * 0.11) * 5.6, -1.0, Math.sin(t * 0.17 + 1) * 2.6 - 0.9);
    school.forEach((a, i) => {
      f.copy(goal).sub(a.p).multiplyScalar(0.16); let n = 0; const cx = this.ali ?? (this.ali = new THREE.Vector3()); cx.set(0, 0, 0);
      for (let j = 0; j < school.length; j++) if (j !== i) { const b = school[j]; d.copy(a.p).sub(b.p); const l = d.length(); if (l < 0.45) f.addScaledVector(d, (0.45 - l) * 9 / (l + 0.02)); if (l < 1.3) { cx.add(b.v); n++; } }
      if (n) f.addScaledVector(cx.multiplyScalar(1 / n).sub(a.v), 1.1);
      f.x += Math.sin(t * 0.7 + i * 1.9) * 0.22; f.z += Math.cos(t * 0.6 + i * 2.3) * 0.22;
      d.set(a.p.x - cursor.x, 0, a.p.z - cursor.z); const c = d.length(); if (c < 1.7) { a.fear = 1; f.addScaledVector(d.normalize(), (1.7 - c) * 22); }
      a.fear = Math.max(0, a.fear - dt * 0.9); f.y = (-0.78 - (i % 7) * 0.1 - a.p.y) * 1.5;
      a.v.addScaledVector(f, dt); const sp = Math.hypot(a.v.x, a.v.z) || 1, max = 0.85 + a.fear * 3.2, min = 0.35, want = THREE.MathUtils.clamp(sp, min, max); a.v.x *= want / sp; a.v.z *= want / sp; a.v.y *= 0.9;
      a.p.addScaledVector(a.v, dt); a.ph += dt * (5 + want * 8); this.phase.array[i] = a.ph;
      dummy.position.copy(a.p); { const want = i < this.now || (this.split && i < this.was) ? 1 : 0; a.k = (a.k ?? want) + (want - (a.k ?? want)) * (1 - Math.exp(-dt * 2.5)); } dummy.scale.setScalar(a.size * a.k); d.copy(a.p).add(a.v); dummy.lookAt(d); dummy.updateMatrix(); this.fish.setMatrixAt(i, dummy.matrix);
    });
    this.fish.instanceMatrix.needsUpdate = true; this.phase.needsUpdate = true;
  }
}
