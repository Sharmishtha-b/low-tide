// Waves made from filtered noise, so there's no audio file to download.
let ctx, out, on = false;
function start() {
  ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const len = ctx.sampleRate * 6, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let b = 0; for (let i = 0; i < len; i++) { b = (b + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = b * 4; } for (let i = 0; i < 4000; i++) d[i] = d[i] * (i / 4000) + d[len - 4000 + i] * (1 - i / 4000); }
  for (const [freq, q, vol, rate, depth] of [[320, 0.4, 0.55, 0.085, 0.3], [1300, 0.5, 0.13, 0.11, 0.1]]) {
    const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; n.playbackRate.value = 0.8 + rate;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = vol;
    const lfo = ctx.createOscillator(), a = ctx.createGain(); lfo.frequency.value = rate; a.gain.value = depth; lfo.connect(a).connect(g.gain); n.connect(f).connect(g).connect(out); n.start(); lfo.start();
  }
}
export function toggleSound() { if (!ctx) start(); on = !on; ctx.resume(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.5); return on; }
// The years as music: five notes to the octave, higher for worse years. Dangerous years get a rough edge.
export function note(v, kind) {
  if (!on || v === null) return; const t = ctx.currentTime, n = Math.round(v * 14), f = 196 * 2 ** (Math.floor(n / 5) + [0, 2, 4, 7, 9][n % 5] / 12), g = ctx.createGain(); g.connect(ctx.destination);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
  for (const [times, type, vol] of [[1, "sine", 1], [2.01, "sine", 0.25], ...(kind === "hot" ? [[1.414, "triangle", 0.5], [0.5, "sawtooth", 0.16]] : [])]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * times; a.gain.value = vol; o.connect(a).connect(g); o.start(t); o.stop(t + 1.35); }
}
// Living reefs crackle, mostly from snapping shrimp. Fewer healthy corals, fewer snaps.
// Each snap comes from a spot across the screen, so when the line is down the pool you hear each side from its own side.
let left = 0, right = 0, line = 0, snaps = 0;
export const hearLine = (p) => (line = p);
export function crackle(then, now) { left = then; right = now; if (!snaps) snaps = setInterval(() => { if (!on || document.hidden) return; for (let i = 0; i < 4; i++) { const x = Math.random(); if (Math.random() < (x < line ? left : right) * 0.55) snap(ctx.currentTime + Math.random() * 0.1, x); } }, 100); }
function snap(t, x) {
  const n = 220, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 26);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = b; f.type = "bandpass"; f.frequency.value = 2500 + Math.random() * 4500; f.Q.value = 1.2; g.gain.value = 0.03 + Math.random() ** 3 * 0.22; p.pan.value = x * 1.7 - 0.85; s.connect(f).connect(g).connect(p).connect(ctx.destination); s.start(t);
}
export function plop(size = 1) {
  if (!on) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = (420 + Math.random() * 160) / size;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.25);
}
