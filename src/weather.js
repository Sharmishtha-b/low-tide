// What the sky does to the water: rain, lightning, northern lights, ice. Each place says what it has.
export class Weather {
  constructor(surface, water) { this.u = surface.u; this.m = surface.quad.material; this.water = water; this.coast = null; this.wait = 2; this.flash = 0; }
  enter(coast) { this.coast = coast; this.wait = 1.6; this.flash = 0; const u = this.u, h = coast.hole; u.uHole.value.set(...(h ?? [0, 0, 1]), h ? 1 : 0); const boat = coast.scenery?.find(([k]) => k === "wreck"); u.uBoat.value.set(3.6, -0.75, 1.05, boat ? 5.4 : 0); u.uIce.value = coast.ice ? 1 : 0; u.uAurora.value = coast.aurora ? 1 : 0; u.uFlash.value.x = 0; this.only({ HOLE: h, ICE: coast.ice, AURORA: coast.aurora, FLASH: coast.lightning, BOAT: boat }); }
  only(has) { const on = Object.keys(has).filter((k) => has[k]), key = on.join(); if (key === (this.key ?? "")) return; this.key = key; this.m.defines = Object.fromEntries(on.map((k) => [k, 1])); this.m.needsUpdate = true; } // the water shader carries only what this place needs
  leave() { this.coast = null; const u = this.u; u.uHole.value.w = u.uIce.value = u.uAurora.value = u.uFlash.value.x = 0; this.only({}); }
  update(dt, t, still) {
    const c = this.coast; if (!c) return;
    if (c.rain && !still) for (let i = Math.random() < (c.rain * dt * 60) % 1 ? -1 : 0; i < Math.floor(c.rain * dt * 60); i++) this.water.drop((Math.random() - 0.5) * 22, (Math.random() - 0.6) * 16, 0.16 + Math.random() * 0.1, -0.05 - Math.random() * 0.05);
    if (!c.lightning) return;
    // One strike every few seconds, with a soft rise and no rapid flicker.
    if (!still && (this.wait -= dt) < 0) { this.wait = 3.4 + Math.random() * 4; this.flash = 1; this.u.uFlash.value.set(0, (Math.random() - 0.35) * 11, Math.random() * 90, 2 + Math.random() * 3); }
    this.flash = Math.max(0, this.flash - dt * 0.95); const k = this.flash; this.u.uFlash.value.x = still ? 0.35 : k > 0.9 ? (1 - k) * 10 : (k / 0.9) ** 2;
  }
}
