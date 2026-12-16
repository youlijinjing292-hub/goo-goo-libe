import supportData from '../data/support.json';

export interface Tier { name: string; fee: number; monthly: string; impact: string }

/** 3,000 → 「3,000円」 */
export const yen = (n: number) => `${n.toLocaleString('ja-JP')}円`;

/** サポーター会員の種類（年会費の安い順） */
export const tiers: Tier[] = [...(supportData.membership.tiers as Tier[])].sort((a, b) => a.fee - b.fee);
if (!tiers.length || tiers.some((t) => !t.name || !(t.fee > 0))) {
  throw new Error('［設定：会費・寄付口座］サポーター会員の「名前」と「年会費（数字）」をすべて入力してください');
}

/** 例：おやつ会員（年3,000円）・ランチ会員（年6,000円）・ディナー会員（年12,000円） */
export const tiersSummary = tiers.map((t) => `${t.name}（年${yen(t.fee)}）`).join('・');

/** 寄附金口座 */
export const donation = supportData.donation;
