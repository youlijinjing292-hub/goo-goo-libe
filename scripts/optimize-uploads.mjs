// 担当者が Pages CMS でアップロードした写真（public/uploads）を、公開用に軽くする（ビルド時だけ。リポジトリの元画像は変えない）。
// 長辺1600pxまで縮小し、JPEG/PNG/WebP を品質80で再圧縮する。2000px を超える写真は警告を出す。
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const DIR = path.resolve(import.meta.dirname, '..', 'public/uploads');
async function walk(d) {
  const out = [];
  for (const e of await fs.readdir(d, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...(await walk(p))); else if (/\.(jpe?g|png|webp)$/i.test(e.name)) out.push(p);
  }
  return out;
}
let n = 0;
for (const file of await walk(DIR)) {
  const buf = await fs.readFile(file);
  const meta = await sharp(buf).metadata();
  const long = Math.max(meta.width ?? 0, meta.height ?? 0);
  if (long > 2000) console.warn(`[uploads] 大きな写真です（${long}px）：${path.relative(DIR, file)}`);
  if (long <= 1600 && buf.length < 400_000) continue;
  let img = sharp(buf).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true });
  const ext = path.extname(file).toLowerCase();
  img = ext === '.png' ? img.png({ quality: 80, compressionLevel: 9, palette: true }) : ext === '.webp' ? img.webp({ quality: 80 }) : img.jpeg({ quality: 80, mozjpeg: true });
  await fs.writeFile(file, await img.toBuffer());
  n++;
}
console.log(`[uploads] ${n}枚を軽くしました`);
