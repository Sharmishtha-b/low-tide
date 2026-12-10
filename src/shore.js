import * as THREE from "three";
import { NOISE, SHORELINE } from "./glsl.js";
import people from "./data/people.json";
import shore from "./data/shore.json";
import algae from "./data/algae.json";
import climate from "./data/climate.json";
import { between } from "./records.js";
import { riseIn } from "./ahead.js";

// What people and water do at the edge of the pool: a beach that moves, town lights after dark, and green water in algae years.
// Same scale on every coast: 1 unit of beach = 120 m of average shoreline change, and 1 light = 100,000 people.
export const PER_LIGHT = 100_000;
const METRES = 120, MAX = 420;
export const lightsFor = (c, year) => { const n = people.coasts[c.id]?.[Math.floor(year / 5) * 5]; return n ? Math.max(1, Math.round(n / PER_LIGHT)) : 0; };
const beachFor = (c) => { const s = shore.coasts[c.id]; if (!s) return { before: 1.7, after: 1.7 }; const change = (s.gained_m - s.lost_m) / METRES, small = 0.85, before = change < -0.5 ? small - change : change > 0.5 ? small : 1.7; return { before, after: before + change }; };
const bloomFor = (c, year) => { const n = algae.coasts[c.id]?.[year - algae.first] ?? 0; return n ? 0.28 + 0.72 * Math.min(1, n / 15) : 0; };

// The sea level topic: the waterline creeps up the beach. It is stretched so it can be seen: 10 cm of sea level takes 1 unit of beach.
export const riseAt = (c, year) => { const s = climate.seas[c.sea]; if (!s) return 0; let i = Math.min(Math.max(year - climate.seaFirst, 0), s.length - 1); while (i && s[i] === null) i--; return s[i] ?? 0; };

// In 2050 and 2100 the sea climbs a lot more, so the stretch is gentler: 1 unit of beach for about 30 cm. Both futures, and every coast, use the same scale.
const beachAhead = (c, year, side) => { const r = riseIn(c, year); return r ? Math.max(-1.6, 3.4 - 3.2 * r[side]) : c.beach ?? -0.8; };

