import type { APIRoute } from 'astro';
import { getNews, getReports, articlePath, excerpt } from '../../lib/articles';
import { site, SITE_URL } from '../../lib/site';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async () => {
  const items = [...(await getNews()), ...(await getReports())]
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .slice(0, 30);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(site.orgShortName)}</title>
<link>${SITE_URL}/</link>
<description>${esc(site.summary)}</description>
<language>ja</language>
${items.map((e) => `<item><title>${esc(e.data.title)}</title><link>${SITE_URL}${articlePath(e)}</link><guid>${SITE_URL}${articlePath(e)}</guid><pubDate>${e.data.date.toUTCString()}</pubDate><description>${esc(excerpt(e, 120))}</description></item>`).join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
