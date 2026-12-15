import siteData from '../data/site.json';

export const site = siteData;
export const SITE_URL = siteData.siteUrl;

/** 「{{要設定：…}}」のままの値は未設定として扱う */
export function isConfigured(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== '' && !v.includes('{{要設定');
}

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
