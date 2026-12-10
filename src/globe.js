import * as THREE from "three";
import { LITE } from "./quality.js";
import { NOISE } from "./glsl.js";
import { blank, heatMap } from "./heatmaps.js";
import { Marks } from "./marks.js";
import { ALGAE_PLACES, SHORE_PLACES } from "./topics.js";

// A glass fishing float with the world etched into it. It bobs in the pool; pick it up to choose a coast.
const RAD = Math.PI / 180, SUN = new THREE.Vector3(-0.5, 0.78, -0.42).normalize();
const toward = (lat, lon) => new THREE.Vector3(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD));

export class Globe {
  constructor(water, coasts, main = coasts.length) {
    this.water = water; this.coasts = coasts; this.world = false; this.topic = "heat"; this.zoom = this.toZoom = 0; this.cover = 0; this.held = null; this.heat = coasts.map(() => 0); this.specks = 0;
    this.yaw = this.toYaw = 0; this.pitch = this.toPitch = 0; this.vel = new THREE.Vector2(); this.idle = 0;
    this.pos = new THREE.Vector3(-1.9, 0, -0.35); this.next = 0; this.active = 0; this.r = 0.95;
    const land = new THREE.TextureLoader().load("./land.webp"); land.wrapS = THREE.RepeatWrapping; land.anisotropy = 4;
    this.frame = new THREE.FramebufferTexture(4, 4);
    this.u = {
      tLand: { value: land }, tFrame: { value: this.frame }, uRes: { value: new THREE.Vector2(4, 4) }, uC: { value: new THREE.Vector3() }, uR: { value: 1 }, uEye: { value: new THREE.Vector3() },
      uRot: { value: new THREE.Matrix3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uPins: { value: coasts.map((c, i) => { const d = toward(c.lat, c.lon); return new THREE.Vector4(d.x, d.y, d.z, i < main ? 1 : 0.6); }) },
      uActive: { value: 0 }, uTime: { value: 0 }, tHeatA: { value: blank }, tHeatB: { value: blank }, uTurn: { value: 1 }, uSea: { value: 0 }, uFloat: { value: 1 }, uEdge: { value: 0.03 }, uLod: { value: 2 }, uAlpha: { value: 1 }, uDeep: { value: new THREE.Vector3() }, uPin: { value: 0.05 }, uHeat: { value: coasts.map(() => 0) },
    };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: "varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: /* glsl */ `
        varying vec3 vP; uniform sampler2D tLand,tFrame,tHeatA,tHeatB; uniform float uTurn,uSea; uniform vec2 uRes; uniform vec3 uC,uEye,uRight,uUp,uSun,uDeep; uniform vec4 uPins[${coasts.length}]; uniform float uHeat[${coasts.length}]; uniform mat3 uRot; uniform float uEdge,uR,uActive,uTime,uFloat,uLod,uAlpha,uPin;
        ${NOISE}
        vec2 place(vec3 n){ vec3 o=n*uRot; return vec2(atan(o.x,o.z)/6.2831853+.5,asin(clamp(o.y,-1.,1.))/3.1415927+.5); }
        float land(vec3 n){ return smoothstep(.25,.75,textureLod(tLand,place(n),uLod).r); }
        // heat stress on the sea: clear below 1, amber at 4 (bleaching), red at 8 (deaths likely), then darker
        vec4 heat(vec3 n){ vec2 u=place(n); float h=mix(textureLod(tHeatA,u,0.).r,textureLod(tHeatB,u,0.).r,uTurn)*25.;
          vec3 c=mix(vec3(1.,.62,.16),vec3(.98,.33,.05),smoothstep(3.,6.5,h)); c=mix(c,vec3(.80,.045,.03),smoothstep(6.5,10.,h)); c=mix(c,vec3(.30,.0,.07),smoothstep(12.,23.,h));
          return vec4(c,(smoothstep(.6,4.,h)*.55+smoothstep(4.,9.,h)*.33)*uSea); }
        vec3 sky(vec3 d){ float w=smoothstep(.02,.0,abs(d.x*.8+d.z*.3+.35)-.16)*smoothstep(.25,.5,d.y)*smoothstep(.95,.8,d.y); return mix(vec3(.34,.62,.66),vec3(.86,.96,1.),smoothstep(-.3,.9,d.y))+w*.9; }
        void main(){
          vec3 d=normalize(vP-uEye), oc=uEye-uC; float b=dot(oc,d), q=b*b-dot(oc,oc)+uR*uR; float edge=sqrt(max(q,0.))/uR; // 0 at the rim, 1 in the middle
          vec3 p=uEye+d*(-b-sqrt(max(q,0.))), N=(p-uC)/uR, B=(uEye+d*(-b+sqrt(max(q,0.)))-uC)/uR;
          float rim=1.-edge; vec2 bend=vec2(dot(N,uRight),dot(N,uUp));
          vec3 behind=pow(texture2D(tFrame,clamp(gl_FragCoord.xy/uRes-bend*pow(rim,2.2)*.11,.002,.998)).rgb,vec3(2.2));
          float thick=.16/max(edge,.10); // you look through more glass near the rim
          vec3 tint=exp(-vec3(1.15,.22,.48)*thick*1.15);
          vec3 col=behind*tint+vec3(.05,.22,.19)*(1.-exp(-thick*.9));
          float seeds=smoothstep(.985,1.,vnoise(N.xy*38.+N.z*21.))*.25; col+=seeds*vec3(.6,.9,.85);
          // the far side of the world, seen through the glass
          float back=land(B); col=mix(col,vec3(.34,.62,.56)*(.45+.55*max(dot(-B,uSun),0.)),back*.42*smoothstep(.05,.4,edge));
          vec4 hb=heat(B); col=mix(col,hb.rgb*.5,hb.a*.4*(1.-back)*smoothstep(.05,.4,edge));
          // the near side: sand-blasted land with a bevelled shoreline
          float l=land(N); vec3 T=normalize(cross(N,vec3(.31,.9,.2))), S=normalize(uSun-N*dot(uSun,N)+1e-4); float e=uEdge;
          float bevel=land(normalize(N-S*e))-land(normalize(N+S*e));
          float sun=.5+.5*dot(N,uSun); vec3 O=N*uRot; float grain=.94+.1*vnoise(O.xy*160.+O.z*90.);
          vec3 frost=mix(vec3(.09,.27,.27),vec3(.66,.85,.78),pow(sun,1.6))*grain;
          vec4 hn=heat(N); col=mix(col,hn.rgb*(.35+.75*sun)+behind*.35*hn.rgb,hn.a);
          col=mix(col,frost,l*.86); col+=bevel*mix(.14,.30,step(0.,bevel))*vec3(1.,1.,.95); col*=1.-.10*abs(bevel)*(1.-l);
          // coasts
          vec3 Bo=B*uRot;
          for(int i=0;i<${coasts.length};i++){ vec3 pin=uPins[i].xyz; float near1=dot(O,pin), far1=dot(Bo,pin); if(max(near1,far1)<.9) continue; float on=1.-step(.5,abs(float(i)-uActive));
            float a=acos(clamp(near1,-1.,1.)), ht=uHeat[i], r=uPin*uPins[i].w*(.8+.2*on+.55*ht); vec3 hot=mix(mix(vec3(.16,.46,.48),vec3(.93,.45,.06),smoothstep(.15,.2,ht)),vec3(.86,.07,.03),smoothstep(.33,.4,ht)); col=mix(col,hot*1.25,exp(-a*a/(r*r*9.))*smoothstep(.15,.6,ht)*.85); float dotp=1.-smoothstep(r*.78,r,a); float w=fract(uTime*.45+float(i)*.33); float ring=smoothstep(r*.28,0.,abs(a-r*(1.15+w*2.1)))*(1.-w);
            float white=(1.-smoothstep(r*1.12,r*1.36,a));
            col=mix(col,vec3(1.,.98,.93),white*.95); col=mix(col,hot*(1.+.35*sun),dotp); col=mix(col,hot*1.3,ring*.8*smoothstep(.1,.3,ht));
            float ab=acos(clamp(far1,-1.,1.)); col=mix(col,vec3(.75,.22,.12),(1.-smoothstep(r*.8,r,ab))*.45*(1.-l)); }
          vec3 H=reflect(d,N); float fr=.03+.97*pow(1.-max(dot(-d,N),0.),5.);
          col=mix(col,sky(H),clamp(fr*.8,0.,.75)*(1.-.5*l)); float sp=max(dot(H,uSun),0.); col+=vec3(1.,.98,.92)*(pow(sp,700.)*5.+pow(sp,50.)*.22*(1.-.4*l)); // sun glint
          float sp2=max(dot(reflect(d,-B),uSun),0.); col+=vec3(.7,1.,.9)*pow(sp2,60.)*.28*(1.-l);
          if(uFloat>.5){ float y=p.y-uC.y+.18+.02*sin(p.x*9.+uTime*2.1)+.02*sin(p.z*8.-uTime*1.7); float sub=smoothstep(.02,-.05,y); // below the waterline
            col=mix(col,col*vec3(.50,.84,.86)+uDeep*.13,sub); col+=smoothstep(.035,0.,abs(y+.005))*.38; }
          col=pow(clamp(col,0.,1.),vec3(1./2.2)); gl_FragColor=vec4(col,smoothstep(0.,.13,edge)*uAlpha);
        }`,
    })); this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.mesh);
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20); this.camera.position.z = 3.4;
    this.rot = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.qt = new THREE.Quaternion(); this.look = new THREE.Matrix4(); this.labels = coasts.map(() => ({ x: 0, y: 0, front: 0 }));
    this.makeSpecks(land); this.face(0, true);
  }
  makeSpecks(land) { // one speck on the sea = 100 billion pieces of plastic
    const N = 1720, u = (this.su = { uRot: this.u.uRot, uC: this.u.uC, uR: this.u.uR, uEye: this.u.uEye, uTime: this.u.uTime, uAlpha: this.u.uAlpha, uCount: { value: 0 }, uPx: { value: 1 } });
    const geo = new THREE.BufferGeometry(), dirs = new Float32Array(N * 3), seeds = new Float32Array(N * 2); geo.setAttribute("position", new THREE.BufferAttribute(dirs, 3)); geo.setAttribute("seed", new THREE.BufferAttribute(seeds, 2));
    const points = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: `attribute vec2 seed; uniform mat3 uRot; uniform vec3 uC,uEye; uniform float uEdge,uR,uTime,uCount,uPx; varying float vA; varying vec2 vS;
        void main(){ vec3 o=normalize(position+.014*vec3(sin(uTime*.21+seed.x*40.),sin(uTime*.17+seed.x*70.),cos(uTime*.19+seed.x*90.))); vec3 n=uRot*o, p=uC+n*uR*1.003; float f=dot(n,normalize(uEye-p)), on=clamp((uCount-seed.y)*.04,0.,1.);
          vA=on*(smoothstep(.02,.22,f)+.16*smoothstep(-.1,-.5,f)); vS=seed; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=uPx*(4.8+3.6*fract(seed.x*17.))*(1.+(1.-on)*2.)*min(uR/.66,2.4)*mix(.6,1.,step(0.,f)); if(on<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `uniform float uAlpha; varying float vA; varying vec2 vS; void main(){ float a=vS.x*61.; vec2 p=gl_PointCoord-.5; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; vec2 d=abs(p)-vec2(.36,.14+.14*fract(vS.x*31.)); float m=1.-smoothstep(-.04,.1,max(d.x,d.y)); float k=fract(vS.x*7.3);
        vec3 c=k<.62?vec3(1.,.99,.95):k<.80?vec3(.55,.83,1.):k<.92?vec3(1.,.87,.42):vec3(1.,.66,.72); gl_FragColor=vec4(c,m*vA*uAlpha); }`,
    })); points.frustumCulled = false; points.renderOrder = 1; this.points = points; this.scene.add(points); points.visible = false;
    const shared = { uRot: u.uRot, uC: u.uC, uR: u.uR, uEye: u.uEye, uAlpha: u.uAlpha, uPx: u.uPx };
    this.shore = new Marks(shared, SHORE_PLACES, { low: [1, 0.3, 0.2], high: [0.35, 0.95, 0.85], base: 4, grow: 1.7, cap: 46 }); this.shore.set((p) => p[2]);
    this.algae = new Marks(shared, ALGAE_PLACES, { low: [0.75, 1, 0.2], high: [0.78, 1, 0.22], base: 7, grow: 4.2, cap: 44 }); this.scene.add(this.shore.points, this.algae.points);
    land.userData.ready = new Promise((done) => { const img = new Image(); img.onload = () => {
      const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, 1024, 512); const px = x.getImageData(0, 0, 1024, 512).data;
      const rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(977);
      for (let i = 0; i < N; ) { const y = rnd() * 2 - 1, a = rnd() * 2 * Math.PI, lat = Math.asin(y), col = Math.floor((a / (2 * Math.PI)) * 1024) % 1024, row = Math.min(511, Math.floor((0.5 - lat / Math.PI) * 512)); if (px[(row * 1024 + col) * 4] > 20) continue;
        const lon = a - Math.PI; dirs.set([Math.cos(lat) * Math.sin(lon), y, Math.cos(lat) * Math.cos(lon)], i * 3); seeds.set([rnd(), i], i * 2); i++; }
      geo.attributes.position.needsUpdate = geo.attributes.seed.needsUpdate = true; done(); }; img.src = "./land.webp"; }); this.ready = land.userData.ready;
  }
  setYear(year) { if (year === this.year) return; this.year = year; this.algae.set((p) => p[2][year] ?? 0); }
  turnHeat(dt) { // fade from one year's map to the next
    const u = this.u, want = heatMap(this.year); if (want && want !== u.tHeatB.value && (u.uTurn.value >= 1 || u.tHeatA.value === want)) { u.tHeatA.value = u.tHeatB.value; u.tHeatB.value = want; u.uTurn.value = 0; }
    u.uTurn.value = Math.min(1, u.uTurn.value + dt * 4.5); u.uSea.value += ((this.topic === "heat" ? 1 : 0) - u.uSea.value) * (1 - Math.exp(-dt * 5));
  }
  nearest() { return this.labels.reduce((best, l, i, all) => (l.front > all[best].front ? i : best), 0); }
  face(i, now) { // turn so a coast looks at you
    const c = this.coasts[i]; this.toPitch = c.lat * RAD; let y = -c.lon * RAD; while (y - this.yaw > Math.PI) y -= 2 * Math.PI; while (y - this.yaw < -Math.PI) y += 2 * Math.PI;
    this.toYaw = y; this.idle = 0; this.vel.set(0, 0); if (now) { this.yaw = y; this.pitch = this.toPitch; }
  }
  hit(ray) { return ray.intersectsSphere(new THREE.Sphere(this.pos, this.r * 1.12)); }
  grab(e) { this.idle = 0; this.held = [e.clientX, e.clientY]; this.vel.set(0, 0); }
  release() { this.held = null; }
  drag(e) { if (!this.held) return; this.vel.set((e.clientX - this.held[0]) * 0.0055, (e.clientY - this.held[1]) * 0.0055); this.toYaw = this.yaw += this.vel.x; this.toPitch = this.pitch = THREE.MathUtils.clamp(this.pitch + this.vel.y, -1.2, 1.2); this.held = [e.clientX, e.clientY]; }
  update(dt, t, still) {
    const near = 1 - Math.exp(-dt * 5); this.heat.forEach((h, i) => (this.u.uHeat.value[i] += (h - this.u.uHeat.value[i]) * near)); this.su.uCount.value += ((this.topic === "plastic" ? this.specks : 0) - this.su.uCount.value) * near;
    if (this.world && !this.held && !still && this.zoom === 0 && (this.idle += dt) > 1.5) this.toYaw += dt * 0.07; // turns slowly when left alone
    if (!this.held) { this.toYaw += this.vel.x; this.vel.multiplyScalar(Math.exp(-dt * 2.4)); const e = 1 - Math.exp(-dt * 4.5); this.yaw += (this.toYaw - this.yaw) * e; this.pitch += (this.toPitch - this.pitch) * e; }
    this.turnHeat(dt); for (const k of ["shore", "algae"]) this[k].points.visible = this[k].update(dt, this.topic === k) && this.world; this.u.uTime.value = t; this.u.uActive.value = this.active;
    this.pos.y = -0.02 + (still ? 0 : Math.sin(t * 1.3) * 0.05); this.water.ball.value.set(this.pos.x, this.pos.z, this.r, this.world ? 0 : 1);
    if (!this.world && !still && t > this.next) { this.next = t + 0.55 + Math.random() * 0.5; const a = Math.random() * 6.28; this.water.drop(this.pos.x + Math.cos(a) * this.r * 0.8, this.pos.z + Math.sin(a) * this.r * 0.8, 0.4, -0.02); }
  }
  render(renderer, main, t, hide = 0) {
    const size = renderer.getDrawingBufferSize(this.u.uRes.value);
    if (this.frame.image.width !== size.x || this.frame.image.height !== size.y) { this.frame.dispose(); this.frame = new THREE.FramebufferTexture(size.x, size.y); this.frame.minFilter = this.frame.magFilter = THREE.LinearFilter; this.u.tFrame.value = this.frame; }
    renderer.copyFramebufferToTexture(this.frame);
    const tall = innerWidth <= 820, a = innerWidth / innerHeight;
    if (!this.world) { // bobbing in the pool
      this.points.visible = false; this.draw(renderer, main, this.pos, this.r, Math.sin(t * 0.9) * 0.09, Math.cos(t * 0.7) * 0.07, (1 - hide * 1.5) * (1 - this.cover), true); return;
    }
    const cam = this.camera, z = this.zoom, k = z * z * (3 - 2 * z); cam.aspect = a; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const r0 = tall ? Math.min(0.42, a * 0.76) : Math.min(0.68, a * 0.4), r = r0 * Math.pow(9, k), c = 1 - Math.min(1, k * 1.6); // zooming brings the surface up to you
    const at = (this.at ??= new THREE.Vector3()).set((tall ? 0 : 0.3 * Math.min(a, 1.9)) * c, (tall ? 0.37 : 0.11) * c, r0 - r);
    this.points.visible = true; this.su.uPx.value = renderer.getPixelRatio() * (innerHeight / 900) * (tall ? 0.8 : 1); this.u.uPin.value = 0.036 * Math.pow(r0 / r, 0.75);
    this.draw(renderer, cam, at, r, 0, 0, 1 - this.cover, false);
    const n = new THREE.Vector3(), w = new THREE.Vector3();
    this.u.uPins.value.forEach((pin, i) => { n.set(pin.x, pin.y, pin.z).applyMatrix4(this.rot); w.copy(n).multiplyScalar(r).add(at); const front = n.dot(cam.position.clone().sub(w).normalize()); w.project(cam); this.labels[i] = { x: (w.x * 0.5 + 0.5) * innerWidth, y: (0.5 - w.y * 0.5) * innerHeight, front }; });
  }
  draw(renderer, cam, at, r, wx, wz, alpha, floating) {
    if (alpha <= 0) return; const u = this.u;
    this.look.lookAt(cam.position, at, cam.up); this.q.setFromRotationMatrix(this.look); // "front" means facing the viewer
    this.qt.setFromEuler(new THREE.Euler(this.pitch + wx, this.yaw, wz, "ZXY")); this.q.multiply(this.qt); this.rot.makeRotationFromQuaternion(this.q); u.uRot.value.setFromMatrix4(this.rot);
    this.mesh.position.copy(at); this.mesh.scale.setScalar(r * 1.02); u.uC.value.copy(at); u.uR.value = r; u.uEye.value.copy(cam.position); u.uRight.value.setFromMatrixColumn(cam.matrixWorld, 0); u.uUp.value.setFromMatrixColumn(cam.matrixWorld, 1);
    if (floating) u.uSun.value.copy(SUN); else u.uSun.value.set(-0.45, 0.62, 0.64).normalize();
    u.uFloat.value = floating ? 1 : 0; u.uLod.value = floating ? 3.4 : Math.max(0, (LITE ? 2.4 : 1.4) - this.zoom * 3); u.uAlpha.value = alpha; if (floating) u.uPin.value = 0.07; u.uEdge.value = floating ? 0.03 : 0.012 * Math.min(1, 0.75 / r);
    renderer.render(this.scene, cam);
  }
}
