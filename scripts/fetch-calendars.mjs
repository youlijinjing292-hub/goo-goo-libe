// Googleカレンダー（公開iCal）3つを読み込み、src/data/generated/events.json を作る。
// - 設定は src/data/site.json の calendars（未設定＝「{{要設定」で始まる間は、旧サイトから移した calendar-seed.json を使う）
// - 取得に失敗したときは、前回の events.json をそのまま使う（サイトは壊れない）
// 予定の書き方（担当者向け）:
//   タイトル … 先頭に「中止」と書くと中止の表示になる
//   場所     … 会場名（src/data/venues.json の別名と照合して正式名・住所に変換）
//   説明     … 1行目＝ひとこと紹介。「対象：」「料金：」「申込：」で始まる行は表の項目になる
import fs from 'node:fs/promises';
import path from 'node:path';
import ical from 'node-ical';
import { stripEmoji } from './strip-emoji.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'src/data/generated/events.json');
const site = JSON.parse(await fs.readFile(path.join(ROOT, 'src/data/site.json'), 'utf8'));
const venues = JSON.parse(await fs.readFile(path.join(ROOT, 'src/data/venues.json'), 'utf8')).venues;

const DAY = 86400000;
const now = Date.now();
const RANGE_FROM = new Date(now - 2 * DAY);
const RANGE_TO = new Date(now + 400 * DAY);
const isSet = (v) => typeof v === 'string' && /^https?:\/\//.test(v);

/** Date → '2027-01-06T14:00:00+09:00'（日本時間） */
function toJst(d) {
  const t = new Date(d.getTime() + 9 * 3600000);
  return t.toISOString().slice(0, 19) + '+09:00';
}
function hash(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
export function matchVenue(raw) {
  const r = (raw || '').replace(/\s+/g, '');
  if (!r) return null;
  let best = null;
  for (const v of venues) {
    for (const a of [v.name, ...(v.aliases || [])]) {
      const an = a.replace(/\s+/g, '');
      if (r.includes(an) && (!best || an.length > best.len)) best = { key: v.key, len: an.length };
    }
  }
  return best?.key ?? null;
}
function parseDescription(text) {
  const lines = (text || '').replace(/\r/g, '').split('\n').map((l) => l.trimEnd());
  const fields = {};
  const body = [];
  for (const l of lines) {
    const m = l.match(/^(対象|料金|申込|持ち物|定員)[：:]\s*(.+)$/);
    if (m) fields[m[1]] = m[2]; else body.push(l);
  }
  const bodyText = body.join('\n').replace(/^\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\s*\n+/, '').trim();
  const summary = bodyText.split('\n').find((l) => l.trim()) || '';
  return { fields, bodyMarkdown: bodyText, summary: summary.replace(/\s+/g, ' ').slice(0, 120) };
}
function normalize({ calendar, uid, title: rawTitle, start, end, allDay, location, description: rawDescription }) {
  // カレンダーに入力された絵文字・顔文字はサイトには出さない（サイト全体の表記ルール）
  const title = stripEmoji(String(rawTitle || ''));
  const description = stripEmoji(rawDescription ? String(rawDescription) : rawDescription);
  const cancelled = /^\s*[【［\[(（]?\s*中止/.test(title);
  const cleanTitle = title.replace(/^\s*[【［\[(（]?\s*中止\s*[】］\])）]?\s*[:：]?\s*/, '').trim();
  const { fields, bodyMarkdown, summary } = parseDescription(description);
  const id = hash(`${uid}|${start}`);
  return {
    id, calendar, title: cleanTitle, start, end, allDay: !!allDay, cancelled,
    venueKey: matchVenue(location), venueRaw: (location || '').trim(),
    summary, fields, bodyMarkdown, slug: `${start.slice(0, 10)}-${id}`,
  };
}

async function fromGoogle(calendar, url) {
  const data = await ical.async.fromURL(url);
  const out = [];
  for (const ev of Object.values(data)) {
    if (ev.type !== 'VEVENT') continue;
    const dur = ev.end ? ev.end.getTime() - ev.start.getTime() : 0;
    const allDay = ev.datetype === 'date';
    const push = (s, src = ev) => {
      const e = new Date(s.getTime() + dur);
      if (e < RANGE_FROM || s > RANGE_TO) return;
      out.push(normalize({ calendar, uid: ev.uid, title: String(src.summary || ''), start: toJst(s), end: toJst(e), allDay, location: src.location, description: src.description }));
    };
    if (ev.rrule) {
      const ex = new Set(Object.values(ev.exdate || {}).map((d) => new Date(d).toISOString().slice(0, 16)));
      for (const occ of ev.rrule.between(RANGE_FROM, RANGE_TO, true)) {
        const key = occ.toISOString().slice(0, 16);
        if (ex.has(key)) continue;
        const override = ev.recurrences && Object.values(ev.recurrences).find((r) => r.recurrenceid && new Date(r.recurrenceid).toISOString().slice(0, 16) === key);
        if (override) { if (override.status !== 'CANCELLED') push(override.start, override); } else push(occ);
      }
    } else if (ev.status !== 'CANCELLED') push(ev.start);
  }
  return out;
}

async function fromSeed() {
  const seed = JSON.parse(await fs.readFile(path.join(ROOT, 'src/data/calendar-seed.json'), 'utf8'));
  return seed.map((e) => normalize({
    calendar: e.calendar, uid: `seed-${e.title}`, title: e.displayTitle,
    start: `${e.start}+09:00`, end: `${e.end || e.start}+09:00`, allDay: e.allDay,
    location: e.venueRaw, description: e.description,
  }));
}

async function main() {
  const urls = site.calendars;
  const configured = ['books', 'bunko', 'event'].filter((c) => isSet(urls[c]));
  let events = [];
  let source = 'seed';
  try {
    if (configured.length) {
      source = 'google';
      for (const c of configured) events.push(...(await fromGoogle(c, urls[c])));
      // 未設定のカレンダーだけは、移行した予定で補う
      const seed = (await fromSeed()).filter((e) => !configured.includes(e.calendar));
      events.push(...seed);
    } else {
      events = await fromSeed();
    }
  } catch (e) {
    console.warn(`[calendars] 取得に失敗したため前回のデータを使います: ${e.message}`);
    try { await fs.access(OUT); return; } catch { events = await fromSeed(); source = 'seed'; }
  }
  events.sort((a, b) => a.start.localeCompare(b.start));
  const unknown = [...new Set(events.filter((e) => e.venueRaw && !e.venueKey).map((e) => e.venueRaw))];
  if (unknown.length) console.warn(`[calendars] 会場マスターに無い会場名（venues.json に別名を追加してください）: ${unknown.join(' / ')}`);
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify({ generatedAt: toJst(new Date()), source, events }, null, 1));
  console.log(`[calendars] ${source}: ${events.length}件`);
}
await main();
