// Smithsonian scans (CC0) -> centred, unit-sized, web-friendly GLBs with a light version for repeats.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { weld, simplify, textureCompress, draco, dedup, prune, cloneDocument } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "draco3d.encoder": await draco3d.createEncoderModule(),
});
await MeshoptSimplifier.ready;

// Usage: npm run models            (all)   or   npm run models -- needle hood
const all = ["elkhorn", "staghorn", "brain", "needle", "hood", "galaxy", "mushroom", "table", "honeycomb", "starfish", "clamshell", "lobster", "suncoral", "cauliflower", "oyster", "oysterpipe", "oysterpipe2", "oysterteeth", "bluecrab"], picked = process.argv.slice(2);
for (const name of picked.length ? picked : all) {
  const doc = await io.read(`data/raw/${name}.glb`);
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute("POSITION");
    const min = pos.getMin([]), max = pos.getMax([]);
    const c = min.map((v, i) => (v + max[i]) / 2);
    const s = 1 / Math.max(...max.map((v, i) => v - min[i]));
    const a = pos.getArray(), out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = (a[i] - c[i % 3]) * s;
    pos.setArray(out).setNormalized(false);
  }
  for (const [suffix, ratio, size] of [["", 0.3, 2048], ["-far", 0.065, 1024]]) {
    const d = cloneDocument(doc);
    await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, (ratio * 150000) / (doc.getRoot().listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3)), error: 0.012 }),
      textureCompress({ encoder: sharp, targetFormat: "webp", resize: [size, size], quality: 84 }), dedup(), prune(), draco());
    const glb = await io.writeBinary(d);
    await (await import("node:fs/promises")).writeFile(`public/models/${name}${suffix}.glb`, glb);
    const p = d.getRoot().listMeshes()[0].listPrimitives()[0];
    console.log(name + suffix, (glb.length / 1e6).toFixed(2), "MB", p.getIndices().getCount() / 3, "tris");
  }
}
