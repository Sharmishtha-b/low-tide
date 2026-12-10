// Grow two sea fans (space colonisation) and save them as masks. Slow, so it runs once here, not in the browser.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

function fanTexture(seed) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const S = 1024, lines = [];
  const line = (a, b, w) => lines.push(`<path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}" stroke-width="${w.toFixed(1)}"/>`);
  const base = [S / 2, S * 0.985], tips = [], inside = (x, y) => {
    const dx = (x - S / 2) / (S * 0.47), dy = (y - S * 0.47) / (S * 0.46), a = Math.atan2(dy, dx);
    return dx * dx + dy * dy < 1 + 0.07 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 11 + seed * 2);
  };
  const pts = []; // space colonisation
  for (let i = 0; i < 5200; i++) { const x = rnd() * S, y = rnd() * S; if (inside(x, y)) pts.push([x, y]); }
  const nodes = [{ x: base[0], y: base[1], p: -1, w: 1 }], cell = 26, grid = new Map(), key = (x, y) => ((x / cell) | 0) + "," + ((y / cell) | 0);
  const put = (i) => { const k = key(nodes[i].x, nodes[i].y); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }; put(0);
  for (let i = 0; i < 8; i++) { nodes.push({ x: base[0] + (rnd() - 0.5) * 4, y: base[1] - (i + 1) * 12, p: nodes.length - 1, w: 1 }); put(nodes.length - 1); }
  let alive = pts;
  for (let it = 0; it < 260 && alive.length; it++) {
    const pull = new Map(), rest = [];
    for (const p of alive) {
      let best = -1, bd = it < 40 ? 1e9 : 90 * 90; const cx = (p[0] / cell) | 0, cy = (p[1] / cell) | 0;
      for (let r = 0; r <= 4; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r)
        for (const n of grid.get(cx + i + "," + (cy + j)) ?? []) { const d = (nodes[n].x - p[0]) ** 2 + (nodes[n].y - p[1]) ** 2; if (d < bd) { bd = d; best = n; } }
      if (best < 0 && it < 40) for (let n = 0; n < nodes.length; n++) { const d = (nodes[n].x - p[0]) ** 2 + (nodes[n].y - p[1]) ** 2; if (d < bd) { bd = d; best = n; } }
      if (bd < 90) continue; rest.push(p);
      if (best >= 0) { const l = Math.sqrt(bd), v = pull.get(best) ?? [0, 0]; v[0] += (p[0] - nodes[best].x) / l; v[1] += (p[1] - nodes[best].y) / l; pull.set(best, v); }
    }
    for (const [n, v] of pull) { const l = Math.hypot(...v) || 1; nodes.push({ x: nodes[n].x + (v[0] / l) * 8 + (rnd() - 0.5) * 2.4, y: nodes[n].y + (v[1] / l) * 8 + (rnd() - 0.5) * 2.4, p: n, w: 0.35 }); put(nodes.length - 1); }
    alive = rest; if (nodes.length > 9000) break;
  }
  for (let i = nodes.length - 1; i > 0; i--) if (nodes[i].p >= 0) nodes[nodes[i].p].w += nodes[i].w;
  for (let i = 1; i < nodes.length; i++) { const n = nodes[i], q = nodes[n.p]; line(q, n, Math.min(30, 5.2 + Math.sqrt(n.w) * 0.5)); }
  // the fine cross-net that joins neighbouring branches
  for (let i = 1; i < nodes.length; i += 1) { const n = nodes[i]; if (rnd() > 0.5) continue; const cx = (n.x / cell) | 0, cy = (n.y / cell) | 0; let best = null, bd = 30 * 30;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const m of grid.get(cx + a + "," + (cy + b)) ?? []) { const d = (nodes[m].x - n.x) ** 2 + (nodes[m].y - n.y) ** 2; if (d > 120 && d < bd && m !== n.p && nodes[m].p !== i) { bd = d; best = nodes[m]; } }
    if (best) line(n, best, 4.2); }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="100%" height="100%" fill="#000"/><g stroke="#fff" stroke-linecap="round">${lines.join("")}</g></svg>`;
}


mkdirSync("public/fans", { recursive: true });
for (const [name, seed] of [["a", 7], ["b", 23]]) { const r = await sharp(Buffer.from(fanTexture(seed))).webp({ quality: 82 }).toFile(`public/fans/${name}.webp`); console.log(name, (r.size / 1024).toFixed(0) + " KB"); }
