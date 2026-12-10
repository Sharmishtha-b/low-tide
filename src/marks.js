import * as THREE from "three";

const RAD = Math.PI / 180;
// Round marks on the globe's surface. Each has a size that can fade from one year's value to the next.
export class Marks {
  constructor(shared, places, { low, high, base, grow, cap }) {
    const n = places.length, dirs = new Float32Array(n * 3); this.places = places; this.sign = new Float32Array(n);
    places.forEach(([lat, lon], i) => dirs.set([Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)], i * 3));
    this.from = new THREE.BufferAttribute(new Float32Array(n), 1); this.to = new THREE.BufferAttribute(new Float32Array(n), 1);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(dirs, 3)); geo.setAttribute("was", this.from); geo.setAttribute("now", this.to);
    this.u = { ...shared, uTurn: { value: 1 }, uShow: { value: 0 }, uLow: { value: new THREE.Vector3(...low) }, uHigh: { value: new THREE.Vector3(...high) } };
    this.points = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: `attribute float was,now; uniform mat3 uRot; uniform vec3 uC,uEye,uLow,uHigh; uniform float uR,uPx,uTurn,uShow; varying float vA; varying vec3 vC;
        void main(){ float v=mix(was,now,uTurn), m=sqrt(abs(v)); vec3 n=uRot*position, p=uC+n*uR*1.002; float f=dot(n,normalize(uEye-p));
          vC=v<0.?uLow:uHigh; vA=uShow*step(.001,m)*(smoothstep(.02,.25,f)+.14*smoothstep(-.1,-.5,f)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
          gl_PointSize=uPx*min(${base.toFixed(1)}+m*${grow.toFixed(2)},${cap.toFixed(1)})*min(uR/.66,3.)*mix(.5,1.,smoothstep(0.,.5,abs(f))); if(vA<=.001) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `uniform float uAlpha; varying float vA; varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float core=1.-smoothstep(.5,.62,r), halo=exp(-r*r*3.2)*(1.-smoothstep(.8,1.,r)); gl_FragColor=vec4(mix(vC,vec3(1.),.22*core*(1.-r)),max(core*.86,halo*.55)*vA*uAlpha); }`,
    })); this.points.frustumCulled = false; this.points.renderOrder = 1; this.points.visible = false;
  }
  set(valueOf) {
    const a = this.from.array, b = this.to.array, k = this.u.uTurn.value;
    for (let i = 0; i < a.length; i++) { a[i] = a[i] + (b[i] - a[i]) * k; b[i] = valueOf(this.places[i]); }
    this.from.needsUpdate = this.to.needsUpdate = true; this.u.uTurn.value = 0;
  }
  update(dt, on) { this.u.uTurn.value = Math.min(1, this.u.uTurn.value + dt * 4); const s = this.u.uShow; s.value += ((on ? 1 : 0) - s.value) * (1 - Math.exp(-dt * 6)); if (!on && s.value < 0.01) s.value = 0; return s.value > 0; }
}
