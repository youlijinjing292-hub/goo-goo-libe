import { getReports, type ReportEntry } from './articles';

export const ACTIVITY_LABELS: Record<string, string> = {
  books: 'ぐーぐーぶっくす',
  bunko: 'ぐーぐー子ども文庫',
  afterschool: 'マチナカ子ども文庫／ぐーぐー放課後文庫',
  hiroba: 'ぐーぐーひろば',
  nurturing: '子育て応援団',
  'picture-book-and-talk': 'えほんとおはなし',
  'ohanashi-panda': 'おはなしぱんだ（おはなし会）',
  'googoo-bunko': 'ぐーぐー文庫',
  seminar: '講演会・セミナー・ワークショップ',
  musashino: '武蔵野市まちぐるみ子育て応援事業',
  other: 'そのほか',
};

/** 活動レポート一覧の絞り込み区分（活動の種類をまとめたもの） */
export const REPORT_GROUPS = [
  { key: 'books', label: 'ぐーぐーぶっくす', activities: ['books'] },
  { key: 'bunko', label: 'ぐーぐー子ども文庫', activities: ['bunko'] },
  { key: 'ohanashi', label: 'おはなし会・移動図書館', activities: ['ohanashi-panda', 'googoo-bunko'] },
  { key: 'other', label: 'その他の活動', activities: ['hiroba', 'nurturing', 'picture-book-and-talk', 'seminar', 'afterschool', 'musashino', 'other'] },
] as const;
export function groupOf(activity: string): string {
  return REPORT_GROUPS.find((g) => (g.activities as readonly string[]).includes(activity))?.key ?? 'other';
}

export async function reportsByYear(): Promise<Map<number, ReportEntry[]>> {
  const m = new Map<number, ReportEntry[]>();
  for (const r of await getReports()) {
    const y = Number(new Date(r.data.date.getTime() + 9 * 3600000).toISOString().slice(0, 4));
    m.set(y, [...(m.get(y) ?? []), r]);
  }
  return m;
}
