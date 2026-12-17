// ビルド後の自動検査。1つでも失敗があれば終了コード1（GitHub Actions では公開しない）。
// 1) 全HTMLの内部リンク・画像・PDFが存在するか（_redirects で転送されるものも可）
// 2) 構造化データ（JSON-LD）が読めて、必須項目があるか
// 3) 各ページに title・meta description・canonical・H1（1つだけ）があるか
// 4) 旧サイトの全URL（固定ページ27・お知らせ62・活動レポート687）に新サイトで到達できるか
// 6) 安全：CMS から入った危ないリンク（javascript: など）・命令（<script> など）・ファイル（SVG・HTML など）がないか
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const errors = [];
const warns = [];

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p))); else out.push(p);
  }
  return out;
}
const files = await walk(DIST);
const fileSet = new Set(files.map((f) => '/' + path.relative(DIST, f).split(path.sep).join('/')));
const htmlFiles = files.filter((f) => f.endsWith('.html'));

// _redirects
const redirects = (await fs.readFile(path.join(DIST, '_redirects'), 'utf8')).split('\n')
  .filter((l) => l.trim() && !l.startsWith('#')).map((l) => { const [from, to] = l.trim().split(/\s+/); return { from, to }; });
function redirectTarget(p) {
  for (const r of redirects) {
    if (r.from.endsWith('/*') ? p.startsWith(r.from.slice(0, -1)) : r.from === p) return r.to;
  }
  return null;
}
function exists(p) {
  let u = decodeURI(p.split('#')[0].split('?')[0]);
  if (!u) return true;
  if (fileSet.has(u)) return true;
  if (fileSet.has(u.replace(/\/?$/, '/index.html'))) return true;
  if (fileSet.has(u + '.html')) return true;
  const t = redirectTarget(u);
  return t ? exists(t) : false;
}

let linkCount = 0;
for (const f of htmlFiles) {
  const rel = '/' + path.relative(DIST, f).split(path.sep).join('/');
  const html = await fs.readFile(f, 'utf8');
  // 1) リンク・画像
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const u = m[1].replace(/&amp;/g, '&');
    if (!u.startsWith('/') || u.startsWith('//')) continue;
    linkCount++;
    if (!exists(u)) errors.push(`リンク切れ: ${rel} → ${u}`);
  }
  for (const m of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const part of m[1].split(',')) { const u = part.trim().split(/\s+/)[0]; if (u.startsWith('/') && !exists(u)) errors.push(`画像なし: ${rel} → ${u}`); }
  }
  // 6) 安全：危ないリンク・イベント属性・埋め込みタグ
  for (const m of html.matchAll(/\s(?:href|src|action|formaction|xlink:href)\s*=\s*"([^"]*)"/gi)) {
    const u = m[1]
      .replace(/&#x([0-9a-f]+);?/gi, (_x, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);?/g, (_x, d) => String.fromCodePoint(Number(d)))
      .replace(/&colon;/gi, ':').replace(/&tab;|&newline;/gi, '')
      .replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
    if (/^(javascript|vbscript|data):/.test(u)) errors.push(`危ないリンク: ${rel} → ${m[1].slice(0, 60)}`);
  }
  for (const m of html.matchAll(/<[a-z][^<>]*?\son[a-z]+\s*=/gi)) errors.push(`命令を含む属性（on〜=）: ${rel} → ${m[0].slice(0, 60)}`);
  for (const m of html.matchAll(/<(iframe|object|embed|base|frame|meta\s+http-equiv)[\s>][^>]*/gi)) {
    // アクセスのページの地図（Googleマップの埋め込み）だけは使ってよい
    if (m[1].toLowerCase() === 'iframe' && /\ssrc="https:\/\/(maps|www)\.google\.com\/maps[?\/][^"]*"/.test(m[0])) continue;
    errors.push(`使えないタグ <${m[1]}>: ${rel}`);
  }

  if (rel === '/404.html' || rel.startsWith('/contact/thanks')) continue;
  // 3) メタ情報
  if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`titleなし: ${rel}`);
  if (!/<meta name="description" content="[^"]+"/.test(html)) errors.push(`descriptionなし: ${rel}`);
  if (!/<link rel="canonical" href="https:\/\/www\.goo-goo-libe\.jp\/[^"]*"/.test(html)) errors.push(`canonicalなし: ${rel}`);
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) errors.push(`H1が${h1}個: ${rel}`);
  // 2) JSON-LD
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) errors.push(`JSON-LDなし: ${rel}`);
  for (const b of blocks) {
    let data;
    try { data = JSON.parse(b[1]); } catch (e) { errors.push(`JSON-LDが読めない: ${rel} (${e.message})`); continue; }
    for (const n of data['@graph'] || [data]) {
      const t = n['@type'];
      const need = { Event: ['name', 'startDate', 'location'], BreadcrumbList: ['itemListElement'], FAQPage: ['mainEntity'], BlogPosting: ['headline', 'datePublished'], NGO: ['name', 'address', 'url'], BookStore: ['name', 'address'], Library: ['name', 'address'] }[t] || [];
      for (const k of need) if (n[k] === undefined || n[k] === null || n[k] === '') errors.push(`JSON-LD ${t} に ${k} がない: ${rel}`);
    }
  }
}

