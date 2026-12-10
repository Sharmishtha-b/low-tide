// One clean strip of bark from Poly Haven's root_cluster_01 (CC0) -> the surface for the mangrove roots grown in src/roots.js.
import sharp from "sharp";
const strip = { left: 1170, top: 322, width: 560, height: 96 };
for (const [from, to] of [["diff", "bark"], ["nor_gl", "bark-normal"]]) {
  const info = await sharp(`data/raw/root_cluster_01/textures/root_cluster_01_${from}_2k.jpg`).extract(strip).resize(1024, 256, { fit: "fill" }).webp({ quality: 88 }).toFile(`public/models/${to}.webp`);
  console.log(to, Math.round(info.size / 1024), "KB");
}
