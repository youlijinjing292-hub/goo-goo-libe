/**
 * 固有名詞が行の途中で折り返されないようにする（ビルド後のHTMLに対して）。
 *
 * - Chrome / Edge / Android は CSS の `word-break: auto-phrase`（base.css）で文節ごとに折り返す。
 * - iPhone（Safari）などはこの指定に対応していないため、サイトでよく使う名前を
 *   <g-nw>…</g-nw>（white-space: nowrap の目印）で囲み、名前の途中で改行されないようにする。
 * - 名前を含む文字のかたまりは <g-t>…</g-t> でまとめて囲む。ボタンや見出しなど横並び（flex・grid）の箱の中でも、
 *   これまでどおり「ひとつの文字のかたまり」として並ぶ（名前だけが別の箱として離れない）。
 * - どちらも意味を持たない独自の要素名なので、ページの span 向けの装飾は当たらず、読み上げにも影響しない。
 * - 本文テキストだけを対象にし、属性・<title>・<script>・<style>・<textarea>・<pre> の中は変えない。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 長いものから順に（「ぐーぐー子ども文庫」を「子ども文庫」より先に）
export const KEEP_WORDS = [
  'ぐーぐー子ども文庫', 'ぐーぐーぶっくす', 'ぐーぐーさん家', 'ぐーぐーらいぶ', 'ぐーぐーひろば', 'ぐーぐー文庫',
  'おはなしぱんだ', 'ひらいてる日', '吉祥寺本町', '子ども文庫', '武蔵野市', '吉祥寺', '中野区', 'NPO法人',
].sort((a, b) => b.length - a.length);

const WORD_RE = new RegExp(KEEP_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const SKIP = /^(script|style|title|textarea|pre|template|svg)$/i;

export function keepWordsInHtml(html) {
  let out = '';
  let i = 0;
  const skipStack = [];
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    const textEnd = lt === -1 ? html.length : lt;
    if (textEnd > i) {
      const text = html.slice(i, textEnd);
      if (skipStack.length) { out += text; }
      else {
        WORD_RE.lastIndex = 0;
        out += WORD_RE.test(text) ? `<g-t>${text.replace(WORD_RE, (w) => `<g-nw>${w}</g-nw>`)}</g-t>` : text;
      }
    }
    if (lt === -1) break;
    // タグ（コメントを含む）をそのまま写す
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt);
      const stop = end === -1 ? html.length : end + 3;
      out += html.slice(lt, stop); i = stop; continue;
    }
    const gt = html.indexOf('>', lt);
    const stop = gt === -1 ? html.length : gt + 1;
    const tag = html.slice(lt, stop);
    out += tag; i = stop;
    const m = /^<\/?([a-zA-Z][\w-]*)/.exec(tag);
    if (!m) continue;
    const name = m[1].toLowerCase();
    if (!SKIP.test(name)) continue;
    if (tag.startsWith('</')) { if (skipStack[skipStack.length - 1] === name) skipStack.pop(); }
    else if (!tag.endsWith('/>')) skipStack.push(name);
  }
  return out;
}

async function* htmlFiles(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!['_astro', 'media', 'uploads', 'files', 'textures', 'doodles', 'og'].includes(e.name)) yield* htmlFiles(p); }
    else if (e.name.endsWith('.html')) yield p;
  }
}

export default function keepWords() {
  return {
    name: 'keep-words',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let files = 0, spans = 0;
        for await (const f of htmlFiles(root)) {
          const html = await fs.readFile(f, 'utf8');
          const next = keepWordsInHtml(html);
          if (next !== html) { files++; spans += (next.match(/<g-nw>/g) || []).length - (html.match(/<g-nw>/g) || []).length; await fs.writeFile(f, next); }
        }
        logger.info(`固有名詞の改行防止：${files}ページ・${spans}か所`);
      },
    },
  };
}
