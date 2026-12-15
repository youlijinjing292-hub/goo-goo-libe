import data from '../data/annual-reports.json';

/**
 * 事業報告書の一覧（Pages CMS の「設定：事業報告書（PDF）」で追加・差し替え）。
 * 年度（西暦の開始年）の新しい順に並べ、表示名が空なら「令和○年度　事業報告書」を自動で付ける。
 */
export interface AnnualReport { fiscalYear: number; label: string; href: string }

const reiwa = (y: number) => (y >= 2019 ? `令和${y - 2018 === 1 ? '元' : y - 2018}年度` : `平成${y - 1988}年度`);

export const annualReports: AnnualReport[] = (data.items as { fiscalYear: number | string; title?: string; file?: string }[])
  .filter((r) => r && r.file && String(r.fiscalYear).trim() !== '')
  .map((r) => {
    const y = Number(r.fiscalYear);
    return { fiscalYear: y, label: r.title?.trim() || `${reiwa(y)}　事業報告書`, href: String(r.file).trim() };
  })
  .sort((a, b) => b.fiscalYear - a.fiscalYear);
