#!/usr/bin/env node
/**
 * 旧サイト（WordPress）のURL → 新サイトのURL の対応表。
 *
 *   node scripts/redirect-map.mjs
 *     … public/_redirects と移行済みコンテンツから docs/redirect-map.md を作り直す
 *
 *   node scripts/redirect-map.mjs --check https://www.goo-goo-libe.jp
 *     … 公開後のサイトに旧URLを1件ずつ問い合わせ、301で正しい新URLへ転送されるか（または同じURLで200か）を確かめる
 *       例：プレビューURLで試すときは --check https://xxxx.trycloudflare.com
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ── _redirects を読む ──
const rules = (await fs.readFile(path.join(ROOT, 'public/_redirects'), 'utf8'))
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => { const [from, to, code] = l.split(/\s+/); return { from, to, code: Number(code || 302) }; });
const resolve = (p) => {
  for (const r of rules) {
    if (r.from.endsWith('/*') ? p.startsWith(r.from.slice(0, -1)) : r.from === p) return r;
  }
  return null;
};

// ── 移行済みコンテンツの旧URL ──
const fm = (src, key) => (src.match(new RegExp(`^${key}: "?([^"\\n]+)"?$`, 'm')) || [])[1];
async function collect(dir) {
  const out = [];
  for (const name of (await fs.readdir(path.join(ROOT, dir))).sort()) {
    if (!name.endsWith('.md')) continue;
    const src = await fs.readFile(path.join(ROOT, dir, name), 'utf8');
    const legacy = fm(src, 'legacyPath');
    if (legacy) out.push({ legacy, title: fm(src, 'title') || name });
  }
  return out;
}
const pages = await collect('src/content/legacy');
pages.push({ legacy: '/donation', title: 'サポーター会員・寄付のお願い（新サイトでは4ページに分割）' });
pages.push({ legacy: '/activity/child-library', title: 'ぐーぐー子ども文庫' });
const news = await collect('src/content/news');
const reports = await collect('src/content/reports');

const pageRows = pages
  .map((p) => { const r = resolve(p.legacy); return { ...p, to: r ? r.to : p.legacy + '/', how: r ? `${r.code}` : '同じURL' }; })
  .sort((a, b) => a.legacy.localeCompare(b.legacy));
const ruleRows = rules.filter((r) => !pageRows.some((p) => p.legacy === r.from || p.legacy + '/' === r.from) && !rules.some((x) => x !== r && x.from + '/' === r.from && pageRows.some((p) => p.legacy === x.from)));

// ── --check モード ──
const ci = process.argv.indexOf('--check');
if (ci > -1) {
  const base = (process.argv[ci + 1] || 'https://www.goo-goo-libe.jp').replace(/\/$/, '');
  const targets = [
    ...pageRows.map((p) => ({ from: p.legacy, to: p.to })),
    ...rules.filter((r) => !r.from.includes('*')).map((r) => ({ from: r.from, to: r.to })),
    ...news.map((n) => ({ from: n.legacy, to: n.legacy })),
    ...reports.map((n) => ({ from: n.legacy, to: n.legacy })),
  ];
  const seen = new Set(); let ok = 0; const ng = [];
  for (const t of targets) {
    if (seen.has(t.from)) continue; seen.add(t.from);
    try {
      const res = await fetch(base + t.from, { redirect: 'manual' });
      const loc = res.headers.get('location');
      const locPath = loc ? new URL(loc, base).pathname : null;
      const good = t.from === t.to ? res.status === 200 : res.status === 301 && locPath === t.to;
      // 同じURLで末尾スラッシュだけ違う場合は、転送後に200になればOK
      if (good) ok++;
      else if (t.from === t.to && [301, 307, 308].includes(res.status) && locPath === t.from + '/') ok++;
      else ng.push(`${res.status} ${t.from} → ${loc ?? '(転送なし)'}（期待：${t.to}）`);
    } catch (e) { ng.push(`ERR ${t.from} ${e.message}`); }
  }
  console.log(`確認 ${seen.size}件：OK ${ok}件／要確認 ${ng.length}件`);
  ng.slice(0, 50).forEach((l) => console.log('  ' + l));
  process.exit(ng.length ? 1 : 0);
}

// ── docs/redirect-map.md を書く ──
const esc = (s) => String(s).replace(/\|/g, '\\|');
const lines = [];
lines.push('# 301リダイレクト対応表（旧URL → 新URL）', '');
lines.push('> このファイルは `node scripts/redirect-map.mjs` で自動生成しています（手で直さず、`public/_redirects` を直してから作り直してください）。');
lines.push(`> 生成日：${new Date().toISOString().slice(0, 10)}`, '');
lines.push('## 考え方', '');
lines.push('- 新サイトは**今と同じドメイン（https://www.goo-goo-libe.jp）**で公開します。ドメインが変わらないので、URLが変わるページだけを「301（恒久的な引っ越し）」で新しいURLへ案内します。');
lines.push('- 301で案内すると、Googleなどの検索エンジンは旧ページの評価を新ページに引き継ぎます。');
lines.push('- **お知らせ（62件）と活動レポート（687件）は旧サイトと同じURL**のままなので、転送は不要です（下の一覧参照）。');
lines.push('- 転送の設定ファイルは `public/_redirects`、ホスティングは Cloudflare（Workers の静的サイト配信）です。');
lines.push('- 旧URLの末尾に `/` が付いていてもいなくても、同じ新URLに届きます。');
lines.push('- `goo-goo-libe.jp`（www なし）と `http://` からの転送は、Cloudflare のダッシュボード側で設定します（`docs/operation-manual.md` の「A. 本番公開チェックリスト」）。', '');
lines.push('## 1. 固定ページ（全' + pageRows.length + 'ページ）', '');
lines.push('| 旧URL | ページ名 | 新URL | 転送 |', '|---|---|---|---|');
for (const p of pageRows) lines.push(`| \`${p.legacy}\` | ${esc(p.title)} | \`${p.to}\` | ${p.how} |`);
lines.push('', '※「同じURL」は、末尾に `/` を付けたURLへ301で案内します（例：`/access` → `/access/`）。', '');
lines.push('## 2. その他の転送ルール（一覧ページ・PDF・旧システムのURL）', '');
lines.push('| 旧URL | 新URL | 転送 |', '|---|---|---|');
for (const r of ruleRows) lines.push(`| \`${r.from}\` | \`${r.to}\` | ${r.code} |`);
lines.push('', '※ `*` は「その下のURLすべて」という意味です。`/wp/*` は、旧WordPressの管理画面や画像ファイルのURLなど、上で個別に扱っていないものをトップページへ案内します。', '');
lines.push(`## 3. お知らせ（全${news.length}件）…URLは旧サイトと同じ（転送なし）`, '');
lines.push('<details><summary>一覧を開く</summary>', '', '| URL | タイトル |', '|---|---|');
for (const n of news.sort((a, b) => a.legacy.localeCompare(b.legacy))) lines.push(`| \`${n.legacy}\` | ${esc(n.title)} |`);
lines.push('', '</details>', '');
lines.push(`## 4. 活動レポート（全${reports.length}件）…URLは旧サイトと同じ（転送なし）`, '');
lines.push('<details><summary>一覧を開く</summary>', '', '| URL | タイトル |', '|---|---|');
for (const n of reports.sort((a, b) => Number(a.legacy.match(/\d+/)) - Number(b.legacy.match(/\d+/)))) lines.push(`| \`${n.legacy}\` | ${esc(n.title)} |`);
lines.push('', '</details>', '');
lines.push('## 5. 公開後の確認方法', '');
lines.push('公開した日に、パソコンで次の1行を実行すると、上の旧URLすべてを実際に開いて確かめます（「要確認 0件」なら成功）。', '');
lines.push('```powershell', 'node scripts/redirect-map.mjs --check https://www.goo-goo-libe.jp', '```', '');
lines.push('あわせて Google Search Console で「サイトマップ」に `https://www.goo-goo-libe.jp/sitemap-index.xml` を送信してください。');
await fs.writeFile(path.join(ROOT, 'docs/redirect-map.md'), lines.join('\n') + '\n');
console.log(`docs/redirect-map.md を作成：固定ページ${pageRows.length}／ルール${ruleRows.length}／お知らせ${news.length}／レポート${reports.length}`);