export class Shore {
  constructor(surface) {
    this.u = surface.u; this.topic = "heat"; this.coast = null; this.top = -4.6; this.half = 8.4; this.wait = 0;
    this.now = { width: -0.8, old: -0.8, ghost: 0, night: 0, bloom: 0, oil: 0, count: 0 }; this.want = { ...this.now };
    const seed = new Float32Array(MAX * 4), rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(2203);
    for (let i = 0; i < MAX; i++) { const x = i < 3 ? [0.34, -0.2, 0.62][i] : rnd() * 1.8 - 0.9; seed.set([x, i < 3 ? 0.25 : Math.pow(rnd(), 1.5), i, rnd()], i * 4); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX * 3), 3)); geo.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
    const make = (mirror) => {
      const p = new THREE.Points(geo, new THREE.ShaderMaterial({
        uniforms: (this.lu ??= { uShore: this.u.uShore, uTime: this.u.uTime, uTop: { value: 0 }, uHalf: { value: 8 }, uCount: { value: 0 }, uNight: this.u.uNight, uPx: { value: 1 }, uSplit: this.u.uSplit, uThen: { value: 0 }, uShoreThen: this.u.uShoreThen, uDense: { value: 1 } }),
        transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec4 seed; uniform vec4 uShore,uShoreThen; uniform float uTime,uTop,uHalf,uCount,uNight,uPx,uSplit,uThen; varying float vA; varying float vS; ${NOISE} ${SHORELINE}
          void main(){ float x=seed.x*uHalf, line=shoreAt(x,uShore.x); vec4 c0=projectionMatrix*viewMatrix*vec4(x,0.,line-1.5,1.); bool was=c0.x/c0.w*.5+.5<uSplit; if(was) line=shoreAt(x,uShoreThen.x); float on=clamp((was?uThen:uCount)-seed.z,0.,1.); float z=line-.14-seed.y*max(line-uTop-.2,.1)${mirror ? "; z=line+.40+.55*seed.w*seed.w" : ""};
            vA=on*uNight*(.82+.18*sin(uTime*(1.+seed.w*2.)+seed.w*40.)); vS=seed.w; gl_Position=projectionMatrix*viewMatrix*vec4(x,0.,z,1.); gl_PointSize=uPx*${mirror ? "96." : "(24.+16.*seed.w)"}; if(on<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
        fragmentShader: `uniform float uTime,uDense; varying float vA; varying float vS; void main(){ vec2 p=gl_PointCoord-.5; vec3 c=mix(vec3(1.,.62,.26),vec3(1.,.86,.62),step(.55,vS));
          ${mirror ? "float w=.018+.05*(p.y+.5); float x=p.x+sin(p.y*(34.+20.*vS)+uTime*2.6+vS*300.)*.035*(p.y+.6)+sin(p.y*19.-uTime*1.7+vS*9.)*.025; float a=exp(-x*x/(w*w))*smoothstep(-.5,-.36,p.y)*smoothstep(.5,-.3,p.y)*(.55+.45*sin(p.y*(50.+50.*fract(vS*7.))-uTime*3.+vS*600.))*.34;" : "float d=length(p)*2.; float a=smoothstep(.26,.10,d)*1.3+pow(max(1.-d,0.),2.6)*.6;"}
          gl_FragColor=vec4(c*a*vA*uDense,1.); }`,
      })); p.frustumCulled = false; return p;
    };
    this.scene = new THREE.Scene(); this.scene.add(make(true), make(false));
  }
  fit(camera) { // where the top edge of the screen meets the water
    const at = (x) => { const d = new THREE.Vector3(x, 1, 0.5).unproject(camera).sub(camera.position); return camera.position.clone().addScaledVector(d, camera.position.y / -d.y); };
    this.top = at(0).z; this.half = Math.abs(at(1).x);
  }
  enter(coast, year) { this.coast = coast; Object.assign(this.now, { width: -0.8, old: -0.8, ghost: 0, night: 0, bloom: 0, oil: 0, count: 0 }); this.u.uSand.value.set(...coast.sandTone[1]); this.u.uMarsh.value = coast.mangrove ? 2 : coast.marsh ? 1 : 0; this.set(year, true); this.dark(); this.clock = 0; }
  set(year, fresh) {
    const c = this.coast, w = this.want, t = this.topic; if (!c) return; this.year = year; const b = beachFor(c);
    if (this.ahead) { this.still = !!riseIn(c, this.ahead); w.night = this.glow ? 1 : c.dark ?? 0; w.count = lightsFor(c, year); w.oil = w.bloom = w.ghost = 0; w.width = w.old = beachAhead(c, this.ahead, 1); return; }
    const level = t === "own" && c.own?.shrink ? c.own.shrink(between(c.own, year)) : undefined; this.still = level !== undefined || ["shore", "people", "sea"].includes(t);
    w.night = t === "people" || this.glow ? 1 : c.dark ?? 0; w.count = lightsFor(c, year); w.oil = t === "shore" || t === "people" ? 0 : c.oil?.(year) ?? 0; w.bloom = bloomFor(c, year) * ({ algae: 1, shore: 0, people: 0 }[t] ?? 0.3); w.ghost = t === "shore" ? 1 : 0;
    w.width = t === "shore" ? (year <= algae.first || this.wait > 0 ? b.before : b.after) : t === "people" ? (this.half < 5 ? 2.5 : 1.7) : t === "sea" ? 2.3 - riseAt(c, year) / 100 : level ?? c.beach ?? -0.8; w.old = t === "shore" ? b.before : w.width; if (t === "shore" && this.now.ghost < 0.05) this.now.old = b.before;
    this.u.uGain.value = b.after > b.before ? 1 : 0; if (fresh) { this.now.bloom = w.bloom; this.now.oil = w.oil; }
  }
  future(ahead, year) { this.ahead = ahead; this.wait = 0; this.set(year); this.dark(); } // 2050 or 2100, or 0 for the present
  pick(topic, year) { if (topic === "shore" && this.topic !== "shore") this.wait = 1.9; this.topic = topic; this.set(year); this.dark(); }
  dark() { document.body.classList.toggle("night", !!this.coast && ((this.topic === "people" && !this.ahead) || !!this.glow || (this.coast.dark ?? 0) > 0.3)); }
  swim(on) { this.glow = on; this.set(this.year); this.dark(); } // the night swim, once all seven bottles are found
  leave() { this.coast = null; this.ahead = 0; Object.assign(this.want, { width: -0.8, ghost: 0, night: 0, bloom: 0, oil: 0, count: 0 }); Object.assign(this.now, this.want); document.body.classList.remove("night"); this.update(0); }
  update(dt) {
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.set(this.year);
    const tide = this.coast?.tide; if (tide && !this.still) { this.clock += dt; const k = 0.5 - 0.5 * Math.cos(this.clock * tide.speed); this.want.width = this.want.old = tide.low + (tide.high - tide.low) * k * k * (3 - 2 * k); } // big tides: the sea goes out and comes back
    const n = this.now, w = this.want, ease = (k, r) => { n[k] += (w[k] - n[k]) * (1 - Math.exp(-dt * r)); }; ease("width", 1.7); ease("night", 2.4); ease("bloom", 2.2); ease("oil", 1.3); ease("count", 2.2); ease("ghost", 2.5); if (w.ghost) n.old = w.old;
    const u = this.u; u.uShore.value.set(this.top + n.width, this.top + n.old, n.ghost, n.width > -0.75 ? 1 : 0); u.uNight.value = n.night; u.uGlow.value += ((this.coast && (this.glow || this.coast.glow) ? 1 : 0) - u.uGlow.value) * (1 - Math.exp(-dt * 2)); u.uBloom.value = n.bloom; u.uOil.value = n.oil;
    const c = this.coast; if (!c || !u.uSplit.value) return; const t = this.topic, b = beachFor(c); // the same shore in 1985, for the left of the line
    if (this.ahead) { const wide = riseIn(c, this.ahead) ? beachAhead(c, this.ahead, 0) : n.width; u.uShoreThen.value.set(this.top + wide, this.top + wide, 0, wide > -0.75 ? 1 : 0); u.uThen.value.z = u.uThen.value.w = 0; return; }
    const wide = t === "shore" ? b.before : t === "sea" ? 2.3 - riseAt(c, 1985) / 100 : t === "own" && c.own?.shrink ? c.own.shrink(between(c.own, 1985)) : n.width;
    u.uShoreThen.value.set(this.top + wide, this.top + wide, 0, wide > -0.75 ? 1 : 0); u.uThen.value.z = bloomFor(c, 1985) * ({ algae: 1, shore: 0, people: 0 }[t] ?? 0.3); u.uThen.value.w = t === "shore" || t === "people" ? 0 : c.oil?.(1985) ?? 0;
  }
  render(renderer, camera, hide) {
    if (this.now.night < 0.02 || hide > 0.5) return; const l = this.lu; l.uTop.value = this.top; l.uHalf.value = this.half; l.uCount.value = this.now.count; l.uThen.value = lightsFor(this.coast, this.ahead ? this.year : 1985); const room = Math.min(1, this.half / 8); l.uDense.value = Math.sqrt(room); // narrow screens: smaller, softer lights, so each still reads as one
    l.uPx.value = renderer.getPixelRatio() * Math.max(0.75, innerHeight / 900) * Math.max(0.45, room);
    renderer.render(this.scene, camera);
  }
}
