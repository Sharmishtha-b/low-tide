import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { LITE } from "./quality.js";
import { L, DEPTH, SLANT, FULL, NOISE, SHORELINE } from "./glsl.js";

const SIM = LITE ? 128 : 384, SURF = LITE ? 256 : 768;

const rt = (size, opts = {}) => new THREE.WebGLRenderTarget(size, size, {
  type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false,
  wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
  minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...opts,
});

// Gentle wind waves: a fixed set of sines whose wavelengths divide the tile, so it repeats cleanly.
function waveSet(n = LITE ? 14 : 26) {
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out = [];
  while (out.length < n) {
    const t = out.length / (n - 1);
    const cycles = 4 * Math.pow(9, t); // long swells to short chop
    const a = 0.7 + (rnd() - 0.5) * (2.2 + t * 2.4);
    const ix = Math.round(Math.cos(a) * cycles), iz = Math.round(Math.sin(a) * cycles);
    if (!ix && !iz) continue;
    const k = (2 * Math.PI * Math.hypot(ix, iz)) / L;
    // Amplitude is set so each wave bends light by a similar amount, which gives a crisp caustic web.
    const focus = 0.02 + 0.06 * t + 0.21 * Math.exp(-((t - 0.52) ** 2) / 0.05);
    out.push(new THREE.Vector4(ix, iz, Math.sqrt(9.8 * k) * 0.3, (focus * (0.6 + rnd() * 0.8)) / (k * k * 0.25 * DEPTH)));
  }
  return out;
}

export class Water {
  constructor(renderer) {
    this.renderer = renderer;
    this.a = rt(SIM); this.b = rt(SIM);
    this.surface = rt(SURF);
    this.caustics = rt(SURF, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.drops = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0));
    const waves = waveSet();

    this.simQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tPrev: { value: null }, uDrops: { value: this.drops } },
      vertexShader: FULL,
      fragmentShader: /* glsl */ `
        uniform sampler2D tPrev; uniform vec4 uDrops[8]; varying vec2 vUv;
        void main(){
          vec2 e=vec2(1./${SIM}.,0.); vec4 c=texture2D(tPrev,vUv);
          float n=texture2D(tPrev,vUv+e).r+texture2D(tPrev,vUv-e).r+texture2D(tPrev,vUv+e.yx).r+texture2D(tPrev,vUv-e.yx).r;
          float v=c.g+(n*.25-c.r)*1.8; v*=.984;
          float h=(c.r+v)*.9985;
          for(int i=0;i<8;i++){ vec2 d=fract(vUv-uDrops[i].xy+.5)-.5; d*=${L}.; float r=length(d)/max(uDrops[i].z,.001); h+=uDrops[i].w*exp(-r*r*3.)*(1.-r*r*1.1); }
          gl_FragColor=vec4(h,v,max(c.b*.982,min(max(abs(v)-.0022,0.)*85.,1.)),1.); // the third number remembers recent movement, for the glowing water
        }`,
    }));

    this.surfQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tSim: { value: null }, uTime: { value: 0 }, uWaves: { value: waves } },
      vertexShader: FULL,
      fragmentShader: /* glsl */ `
        uniform sampler2D tSim; uniform float uTime; uniform vec4 uWaves[${waves.length}]; varying vec2 vUv;
        void main(){
          float h=0.; vec2 g=vec2(0.);
          for(int i=0;i<${waves.length};i++){ vec4 w=uWaves[i]; vec2 k=w.xy*6.2831853/${L}.; float p=dot(k,vUv*${L}.)-w.z*uTime+float(i)*1.7;
            h+=w.w*sin(p); g+=w.w*k*cos(p); }
          vec2 e=vec2(1./${SIM}.,0.); float s=${SIM}./(2.*${L}.);
          h+=texture2D(tSim,vUv).r;
          g+=vec2(texture2D(tSim,vUv+e).r-texture2D(tSim,vUv-e).r, texture2D(tSim,vUv+e.yx).r-texture2D(tSim,vUv-e.yx).r)*s;
          gl_FragColor=vec4(h,g,1.);
        }`,
    }));

    // Caustics: push a fine grid of light through the surface and see where it bunches up on the sand.
    const N = LITE ? 96 : 384, pad = 0.07, geo = new THREE.PlaneGeometry(1 + 2 * pad, 1 + 2 * pad, N, N);
    const mat = new THREE.ShaderMaterial({
      uniforms: { tSurface: { value: this.surface.texture } },
      vertexShader: /* glsl */ `
        uniform sampler2D tSurface; varying vec2 vOld;
        void main(){ vec2 u=position.xy+.5; vec2 g=texture2D(tSurface,u).yz; vOld=u*${SURF}.;
          vec2 q=u-g*.25*${DEPTH}/${L}.; gl_Position=vec4(q*2.-1.,0.,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vOld;
        void main(){ vec2 a=dFdx(vOld), b=dFdy(vOld); float i=abs(a.x*b.y-a.y*b.x); gl_FragColor=vec4(vec3(min(i,9.)),1.); }`,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
    this.causticScene = new THREE.Scene(); this.causticScene.add(mesh);
    this.cam = new THREE.Camera();
    this.queue = [];
    this.ball = { value: new THREE.Vector4(0, 0, 1, 0) }; // the glass globe: x, z, radius, how present it is
  }

  // x, z in world units
  drop(x, z, radius = 0.5, strength = 0.02) { if (this.queue.length < 40) this.queue.push([x / L + 0.5, z / L + 0.5, radius, strength]); }

  update(time, steps = 1) {
    const r = this.renderer;
    for (let step = 0; step < steps; step++) {
      for (let i = 0; i < 8; i++) { const d = this.queue.shift(); d ? this.drops[i].set(...d) : this.drops[i].set(0, 0, 1, 0); }
      this.simQuad.material.uniforms.tPrev.value = this.a.texture;
      r.setRenderTarget(this.b); this.simQuad.render(r);
      [this.a, this.b] = [this.b, this.a];
    }
    const u = this.surfQuad.material.uniforms; u.tSim.value = this.a.texture; u.uTime.value = time;
    r.setRenderTarget(this.surface); this.surfQuad.render(r);
    r.setRenderTarget(this.caustics); r.setClearColor(0x000000, 1); r.clear(); r.render(this.causticScene, this.cam);
    r.setRenderTarget(null);
  }
}

