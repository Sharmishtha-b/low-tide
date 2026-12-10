import * as THREE from "three";

// One small map of the sea's heat stress per year (1986 to 2025). White means 25 degree-weeks or more.
const W = 1200, H = 600, FIRST = 1986, LAST = 2025, maps = {};
const make = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
export const blank = make(new Uint8Array(4), 2, 2);
export const hasHeatMap = (year) => year >= FIRST && year <= LAST;
export const heatMap = (year) => maps[year] ?? (hasHeatMap(year) ? null : blank);

export async function loadHeatMaps(first) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true }); x.setTransform(1, 0, 0, -1, 0, H); // rows from the south up
  const years = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i).sort((a, b) => (b === first) - (a === first));
  for (const year of years) {
    const img = await createImageBitmap(await (await fetch(`./heat/${year}.webp`)).blob()); x.drawImage(img, 0, 0); img.close();
    const px = x.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H); for (let i = 0; i < out.length; i++) out[i] = px[i * 4];
    maps[year] = make(out, W, H);
  }
}
