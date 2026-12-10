// Animal photos from Wikimedia Commons -> src/animals/<id>.webp, cropped 4:3. Names and credits live in src/animals.js.
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import sharp from "sharp";
const text = await readFile("src/animals.js", "utf8"), raw = "data/raw/photos";
await mkdir(raw, { recursive: true }); await mkdir("src/animals", { recursive: true });
for (const [, id, rest] of text.matchAll(/\{ id: "(\w+)"([\s\S]*?)alt:/g)) {
  const name = rest.match(/photo: \["([^"]+)"/)[1], path = `${raw}/${id}.jpg`;
  if (!(await access(path).then(() => true, () => false))) {
    const res = await fetch(`https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodeURIComponent(name)}?width=1280`, { headers: { "User-Agent": "low-tide-photo-fetch/1.0" } });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) throw new Error(`${id}: ${res.status} ${res.headers.get("content-type")}`);
    await writeFile(path, Buffer.from(await res.arrayBuffer())); await new Promise((r) => setTimeout(r, 800));
  }
  const m = await sharp(path).metadata(), out = await sharp(path).resize(1000, 750, { fit: "cover", position: "centre" }).webp({ quality: 80 }).toFile(`src/animals/${id}.webp`);
  console.log(id, `${m.width}x${m.height} ${m.format}`, "->", Math.round(out.size / 1024), "KB");
}