// Shared by everything under the water: sunlight is multiplied by the caustic pattern.
// Where the line between 1985 and now stands, in pixels from the left. Zero when nothing is being compared.
export const SPLIT = { value: 0 };

export function underwater(material, water, extra, key = "") {
  material.customProgramCacheKey = () => (extra ?? "") + key; // without this, three.js reuses the first shader for every coral
  material.onBeforeCompile = (s) => {
    s.uniforms.tCaustics = { value: water.caustics.texture }; s.uniforms.uBall = water.ball; s.uniforms.uSplit = SPLIT;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vO;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 wP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wP=instanceMatrix*wP;
        #endif
        vW=(modelMatrix*wP).xyz; vO=position;`);
    const lights = THREE.ShaderChunk.lights_fragment_begin.replace(
      "getDirectionalLightInfo( directionalLight, directLight );",
      "getDirectionalLightInfo( directionalLight, directLight );\n directLight.color *= sunThroughWater();");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW; varying vec3 vO; uniform sampler2D tCaustics; uniform vec4 uBall; uniform float uSplit;
        ${NOISE}
        vec3 sunThroughWater(){ if(vW.y>0.) return vec3(1.);
          float d=max(-vW.y,0.); vec2 u=(vW.xz-vec2(${SLANT[0]},${SLANT[1]})*d)/${L}.+.5; vec2 c=vec2(.00035,.0002);
          float b=(1.-clamp(d/${DEPTH},0.,1.))*2.2;
          vec3 k=vec3(texture2D(tCaustics,u-c,b).r,texture2D(tCaustics,u,b).r,texture2D(tCaustics,u+c,b).r);
          vec2 bp=(vW.xz-vec2(${SLANT[0]},${SLANT[1]})*d-uBall.xy)/uBall.z; float br=length(bp); // glass: a soft green shadow with a bright focus in the middle
          vec3 glass=mix(vec3(.42,.66,.58)-.18*smoothstep(.72,.94,br),vec3(2.3,2.5,2.2),exp(-br*br*11.)); glass=mix(glass,vec3(1.),smoothstep(.90,1.06,br));
          return mix(vec3(1.),k,.86)*mix(vec3(1.),glass,uBall.w);
        }`)
      .replace("#include <lights_fragment_begin>", lights);
    extra?.(s);
  };
  return material;
}

