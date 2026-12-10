// A line down the pool: 1985 on the left of it, the chosen year on the right. Drag it, or use the arrow keys.
const el = document.querySelector("#split"), hear = document.querySelector("#hear"), [was, now] = el.querySelectorAll("p"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v) => Math.min(0.94, Math.max(0.06, v));

export const compare = {
  on: false, p: 0, to: 0, held: false, tour: 0, // p is how far across the screen the line stands, from 0 to 1
  start(to = 0.5) { if (this.on) return; this.on = true; this.to = to; if (still) this.p = to; el.hidden = false; },
  stop(now = false) { clearTimeout(this.tour); this.on = this.held = false; this.to = 0; if (now || still) { this.p = 0; el.hidden = true; } },
  // Slide to one side, then the other, then back to the middle: what the line does when the sound comes on.
  sweep() { if (still) return; clearTimeout(this.tour); const go = ([to, ms], ...rest) => { if (!this.on) return; this.to = to; if (rest.length) this.tour = setTimeout(() => go(...rest), ms); }; go([0.9, 3200], [0.1, 3200], [0.5, 0]); },
  say(a, b, name) { el.setAttribute("aria-label", name); for (const [p, [year, text]] of [[was, a], [now, b]]) { p.firstElementChild.textContent = year; p.lastElementChild.textContent = text; } el.setAttribute("aria-valuetext", `${a.join(", ")}. ${b.join(", ")}.`); },
  update(dt) {
    if (el.hidden) return; if (!this.held) this.p += (this.to - this.p) * (1 - Math.exp(-dt * (this.on ? 2.2 : 5)));
    if (!this.on && this.p < 0.004) { this.p = 0; el.hidden = true; return; }
    el.style.transform = hear.style.transform = `translateX(${(this.p * innerWidth).toFixed(1)}px)`; el.setAttribute("aria-valuenow", Math.round(this.p * 100));
    was.style.opacity = this.p < 0.12 ? 0 : 1; now.style.opacity = this.p > 0.88 ? 0 : 1;
  },
};
const move = (x) => { compare.p = compare.to = clamp(x / innerWidth); };
el.addEventListener("pointerdown", (e) => { if (!compare.on || e.button) return; e.preventDefault(); clearTimeout(compare.tour); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); compare.held = true; move(e.clientX); });
el.addEventListener("pointermove", (e) => compare.held && move(e.clientX));
for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(k, () => (compare.held = false));
el.addEventListener("keydown", (e) => { const d = { ArrowLeft: -0.04, ArrowDown: -0.04, ArrowRight: 0.04, ArrowUp: 0.04 }[e.key]; if (d) { e.preventDefault(); clearTimeout(compare.tour); compare.to = clamp(compare.to + d); } });
