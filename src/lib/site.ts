import siteData from '../data/site.json';

export const site = siteData;
export const SITE_URL = siteData.siteUrl;

/** 「{{要設定：…}}」のままの値は未設定として扱う */
export function isConfigured(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== '' && !v.includes('{{要設定');
}

const DAY_JA: Record<string, string> = {
  Monday: '月', Tuesday: '火', Wednesday: '水', Thursday: '木', Friday: '金', Saturday: '土', Sunday: '日',
};
const DAY_ORDER = Object.keys(DAY_JA);
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * ぐーぐー子ども文庫の開庫日時。site.json の bunko.schedule（1か所）から、表示用の文章と構造化データを作る。
 * 曜日・時刻が正しく入っていないときは、ビルドを止める（まちがった開庫日時を公開しないため）。
 */
export const bunkoHours = (() => {
  const s = siteData.bunko.schedule;
  const days = [...new Set(s.days)].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b));
  const problems = [
    !days.length && '開庫する曜日が1つも選ばれていません',
    days.some((d) => !DAY_JA[d]) && `曜日の値が正しくありません（${days.join(', ')}）`,
    !HM.test(s.opens) && `開始時刻「${s.opens}」は「13:00」の形で入力してください`,
    !HM.test(s.closes) && `終了時刻「${s.closes}」は「19:00」の形で入力してください`,
    HM.test(s.opens) && HM.test(s.closes) && s.opens >= s.closes && `終了時刻（${s.closes}）が開始時刻（${s.opens}）より前になっています`,
  ].filter(Boolean);
  if (problems.length) throw new Error(`［設定：基本情報］子ども文庫の開庫日時：${problems.join('／')}`);

  const longNames = days.map((d) => `${DAY_JA[d]}曜日`);
  const daysLong = longNames.length === 2 ? longNames.join('と') : longNames.join('・');
  const daysShort = days.map((d) => DAY_JA[d]).join('・');
  const prefix = (s.prefix ?? '').trim();
  const time = `${s.opens}～${s.closes}`;
  return {
    /** 例：基本毎週 水曜日と日曜日 */
    days: prefix ? `${prefix} ${daysLong}` : daysLong,
    /** 例：13:00～19:00 */
    time,
    /** 例：基本毎週 水曜日と日曜日 13:00～19:00 */
    text: `${prefix ? `${prefix} ` : ''}${daysLong} ${time}`,
    /** 例：基本毎週水・日の13:00～19:00 */
    short: `${prefix}${daysShort}の${time}`,
    /** 構造化データ（Google向け）用 */
    openingHours: [{ days, opens: s.opens, closes: s.closes }],
  };
})();

export function absUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}

/** 電話番号のリンク用（0422-27-2918 → tel:+81422272918） */
export function telHref(tel: string): string {
  return 'tel:+81' + tel.replace(/-/g, '').replace(/^0/, '');
}

/** 全ページ上部の一行お知らせ（期間内だけ） */
export function activeAnnouncement(today = jstToday()) {
  const a = siteData.announcement;
  if (!a.text) return null;
  if (a.from && today < a.from) return null;
  if (a.until && today > a.until) return null;
  return a;
}

/** 日本時間の今日（YYYY-MM-DD） */
export function jstToday(d = new Date()): string {
  return new Date(d.getTime() + 9 * 3600000).toISOString().slice(0, 10);
}

const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
/** '2027-01-06T14:00:00+09:00' → { ymd, md, wd, hm } */
export function jstParts(iso: string) {
  const ymd = iso.slice(0, 10);
  const [y, m, d] = ymd.split('-').map(Number);
  const wd = WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return { ymd, y, m, d, md: `${m}月${d}日`, wd, hm: iso.slice(11, 16) };
}
export function formatDateJa(date: Date): string {
  const p = jstParts(new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 19) + '+09:00');
  return `${p.y}年${p.m}月${p.d}日`;
}
export function formatDateDots(date: Date): string {
  const iso = new Date(date.getTime() + 9 * 3600000).toISOString();
  return iso.slice(0, 10).replace(/-/g, '.');
}
