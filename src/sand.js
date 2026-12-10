import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { LITE } from "./quality.js";
import { DEPTH, FULL, NOISE } from "./glsl.js";
import { underwater } from "./water.js";

const AREA = 32, RES = LITE ? 1024 : 2560, TW = 2048, TH = 768;

// The sand is a height map. Words are pressed into it, and wash away when they change.
export class Sand {
  constructor(renderer, water) {
    this.renderer = renderer; this.toneA = { value: new THREE.Vector3(0.93, 0.77, 0.62) }; this.toneB = { value: new THREE.Vector3(1, 0.91, 0.81) };
    this.height = new THREE.WebGLRenderTarget(RES, RES, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.canvases = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = TW; c.height = TH; return c; });
    this.tex = this.canvases.map((c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; });
    this.mix = 1; this.target = 1; this.word = ""; this.next = null;
    this.rect = new THREE.Vector4(0, 2.7, 9.2, 9.2 * (TH / TW)); // centre x, z, width, height
    this.base = new THREE.WebGLRenderTarget(RES, RES, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const bake = new FullScreenQuad(new THREE.ShaderMaterial({
      vertexShader: FULL,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; ${NOISE}
        void main(){
          vec2 p=(vUv-.5)*${AREA}.;
          float mound=(fbm(p*.22+4.)-.5)*.62+(fbm(p*.7)-.5)*.12;
          vec2 w=p+vec2(fbm(p*.45+9.),fbm(p*.45+31.))*2.6;
          float ph=dot(w,vec2(.42,.91))*5.4+fbm(p*1.1)*2.2; float rip=pow(.5+.5*sin(ph),1.7);
          float amt=smoothstep(.30,.66,fbm(p*.33+17.));
          float calm=1.-.85*smoothstep(1.,.55,length((p-vec2(-1.2,1.9))/vec2(5.6,2.4)));
          gl_FragColor=vec4(mound+rip*.052*amt*calm+(fbm(p*9.)-.5)*.012, fbm(p*5.+2.),0.,1.);
        }`,
    }));
    renderer.setRenderTarget(this.base); bake.render(renderer); renderer.setRenderTarget(null); bake.dispose();

    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tBase: { value: this.base.texture }, tA: { value: this.tex[0] }, tB: { value: this.tex[1] }, uMix: { value: 1 }, uRect: { value: this.rect } },
      vertexShader: FULL,
      fragmentShader: /* glsl */ `
        uniform sampler2D tBase,tA,tB; uniform float uMix; uniform vec4 uRect; varying vec2 vUv;
        float word(sampler2D t, vec2 p){ vec2 u=(p-uRect.xy)/uRect.zw+.5; u.y=1.-u.y; vec2 e=step(vec2(0.),u)*step(u,vec2(1.)); return texture2D(t,u).r*e.x*e.y; }
        void main(){
          vec2 p=(vUv-.5)*${AREA}.;
          vec2 bs=texture2D(tBase,vUv).rg; float h=bs.r;
          float a=word(tA,p), b=word(tB,p); float n=bs.g;
          float ka=a*smoothstep(0.,.5,1.-uMix*1.5+n*.5-.0), kb=b*smoothstep(.35,1.,uMix*1.3+(n-.5)*.5);
          float k=max(uMix>.999?0.:ka,kb);
          h-=k*.15; h+=smoothstep(.02,.25,k)*smoothstep(.75,.25,k)*.035;
          gl_FragColor=vec4(h,0.,0.,1.);
        }`,
    }));
    const mat = underwater(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), water, (s) => {
      s.uniforms.tH = { value: this.height.texture }; s.uniforms.uSandA = this.toneA; s.uniforms.uSandB = this.toneB;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform sampler2D tH;")
        .replace("#include <begin_vertex>", `vec3 transformed=position; transformed.y+=texture2D(tH,position.xz/${AREA}.+.5).r;`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D tH; uniform vec3 uSandA,uSandB; float sandH(vec2 p){ return texture2D(tH,p/" + AREA + ".+.5).r; }")
        .replace("#include <color_fragment>", `
          float gr=hash21(floor(vW.xz*150.)), gr2=hash21(floor(vW.xz*61.+7.)); float hh=sandH(vW.xz);
          float e0=.07; float cav=clamp((sandH(vW.xz+vec2(e0,0.))+sandH(vW.xz-vec2(e0,0.))+sandH(vW.xz+vec2(0.,e0))+sandH(vW.xz-vec2(0.,e0))-4.*hh)*5.,-.35,.6);
          vec3 sc=mix(uSandA,uSandB,vnoise(vW.xz*1.1));
          sc*=.90+.16*gr; sc=mix(sc,vec3(.55,.43,.33),step(.965,gr2)*.45); sc=mix(sc,vec3(1.),step(.985,gr)*.5);
          sc*=1.-cav*.75; diffuseColor.rgb=sc;`)
        .replace("#include <normal_fragment_maps>", `
          { float e=.016; vec2 p=vW.xz; vec3 n=normalize(vec3(sandH(p-vec2(e,0.))-sandH(p+vec2(e,0.)),2.*e,sandH(p-vec2(0.,e))-sandH(p+vec2(0.,e))));
            n.xz+=(hash22(floor(p*150.))-.5)*.22; normal=normalize((viewMatrix*vec4(normalize(n),0.)).xyz); }`);
    });
    const geo = new THREE.PlaneGeometry(AREA, AREA, LITE ? 64 : 160, LITE ? 64 : 160).rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.position.y = -DEPTH; this.mesh.receiveShadow = true;
  }

  paint(canvas, text) {
    const c = canvas.getContext("2d"); c.filter = "none"; c.fillStyle = "#000"; c.fillRect(0, 0, TW, TH);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.filter = "blur(7px)";
    let size = 560; const font = () => (c.font = `500 ${size}px "Newsreader Variable", Georgia, serif`);
    font(); while (c.measureText(text).width > TW * 0.9) { size -= 10; font(); }
    c.fillText(text, TW / 2, TH / 2 + size * 0.04); c.filter = "none";
  }

  tone([a, b]) { this.toneA.value.set(...a); this.toneB.value.set(...b); }

  write(text) { if (text !== (this.next ?? this.word)) this.next = text; }

  place(x, z, width) { this.rect.set(x, z, width, width * (TH / TW)); this.dirty = true; }

  update(dt, still) {
    if (this.next !== null && this.mix >= 1) {
      this.canvases.reverse(); this.tex.reverse();
      this.paint(this.canvases[1], this.next); this.tex[1].needsUpdate = true; this.tex[0].needsUpdate = true;
      const u = this.quad.material.uniforms; u.tA.value = this.tex[0]; u.tB.value = this.tex[1];
      this.word = this.next; this.next = null; this.mix = still ? 1 : 0; this.dirty = true;
    }
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt * (this.next !== null ? 6 : 1.9)); this.dirty = true; }
    if (!this.dirty) return;
    this.dirty = false; this.quad.material.uniforms.uMix.value = this.mix;
    this.renderer.setRenderTarget(this.height); this.quad.render(this.renderer); this.renderer.setRenderTarget(null);
  }
}