// 4) 旧URLの到達
const legacyDir = path.join(ROOT, 'src/content/legacy');
const legacyPaths = [];
for (const name of await fs.readdir(legacyDir)) {
  if (!name.endsWith('.md')) continue;
  const m = (await fs.readFile(path.join(legacyDir, name), 'utf8')).match(/legacyPath: "([^"]+)"/);
  if (m) legacyPaths.push(m[1]);
}
legacyPaths.push('/donation', '/activity/child-library'); // 分割したページ（docs/migration/donation-original.md, child-library-original.md）
const tsv = (await fs.readFile(path.join(ROOT, 'docs/data/reports-list.tsv'), 'utf8')).trim().split('\n').slice(1);
const reportPaths = tsv.map((l) => new URL(l.split('\t')[2]).pathname + '/');
const newsDir = path.join(ROOT, 'src/content/news');
const newsPaths = [];
for (const name of await fs.readdir(newsDir)) {
  const m = (await fs.readFile(path.join(newsDir, name), 'utf8')).match(/legacyPath: "([^"]+)"/);
  if (m) newsPaths.push(m[1]);
}
// 5) 本文Markdownの崩れ（画像記法が壊れて「!」だけ残ったもの）
for (const d of ['src/content/news', 'src/content/reports', 'src/content/legacy', 'src/content/legacy/parts', 'src/content/legacy/child-library']) {
  const dir = path.join(ROOT, d);
  for (const name of await fs.readdir(dir).catch(() => [])) {
    if (!name.endsWith('.md')) continue;
    const body = (await fs.readFile(path.join(dir, name), 'utf8')).replace(/^---[\s\S]*?\n---\n/, '');
    if (/(^|[\s　])!(?=[\s　]|$)/m.test(body)) errors.push(`画像の記法が壊れている（「!」だけ）: ${d}/${name}`);
    // 6) 安全：本文に書かれた命令（担当者が CMS の本文に書いた HTML はそのまま出るため）
    const bad = body.match(/<\/?(script|style|iframe|object|embed|form|base|link|meta)[\s>\/]/i);
    if (bad) errors.push(`本文に使えないタグ <${bad[1]}>: ${d}/${name}`);
  }
}

// 6) 安全：アップロードされたファイルの種類（SVG・HTML などは、開いた人のブラウザで命令が動くため公開しない）
for (const [dir, ok] of [['public/uploads', /\.(jpe?g|png|webp|gif)$/i], ['public/files', /\.pdf$/i]]) {
  for (const f of await walk(path.join(ROOT, dir)).catch(() => [])) {
    const name = path.basename(f);
    if (name === '.gitkeep' || name === '.DS_Store') continue;
    if (!ok.test(name)) errors.push(`公開できない種類のファイル: ${path.relative(ROOT, f)}（${dir === 'public/files' ? 'PDF' : '写真（jpg・png・webp・gif）'}だけ置けます）`);
  }
}

const legacyAll = [...legacyPaths, ...newsPaths, ...reportPaths];
let unreachable = 0;
for (const p of legacyAll) if (!exists(p)) { unreachable++; errors.push(`旧URLに到達できない: ${p}`); }

const summary = {
  html: htmlFiles.length,
  checkedLinks: linkCount,
  legacyUrls: { pages: legacyPaths.length, news: newsPaths.length, reports: reportPaths.length, unreachable },
  errors: errors.length,
};
console.log(JSON.stringify(summary, null, 2));
if (errors.length) {
  console.log([...new Set(errors)].slice(0, 80).join('\n'));
  process.exit(1);
}
for (const w of warns) console.warn(w);
console.log('検査OK');
