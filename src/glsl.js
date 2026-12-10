export const L = 24; // side of the simulated water tile, in world units
export const DEPTH = 2.3; // water depth over the sand
export const SLANT = [0.42, 0.3]; // how far sunlight travels sideways per unit of depth

export const NOISE = /* glsl */ `
uvec2 pcg(uvec2 v){ v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return v; }
vec2 hash22(vec2 p){ return vec2(pcg(uvec2(ivec2(p)+32768)))/4294967295.; }
float hash21(vec2 p){ return hash22(p).x; }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
float noise3(vec3 p){ return (vnoise(p.xy*1.0+p.z*.71)+vnoise(p.yz*1.03+p.x*.67+9.)+vnoise(p.zx*.97+p.y*.73+21.))/3.; }
`;

export const FULL = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

// The waterline wanders. The beach and the lights on it both follow this.
export const SHORELINE = /* glsl */ `float shoreAt(float x, float z){ return z+(vnoise(vec2(x*.34+5.,3.))-.5)*.75+(vnoise(vec2(x*1.3,9.))-.5)*.16; }`;
