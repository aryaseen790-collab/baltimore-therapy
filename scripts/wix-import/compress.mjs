// Shrink downloaded service photos: opaque PNGs become JPEGs (max 1600px), others are recompressed.
import sharp from 'sharp';
import { readdir, readFile, writeFile, unlink } from 'node:fs/promises';
const dir = 'src/assets/services/';
const renames = {};
for (const f of (await readdir(dir)).filter((f) => f.endsWith('.png'))) {
  const buf = await readFile(dir + f);
  const s = sharp(buf);
  const { width, hasAlpha } = await s.metadata();
  const stats = await s.stats();
  const opaque = !hasAlpha || stats.isOpaque;
  const img = sharp(buf).resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true });
  if (opaque) {
    const nf = f.replace(/\.png$/, '.jpg');
    await writeFile(dir + nf, await img.flatten({ background: '#fff' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer());
    await unlink(dir + f); renames[f] = nf;
  } else {
    const out = await img.png({ compressionLevel: 9, effort: 10 }).toBuffer();
    if (out.length < buf.length) await writeFile(dir + f, out);
  }
}
// Point the page data at the new .jpg names.
for (const f of (await readdir('src/data/services')).filter((f) => f.endsWith('.json'))) {
  let s = await readFile('src/data/services/' + f, 'utf8');
  for (const [a, b] of Object.entries(renames)) s = s.replaceAll(`"${a}"`, `"${b}"`);
  await writeFile('src/data/services/' + f, s);
}
console.log(Object.keys(renames).length, 'png -> jpg');