// Final pass: look down through the moving surface at the rendered pool.
export class Surface {
  constructor(water, target) {
    this.water = water;
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: target.texture }, tDepth: { value: target.depthTexture }, tSurface: { value: water.surface.texture },
        uInv: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
        uTime: { value: 0 }, uBoat: { value: new THREE.Vector4() }, uWarm: { value: 0 }, uDim: { value: 0 }, uWash: { value: 0 }, uAbsorb: { value: new THREE.Vector3() }, uDeep: { value: new THREE.Vector3() }, uCloud: { value: 0.085 }, uTall: { value: 0 }, uShore: { value: new THREE.Vector4(-99, -99, 0, 0) }, uSand: { value: new THREE.Vector3(1, 0.9, 0.8) }, uNight: { value: 0 }, uBloom: { value: 0 }, uOil: { value: 0 }, uMarsh: { value: 0 }, uGlow: { value: 0 }, tSim: { value: null }, uGain: { value: 0 }, uShade: { value: new THREE.Vector3(0.3, 0.36, 0.38) }, uAurora: { value: 0 }, uFlash: { value: new THREE.Vector4() }, uHole: { value: new THREE.Vector4(0, 0, 1, 0) }, uIce: { value: 0 }, uLoss: { value: 0 }, uSplit: { value: 0 }, uThen: { value: new THREE.Vector4() }, uShoreThen: { value: new THREE.Vector4(-99, -99, 0, 0) },
      },
      vertexShader: FULL,
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene,tDepth,tSurface,tSim; uniform float uGlow,uAurora,uIce; uniform vec4 uFlash,uHole,uBoat; uniform mat4 uInv,uVP; uniform vec3 uCam; uniform float uTime,uWarm,uDim,uTall,uWash,uCloud; uniform vec3 uShade,uAbsorb,uDeep,uSand; uniform vec4 uShore; uniform float uLoss,uSplit; uniform vec4 uThen,uShoreThen; uniform float uNight,uBloom,uGain,uOil,uMarsh; varying vec2 vUv;
        ${NOISE}
        ${SHORELINE}
        vec3 worldAt(vec2 uv){ vec4 p=uInv*vec4(uv*2.-1.,texture2D(tDepth,uv).r*2.-1.,1.); return p.xyz/p.w; }
        vec3 sky(vec3 d){
          float c=smoothstep(.42,.78,fbm(d.xz/max(d.y,.15)*1.1+uTime*.006));
          return mix(mix(vec3(.62,.82,.93),vec3(.30,.58,.80),clamp(d.y,0.,1.)),vec3(1.05,1.02,.98),c*.75);
        }
        // distance to the nearest crack between frozen plates
        float cracks(vec2 p){ vec2 ip=floor(p), f=fract(p), mr,mg; float md=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)), r=g+hash22(ip+g)-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
          md=8.; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(float(i),float(j)), r=g+hash22(ip+g)-f; if(dot(mr-r,mr-r)>.00001) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return md; }
        // one fork of lightning, as the water sees it
        float bolt(vec2 p, float seed){ float z=p.y+7., x=uFlash.y+(fbm(vec2(z*.55,seed))-.5)*4.2+(fbm(vec2(z*2.6,seed+5.))-.5)*1.1, d=abs(p.x-x); float a=.034/(d+.014); float z1=step(uFlash.w,z), x2=x+(z-uFlash.w)*.55+(fbm(vec2(z*1.8,seed+9.))-.5)*1.2; a+=z1*.010/(abs(p.x-x2)+.012); return a*smoothstep(13.,6.,z); }
        void main(){
          bool was=vUv.x<uSplit; float kWarm=was?uThen.x:uWarm, kLoss=was?uThen.y:uLoss, kBloom=was?uThen.z:uBloom, kOil=was?uThen.w:uOil; vec4 kShore=was?uShoreThen:uShore; // left of the line is 1985
          vec4 f=uInv*vec4(vUv*2.-1.,1.,1.); vec3 ray=normalize(f.xyz/f.w-uCam);
          vec3 P=uCam+ray*(uCam.y/max(-ray.y,.02));
          vec3 s=texture2D(tSurface,P.xz/${L}.+.5).xyz; vec2 g=s.yz;
          
          #ifdef ICE
          if(uIce>.003){ g*=1.-.97*uIce; }
          #endif
          vec3 N=normalize(vec3(-g.x,1.,-g.y));
          vec3 Q=worldAt(vUv); float dep=clamp(P.y-Q.y,0.,4.);
          vec4 q=uVP*vec4(Q+vec3(-g.x,0.,-g.y)*.22*dep,1.); vec2 d=q.xy/q.w*.5+.5-vUv; vec2 ed=min(vUv,1.-vUv); d*=smoothstep(0.,.07,min(ed.x,ed.y)); // calm at the edges, where there's nothing beyond to refract
          vec2 uv2=clamp(vUv+d,.001,.999); float above=smoothstep(.0,.03,Q.y); if(above<=0.&&worldAt(uv2).y>.0){ d=vec2(0.); uv2=vUv; } // things that stand out of the water are never bent
          vec3 col=vec3(texture2D(tScene,vUv+d*.97).r,texture2D(tScene,uv2).g,texture2D(tScene,vUv+d*1.03).b);
          vec3 Q2=worldAt(uv2); float t=distance(P,Q2);
          vec3 absorb=max(uAbsorb+kWarm*vec3(-.085,0.,.038),0.);
          vec3 deep=uDeep+kWarm*vec3(.15,0.,-.16);
          
          #ifdef HOLE
          if(uHole.w>.5){ float r=length(P.xz-uHole.xy)+(vnoise(P.xz*1.3)-.5)*.35, low=smoothstep(-1.2,-1.75,Q2.y), in1=smoothstep(uHole.z,uHole.z*.80,r); col*=mix(1.,mix(.62,.02,smoothstep(uHole.z*.97,uHole.z*.80,r)),low*in1); col=mix(col,vec3(.001,.018,.055),low*in1*.92); } // a drop too deep to see the bottom of
          #endif
          float scum=0.; // algae: green, murky water with denser streaks at the surface
          if(kBloom>.003){ vec2 w=P.xz*.34+vec2(vnoise(P.xz*.45+uTime*.03),vnoise(P.zx*.45-uTime*.025))*2.; float a=fbm(w), b=fbm(w*2.7+g*.8+4.); scum=smoothstep(1.02-kBloom*.62,1.12-kBloom*.3,a*1.15+b*.42);
            absorb+=vec3(.24,.06,.30)*kBloom; deep=mix(deep,vec3(.075,.20,.045)*(.75+.6*a),kBloom*.95); }
          float sh=1.-exp(-t*(uCloud+kBloom*(.16+.16*scum)));
          col=col*exp(-absorb*t)+deep*sh;
          if(kBloom>.003){ float f=.6+.8*fbm(P.xz*5.+g*2.); col=mix(col,vec3(.21,.34,.06)*f,scum*(.2+.6*kBloom)); }
          vec3 V=-ray; float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);
          vec3 R=reflect(ray,N); R.y=abs(R.y);
          col=mix(col,sky(R),clamp(fr*1.05,0.,.8));
          if(kOil>.003){ // crude oil: a rainbow film where it is thin, rust-brown streaks where it has thickened
            vec2 w=P.xz*.30+vec2(vnoise(P.xz*.5+uTime*.035),vnoise(P.zx*.5-uTime*.03))*2.4; float a=fbm(w+11.), b=fbm(w*vec2(1.2,3.1)+g*.7+2.);
            float film=smoothstep(.98-kOil*.62,1.12-kOil*.5,a+b*.5), thick=smoothstep(.57,.74,a*.62+b*.55)*kOil;
            vec3 bow=.5+.5*cos(6.2832*(a*3.2+b*1.6+g.x*1.2+vec3(0.,.33,.67))); bow=mix(vec3(dot(bow,vec3(.33))),bow,.55);
            col=mix(col,col*vec3(.50,.46,.44)+bow*vec3(.20,.19,.23),film*.82*kOil);
            float lump=vnoise(P.xz*5.+g*2.)*.6+vnoise(P.zx*13.+g*3.)*.35; col=mix(col,mix(vec3(.10,.035,.012),vec3(.46,.17,.045),lump*lump*1.7),thick*.93);
          }
          vec3 sun=normalize(vec3(-.50,.78,-.42));
          vec3 Nf=normalize(N+vec3(vnoise(P.xz*9.+uTime*1.1)-.5,0.,vnoise(P.zx*8.-uTime*1.3)-.5)*.07);
          vec3 Rf=reflect(ray,Nf);
          col+=vec3(1.,.97,.88)*(pow(max(dot(Rf,sun),0.),1800.)*5.+pow(max(dot(Rf,sun),0.),40.)*.05);
          
          #ifdef ICE
          if(uIce>.003){ // a frozen lake: black glass, white cracks, and bubbles held in it
            vec2 w=P.xz+vec2(fbm(P.xz*.7),fbm(P.zx*.7+4.))*1.1; float a=cracks(w*.34), b=cracks(w*1.05+8.), wide=.012+.05*pow(fbm(w*.5+3.),2.); vec2 deepw=w-ray.xz/max(-ray.y,.2)*.35;
            float wall=smoothstep(.16,.0,cracks(deepw*.34))*.30, crack=smoothstep(wide,wide*.2,a), thin=smoothstep(.022,.004,b)*step(.42,fbm(w*.9+12.)); float haze=smoothstep(.42,.75,fbm(w*1.6))*.16;
            vec2 bc=P.xz*3.1, bi=floor(bc), bv=fract(bc)-.5-(hash22(bi)-.5)*.5; float br=.10+.26*hash21(bi+4.), bl=length(bv), patch1=smoothstep(.50,.62,fbm(P.xz*.45+20.)); float bub=smoothstep(br,br*.72,bl)*(.35+.65*smoothstep(br*.3,br*.85,bl))*step(.35,hash21(bi+9.))*patch1;
            vec3 ic=col*vec3(.40,.62,.72)+vec3(.0,.035,.055); ic=mix(ic,vec3(.30,.66,.78),wall); ic=mix(ic,vec3(.78,.92,.97),haze+thin*.42); ic=mix(ic,vec3(.90,.97,1.),max(crack*.9,bub*.72)); float snow=smoothstep(.60,.72,fbm(P.xz*.5+vec2(31.,7.))+.12*fbm(P.xz*4.)); ic=mix(ic,vec3(.93,.96,.99)*(.86+.2*vnoise(P.xz*9.)),snow*.9); col=mix(col,ic,uIce); }
          #endif
          if(kShore.w>.5){ // a beach along the far side
            float swash=.07*sin(uTime*.75+P.x*.5)+.04*sin(uTime*1.2-P.x*1.1)+s.x*.5, k=shoreAt(P.x,kShore.x)+swash-P.z, k0=shoreAt(P.x,kShore.x)-P.z, old=shoreAt(P.x,kShore.y)-P.z;
            if(k>-2.6){
              vec2 q=P.xz; float m=fbm(q*.9+3.), e=.05, dune=uMarsh>.5||k<-.6?0.:(fbm(q*1.5+2.)-fbm(q*1.5+2.+vec2(e,e)*1.5))*smoothstep(-.6,-.2,k); float gr=hash21(floor(q*95.));
              vec3 dry=uSand*(.80+.16*m+dune*2.2)*(.94+.1*gr); dry=mix(dry,vec3(.50,.41,.32),step(.988,hash21(floor(q*42.)+5.))*.5);
              vec3 wet=dry*vec3(.60,.58,.56);
              col=mix(col,mix(wet*1.12,col,.42),smoothstep(-1.9,-.05,k)*.8); // the bottom comes up to meet you
              if(uMarsh>1.5&&k>-.2){ // mangroves: a dark mud bank pricked with breathing roots, then treetops seen from above
                vec2 b=q+vec2(.3,.1)*sin(uTime*.6+P.x*.7)*.05; float far=k0-.55-.35*fbm(vec2(P.x*.9,3.)); vec2 c=b*1.35, ip=floor(c); float crown=0., shade=0.;
                for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=ip+vec2(float(i),float(j)); float r=hash21(o+9.); vec2 v=c-o-.5-(vec2(hash21(o),hash21(o+31.))-.5)*.7; float R=.62+.25*r, l=length(v)/R, up=(1.-l*l)*(.7+.5*r); if(up>crown){ crown=up; shade=dot(v/R,vec2(-.5,-.6))+r*.5; } }
                float leaf=vnoise(b*17.)*.55+vnoise(b*39.+5.)*.45; vec3 tree=mix(vec3(.025,.055,.02),vec3(.20,.31,.09),clamp(crown*.7+shade*.45+(leaf-.5)*.9,0.,1.)); tree*=.7+.6*leaf;
                vec2 pc=b*7., pi=floor(pc), pv=fract(pc)-.5-(vec2(hash21(pi+3.),hash21(pi+17.))-.5)*.5; float on=step(.45,hash21(pi+23.)); float peg=smoothstep(.15,.08,length(pv))*on, dark=smoothstep(.16,.04,length(vec2(pv.x-.16,pv.y-.16)*vec2(.8,.8)))*on;
                vec3 mud=wet*(.75+.35*m); mud*=1.-.45*dark; mud=mix(mud,vec3(.34,.29,.22),peg); wet=mix(wet,mud,.8); dry=mix(mud,tree,smoothstep(-.05,.08,far+(crown-.3)*.35+(leaf-.5)*.12)); }
              else if(uMarsh>.5&&k>-.2){ // salt marsh: clumps of grass leaning in the wind, dark mud between them
                vec2 lean=vec2(.35,.12)*sin(uTime*.7+P.x*.9+P.z*.6)*.10; vec2 b=q+lean; float tuft=fbm(b*2.3+7.), blade=vnoise(vec2(b.x*34.+tuft*9.,b.y*7.))*.6+vnoise(vec2(b.x*71.-tuft*5.,b.y*13.+4.))*.4;
                float lit=tuft+(vnoise(b*4.6+vec2(.2,.16))-vnoise(b*4.6))*.3; vec3 grass=mix(vec3(.10,.16,.045),vec3(.42,.46,.15),clamp(blade*1.15+(tuft-lit)*3.2-.12,0.,1.)); grass=mix(grass,vec3(.58,.50,.26),smoothstep(.50,.66,m)*.5*blade);
                dry=mix(wet*.62,grass*1.25,smoothstep(.30,.42,tuft+.1*blade)); }
              vec3 land=mix(wet,dry,smoothstep(.10,.55,k0+.06*m)); 
              #ifdef BOAT
              if(uBoat.w>0.){ vec2 b=P.xz-uBoat.xy-vec2(.42,.36); float c=cos(uBoat.z), s1=sin(uBoat.z); b=vec2(c*b.x-s1*b.y,s1*b.x+c*b.y)/uBoat.w; land*=1.-.62*smoothstep(1.15,.78,length(b*vec2(5.4,1.95))); } // a stranded boat's shadow on the sand
              #endif
              col=mix(col,land,smoothstep(-.015,.03,k));
              float lace=smoothstep(.50,.72,fbm(vec2(P.x*3.4,P.z*4.+uTime*.12))); float foam=exp(-pow((k+.02)/.045,2.))*.9+smoothstep(-.42,-.03,k)*step(k,0.)*lace*.65; col=mix(col,vec3(.96,.99,.98),clamp(foam,0.,.92));
            }
            if(kShore.z>.01){ // 1984's line, and what changed since
              float between=uGain>.5?smoothstep(0.,.03,k0)*smoothstep(0.,.03,-old):smoothstep(0.,.03,old)*smoothstep(0.,.03,-k0);
              col=mix(col,uGain>.5?vec3(.20,.72,.64):vec3(.86,.22,.12),between*.30*kShore.z);
              float dash=smoothstep(.03,.012,abs(old))*smoothstep(.40,.44,abs(fract(P.x*1.25)-.5)*2.); col=mix(col,vec3(1.),dash*kShore.z*.95);
            }
          }
          if(above>0.) col=mix(col,texture2D(tScene,vUv).rgb,above);
          vec2 c=vUv-.5; col*=1.-dot(c,c)*.26;
          float gy=dot(col,vec3(.25,.6,.15)); col=max(mix(vec3(gy),col,mix(1.26,.48,kLoss)),0.); col*=mix(vec3(1.),vec3(.74,.75,.70),kLoss); /* a pool in trouble loses its colour and some of its light */ col=mix(col,col*vec3(.16,.27,.31)*mix(uShade,vec3(1.),smoothstep(.12,.62,uTall>.5?vUv.y:vUv.x)),uDim);
          col=mix(col,col*vec3(.085,.15,.25)+vec3(.0,.006,.016),uNight);
          
          #ifdef AURORA
          if(uAurora>.003){ // the northern lights, seen in the water as if in a mirror
            vec2 w=P.xz+N.xz*3.; vec3 au=vec3(0.); for(int i=0;i<3;i++){ float o=float(i)*3.1, line=-3.6+float(i)*2.7+1.5*sin(w.x*.21+uTime*.05+o)+1.1*(fbm(vec2(w.x*.22+o,uTime*.03))-.5)*4.; float up=(line-w.y)/(2.6+.9*sin(w.x*.3+o)); // each curtain has a sharp lower edge and fades upwards
              float body=smoothstep(-.06,.05,up)*exp(-max(up,0.)*3.4), rays=.12+1.15*vnoise(vec2(w.x*2.6+o*7.+sin(uTime*.1+o),uTime*.25))*(.6+.8*vnoise(vec2(w.x*7.,uTime*.5+o))), pulse=.55+.45*sin(uTime*.21+o+w.x*.25);
              au+=body*rays*pulse*mix(vec3(.06,.95,.45),vec3(.50,.14,.85),smoothstep(.25,1.1,up))*.95; }
            col=mix(col,col*vec3(.34,.40,.52),uAurora*.8*(1.-above)); col+=au*uAurora*(.50+.8*smoothstep(0.,.35,length(g)))*(1.-.85*above); }
          #endif
          
          #ifdef FLASH
          if(uFlash.x>.003){ float ref=bolt(P.xz+N.xz*1.5,uFlash.z); col+=vec3(.50,.58,.95)*uFlash.x*(.12+.12*fbm(P.xz*.4)+min(ref,2.6)*.80*(1.-above)); }
          #endif
          if(uGlow>.003){ // plankton that light up where the water moves
            float move=texture2D(tSim,P.xz/${L}.+.5).b; vec2 cell=P.xz*16.+g*5.; vec2 ic=floor(cell), v=fract(cell)-.5-(vec2(hash21(ic),hash21(ic+7.))-.5)*.7; float spark=smoothstep(.20,.0,length(v))*step(.45,hash21(ic+3.))*(.5+.5*sin(uTime*(2.+5.*hash21(ic+5.))+hash21(ic)*40.));
            float body=smoothstep(.04,1.,move), crest=smoothstep(.12,.36,length(g))*.045, swirl=smoothstep(.34,.72,fbm(P.xz*2.6+g*2.5+uTime*.08)), grain=.55+.9*vnoise(P.xz*21.+g*6.);
            col*=1.-.42*uGlow; col+=uGlow*(vec3(.0,.20,.62)*(body*(.16+1.05*swirl)*grain+crest)+vec3(.04,.62,.85)*body*body*body*swirl*.7+vec3(.35,.95,1.)*spark*(body*2.6+.07)); }
          if(uWash>.001){ // the tide: a sheet of foam that runs up the screen, then slides back
            float e=fbm(vec2(vUv.x*3.2,uTime*.22))*.16+fbm(vec2(vUv.x*11.,vUv.y*3.+uTime*.3))*.05;
            float into=uWash*1.34-.12+e-.1-vUv.y;
            vec2 fp=P.xz*.62+vec2(fbm(P.xz*.5+uTime*.10),fbm(P.zx*.5-uTime*.12))*2.2; fp.y-=uTime*.5;
            float lace=1.-abs(fbm(fp*1.5)*2.-1.); lace=smoothstep(.74,.97,lace)*.75+smoothstep(.5,.75,fbm(fp*3.6+7.))*.35;
            vec3 surf=mix(mix(uDeep,vec3(.55,.80,.80),.62),vec3(.97,1.,.99),clamp(lace+exp(-into*9.)*.95,0.,1.));
            col=mix(col,surf,smoothstep(0.,.035,into)); col*=1.-.28*smoothstep(-.10,0.,into)*(1.-step(0.,into));
          }
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.u = this.quad.material.uniforms;
  }
  render(renderer, camera, time) {
    const u = this.u; u.uTime.value = time; u.tSim.value = this.water.a.texture; u.uCam.value.copy(camera.position);
    u.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.uInv.value.copy(u.uVP.value).invert();
    this.quad.render(renderer);
  }
}
