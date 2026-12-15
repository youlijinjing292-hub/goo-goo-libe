import generated from '../data/generated/events.json';
import venuesData from '../data/venues.json';
import archiveData from '../data/generated/events-archive.json';
import { jstParts, jstToday } from './site';

export type CalendarKey = 'books' | 'bunko' | 'event';
export interface CalEvent {
  id: string;
  calendar: CalendarKey;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  cancelled: boolean;
  venueKey: string | null;
  venueRaw: string;
  summary: string;
  fields: Record<string, string>;
  bodyMarkdown: string;
  slug: string;
}
export interface Venue { key: string; name: string; aliases?: string[]; address: string; isHome?: boolean; online?: boolean; note?: string }
export interface ArchiveEvent { title: string; start: string; end: string; allDay: boolean; categories: string[]; calendar: CalendarKey }

export const events = (generated.events as CalEvent[]).slice().sort((a, b) => a.start.localeCompare(b.start));
export const eventsGeneratedAt = generated.generatedAt as string;
export const venues = venuesData.venues as Venue[];
export const archive = archiveData as ArchiveEvent[];

export function venueOf(e: CalEvent): Venue | null {
  return venues.find((v) => v.key === e.venueKey) ?? null;
}
/** 今日以降の予定（終わっていないもの） */
export function upcoming(cal?: CalendarKey | CalendarKey[], today = jstToday()): CalEvent[] {
  const cals = cal ? (Array.isArray(cal) ? cal : [cal]) : null;
  return events.filter((e) => e.end.slice(0, 10) >= today && (!cals || cals.includes(e.calendar)));
}
export function eventPath(e: CalEvent): string {
  return `/events/${e.slug}/`;
}
export function timeRange(e: CalEvent): string {
  if (e.allDay) return '終日';
  return `${jstParts(e.start).hm}～${jstParts(e.end).hm}`;
}
/** 今日から n 日分の日付ごとの営業・開庫状況 */
export function daysAhead(n: number, today = jstToday()) {
  const out: { ymd: string; md: string; wd: string; d: number; books: CalEvent[]; bunko: CalEvent[]; event: CalEvent[] }[] = [];
  const base = new Date(`${today}T00:00:00+09:00`).getTime();
  for (let i = 0; i < n; i++) {
    const ymd = new Date(base + i * 86400000 + 9 * 3600000).toISOString().slice(0, 10);
    const p = jstParts(`${ymd}T00:00:00+09:00`);
    const on = (c: CalendarKey) => events.filter((e) => e.calendar === c && !e.cancelled && e.start.slice(0, 10) === ymd);
    out.push({ ymd, md: p.md, wd: p.wd, d: p.d, books: on('books'), bunko: on('bunko'), event: on('event') });
  }
  return out;
}
/** 月のカレンダー（月曜はじまりではなく日曜はじまり） */
export function monthGrid(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: ({ ymd: string; d: number; books: CalEvent[]; bunko: CalEvent[]; event: CalEvent[] } | null)[] = [];
  for (let i = 0; i < first.getUTCDay(); i++) cells.push(null);
  for (let d = 1; d <= days; d++) {
    const ymd = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const on = (c: CalendarKey) => events.filter((e) => e.calendar === c && !e.cancelled && e.start.slice(0, 10) === ymd);
    cells.push({ ymd, d, books: on('books'), bunko: on('bunko'), event: on('event') });
  }
  while (cells.length % 7) cells.push(null);
  return cells;
}
export function archiveYears(): number[] {
  return [...new Set(archive.map((e) => Number(e.start.slice(0, 4))))].sort((a, b) => b - a);
}
