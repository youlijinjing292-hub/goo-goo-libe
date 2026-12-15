import type { APIRoute } from 'astro';
import { SITE_URL } from '../lib/site';

/**
 * 検索用のクローラー（Googlebot・Bingbot・OAI-SearchBot・PerplexityBot など）はすべて許可。
 * AI学習用のクローラーを拒否するかは未決（_archive_保管用_編集不要/01_制作過程の資料/decisions.md）。拒否する場合は下の BLOCK_TRAINING に
 * User-agent 名（例：'GPTBot', 'Google-Extended', 'CCBot'）を追加するだけで反映されます。
 */
const BLOCK_TRAINING: string[] = [];

export const GET: APIRoute = () => {
  const lines = ['User-agent: *', 'Allow: /', 'Disallow: /contact/thanks/', ''];
  for (const ua of BLOCK_TRAINING) lines.push(`User-agent: ${ua}`, 'Disallow: /', '');
  lines.push(`Sitemap: ${SITE_URL}/sitemap-index.xml`, '');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
