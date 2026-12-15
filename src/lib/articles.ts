import { getCollection, type CollectionEntry } from 'astro:content';

export type NewsEntry = CollectionEntry<'news'>;
export type ReportEntry = CollectionEntry<'reports'>;
export type ArticleEntry = NewsEntry | ReportEntry;

const byDateDesc = (a: ArticleEntry, b: ArticleEntry) => b.data.date.getTime() - a.data.date.getTime();

export async function getNews(): Promise<NewsEntry[]> {
  return (await getCollection('news', (e) => !e.data.draft)).sort(byDateDesc);
}
export async function getReports(): Promise<ReportEntry[]> {
  return (await getCollection('reports', (e) => !e.data.draft)).sort(byDateDesc);
}

/** 旧サイトから移した記事は旧URLのまま。新しく書いた記事は /news/{id}/ ・ /reports/{id}/ */
export function articlePath(e: ArticleEntry): string {
  if (e.data.legacyPath) return e.data.legacyPath;
  return e.collection === 'news' ? `/news/${e.id}/` : `/reports/${e.id}/`;
}

/** 本文の冒頭から説明文を作る（meta description・一覧の抜粋用） */
export function excerpt(e: ArticleEntry, len = 100): string {
  if (e.data.summary) return e.data.summary;
  const text = (e.body ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[#>*_`|\\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > len ? text.slice(0, len) + '…' : text;
}
