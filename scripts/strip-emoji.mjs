#!/usr/bin/env node
/**
 * 絵文字・飾り記号（♪☆♡ など）・顔文字（(^^) （＊＾＾＊） など）を本文から取り除く。
 *
 *   node scripts/strip-emoji.mjs          … 移行済みの本文・データを書き換える（変更点は scripts/tmp/strip-emoji-log.txt）
 *   node scripts/strip-emoji.mjs --dry    … 書き換えずに件数と変更例だけ表示
 *
 * fetch-calendars.mjs からも stripEmoji() を使い、Googleカレンダーから取り込む文章も同じように整える。
 *
 * 方針：
 * - © ® ™ は法的な表記なので残す。
 * - 文と文のあいだにあった絵文字（例：「楽しかったです😊また来てね」）は「。」、語と語のあいだは「、」に置きかえ、自然な文にする。
 * - 助詞の前（例：「お花🌼がきれい」）・行頭・文末・句読点の隣の飾りは取り除くだけ。
 * - Markdown の改行（行末の半角スペース2つ）は変えない。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KEEP = new Set(['©', '®', '™']);
// 絵文字（Extended_Pictographic）＋肌色・結合用の見えない文字＋日本語の文でよく使われる飾り記号
const RUN = /(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}‍︎️⃣♪♫♬♩☆★♡♥✿❀〰])+/gu;
// 顔文字：かっこの中身が「顔のパーツ」だけでできているもの
const KAO = /[\(（]((?:\\.|[^()（）\n]){1,14})[\)）](?:[\/／ﾉノb])?/gu;
const FACE_MUST = /[\^＾▽∀ω゜´｀;；｡∇≧≦艸]/u;
const FACE_PARTS = /^(?:\\[*_\\-`]|[･≧≦艸\^＾▽∀ω゜´｀;；｡。・\*＊_\-\.ｏoＯOｖv０0３3@'’\s～~∇ー〃｀ゞﾉノ\/／\\ε＝=><＜＞`　])+$/u;
// かっこなしの顔文字（文末の ^^ ^_^ ^^; など）
const BARE = /(?<![A-Za-z0-9])[\(（]?(?:\\?[\^＾](?:\\?[_＿]|\.|。|o|ｏ|ー|-|－|ｖ|v)?\\?[\^＾])(?:[;；]+)?[\)）]?(?:[\/／])?/gu;
const PUNCT_AFTER = /^(?:$|[\s。、．，！？!?」』）)\]】…・〜~：:]|\n)/u;
const PUNCT_BEFORE = /(?:^|[\s。、．，！？!?「『（(\[【：:*＊・])$/u;
const SENTENCE_END = /(?:です|ます|でした|ました|ません|ください|ですね|ますね|ですよ|ましょう|でしょう|った|した|よね|かな|だよ|だね|てね|ね|よ|笑)$/u;
// 絵文字のすぐ後ろが助詞なら、名詞のうしろの飾りなので取り除くだけ（例：お花🌼がきれい → お花がきれい）
const PARTICLE_AFTER = /^(?:が|の|を|に|は|で|と|も|や|へ|から|まで|より|って)/u;

export function stripEmoji(input) {
  if (typeof input !== 'string' || !input) return input;
  let s = input.replace(/⁉\ufe0f?/g, '！？').replace(/‼\ufe0f?/g, '！！');
  // 1) 顔文字（かっこ付き）
  s = s.replace(KAO, (m, inner) => {
    const bare = inner.replace(RUN, '');
    return FACE_MUST.test(bare) && FACE_PARTS.test(bare) ? '\u0000' : m;
  });
  // 2) かっこなしの顔文字
  s = s.replace(BARE, '\u0000');
  // 3) 絵文字・飾り記号（©®™は残す）
  s = s.replace(RUN, (m) => {
    const keep = [...m].filter((c) => KEEP.has(c)).join('');
    return keep || '\u0000';
  });
  if (!s.includes('\u0000')) return s;
  // 4) 取り除いた跡を自然な文にする（印 \u0000 をまとめて処理）
  s = s.replace(/\u0000+/g, '\u0000');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '\u0000') { out += s[i]; continue; }
    const before = out;
    let rest = s.slice(i + 1);
    const prevCh = before.slice(-1);
    if (PUNCT_BEFORE.test(before) || PUNCT_AFTER.test(rest)) {
      // 前後が区切りなら取り除くだけ。左右の空白が二重になるときは1つにまとめる
      if ((prevCh === ' ' || prevCh === '　' || before === '' || before.endsWith('\n')) && /^[ 　](?! )/.test(rest)) i += 1;
      continue;
    }
    // 文の終わりなら「。」、助詞の前なら取り除くだけ、それ以外（語と語のあいだ）は「、」で区切る
    // くり返し（例：ぴよ🐤ぴよ🐤ぴよ）はそのままつなぐ
    if (before.length >= 2 && rest.startsWith(before.slice(-2))) continue;
    out += SENTENCE_END.test(before) ? '。' : PARTICLE_AFTER.test(rest) ? '' : '、';
  }
  s = out;
  // 5) 中身がなくなった飾り（太字・かっこ・箇条書き）を片付ける
  s = s.replace(/\*\*\s*\*\*/g, '').replace(/__\s*__/g, '').replace(/（\s*）|\(\s*\)/g, '');
  s = s.replace(/^([ \t]*)[-*+][ \t]*$/gm, (m) => (input.includes(m + '\n') ? m : ''));
  s = s.replace(/。。+/g, '。').replace(/。([！？!?])/g, '$1');
  return s;
}

