// Natural Earth land (public domain) -> a black and white map for the glass globe.
import { readFileSync } from "node:fs";
import sharp from "sharp";
const W = 4096, H = 2048, land = JSON.parse(readFileSync("data/raw/land50.json", "utf8"));
const at = ([lon, lat]) => `${(((lon + 180) / 360) * W).toFixed(1)} ${(((90 - lat) / 180) * H).toFixed(1)}`;
const ring = (r) => "M" + r.map(at).join("L") + "Z";
const d = land.features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)).map((p) => p.map(ring).join("")).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%"/><path d="${d}" fill="#fff" fill-rule="evenodd"/></svg>`;
const r = await sharp(Buffer.from(svg), { unlimited: true }).blur(1.1).webp({ quality: 88 }).toFile("public/land.webp");
console.log("land.webp", (r.size / 1024).toFixed(0), "KB");
