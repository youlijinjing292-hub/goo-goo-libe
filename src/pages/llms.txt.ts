import type { APIRoute } from 'astro';
import { site, SITE_URL } from '../lib/site';
import { upcoming, timeRange } from '../lib/events';
import { getNews, articlePath } from '../lib/articles';
import { jstParts } from '../lib/site';

/** llms.txt（llmstxt.org の書式）。ビルドのたびに自動生成。施策の主軸ではなく、低コストな補助（research-and-audit.md §3-3） */
export const GET: APIRoute = async () => {
  const u = (p: string) => `${SITE_URL}${p}`;
  const soon = upcoming(['books', 'bunko', 'event']).slice(0, 20);
  const news = (await getNews()).slice(0, 5);
  const label = { books: '1F ぐーぐーぶっくす 営業', bunko: '2F ぐーぐー子ども文庫 開庫', event: 'イベント' } as const;
  const lines = [
    `# ${site.orgShortName}`,
    '',
    `> ${site.summary}`,
    '',
    `- 正式名称：${site.orgName}（${site.foundingDate.replace('-', '年')}月設立）`,
    `- 所在地：${site.address.full}（地図アプリでは2-19-11と表示されます）`,
    `- 電話：${site.tel}　FAX：${site.fax}`,
    `- ぐーぐーぶっくす（1階・本屋）：古書を含む本の販売。${site.books.scheduleNote}`,
    `- ぐーぐー子ども文庫（2階）：${site.bunko.openDays} ${site.bunko.openHours}。${site.bunko.feeAdult}、${site.bunko.feeChild}（${site.bunko.feeNote}）`,
    '',
    '## 主要ページ',
    `- [ぐーぐーぶっくす（1階・本屋）](${u('/books/')}): 吉祥寺本町の小さな本屋さん。営業日カレンダー、司書への本の相談・受注販売、オリジナル本棚`,
    `- [ぐーぐー子ども文庫（2階）](${u('/bunko/')}): 子ども優先の親子のための小さな図書館。開庫日時・利用料・予約方法`,
    `- [ひらいてる日カレンダー](${u('/calendar/')}): 1階・2階の営業日と開庫日`,
    `- [イベント・おはなし会](${u('/events/')}): これからのイベント`,
    `- [活動内容](${u('/activities/')}): おはなしぱんだ（出張おはなし会）、ぐーぐー文庫（移動図書館）、ぐーぐーひろば ほか`,
    `- [ぐーぐーらいぶについて](${u('/about/')}): ミッション・沿革・組織概要・定款・事業報告`,
    `- [支援する](${u('/support/')}): サポーター会員・寄付・本の寄贈・ボランティア`,
    `- [よくある質問](${u('/faq/')})`,
    `- [アクセス](${u('/access/')})`,
    `- [お問い合わせ](${u('/contact/')})`,
    '',
    '## 今後の予定（自動）',
    ...(soon.length ? soon.map((e) => { const p = jstParts(e.start); return `- ${p.y}/${p.m}/${p.d}（${p.wd}）${timeRange(e)} ${label[e.calendar]}${e.calendar === 'event' ? `：${e.title}` : ''}`; }) : ['- 現在登録されている予定はありません']),
    '',
    '## 最近のお知らせ',
    ...news.map((n) => `- [${n.data.title}](${u(articlePath(n))})`),
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