async function* walk(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p); else yield p;
  }
}

function mapStrings(v, fn) {
  if (typeof v === 'string') return fn(v);
  if (Array.isArray(v)) return v.map((x) => mapStrings(x, fn));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapStrings(x, fn)]));
  return v;
}

// ── CLI ──
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dry = process.argv.includes('--dry');
  const log = []; let files = 0, changes = 0;
  const note = (f, a, b) => {
    // 変更点を前後の文脈つきで記録（確認用）
    const la = a.split('\n'), lb = b.split('\n');
    if (la.length === lb.length) la.forEach((l, i) => { if (l !== lb[i]) { changes++; log.push(`${f}\n  - ${l.trim().slice(0, 160)}\n  + ${lb[i].trim().slice(0, 160)}`); } });
    else { changes++; log.push(`${f}\n  (行数が変わる変更)`); }
  };
  for (const dir of ['src/content', 'src/data']) {
    for await (const f of walk(path.join(ROOT, dir))) {
      const rel = path.relative(ROOT, f).replace(/\\/g, '/');
      if (f.endsWith('.md')) {
        const a = await fs.readFile(f, 'utf8'); const b = stripEmoji(a);
        if (a !== b) { files++; note(rel, a, b); if (!dry) await fs.writeFile(f, b); }
      } else if (f.endsWith('.json')) {
        const a = await fs.readFile(f, 'utf8'); const data = JSON.parse(a);
        const next = mapStrings(data, stripEmoji);
        if (JSON.stringify(data) !== JSON.stringify(next)) {
          files++;
          const indent = /^\{\n( +)/.exec(a)?.[1] ?? (a.includes('\n') ? '  ' : undefined);
          const b = JSON.stringify(next, null, indent) + (a.endsWith('\n') ? '\n' : '');
          note(rel, JSON.stringify(data, null, 1), JSON.stringify(next, null, 1));
          if (!dry) await fs.writeFile(f, b);
        }
      }
    }
  }
  await fs.mkdir(path.join(ROOT, 'scripts/tmp'), { recursive: true });
  await fs.writeFile(path.join(ROOT, 'scripts/tmp/strip-emoji-log.txt'), log.join('\n') + '\n');
  console.log(`${dry ? '[確認のみ] ' : ''}ファイル ${files} 件・変更 ${changes} か所（記録：scripts/tmp/strip-emoji-log.txt）`);
}
