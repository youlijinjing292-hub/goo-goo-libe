import supportData from '../data/support.json';

export interface Tier { name: string; fee: number; monthly: string; impact: string }

/** 3,000 → 「3,000円」 */
export const yen = (n: number) => `${n.toLocaleString('ja-JP')}円`;

/** サポーター会員の種類（年会費の安い順） */
export const tiers: Tier[] = [...(supportData.membership.tiers as Tier[])].sort((a, b) => a.fee - b.fee);
const filled = (v: unknown) => typeof v === 'string' && v.trim() !== '';
if (!tiers.length || tiers.some((t) => !filled(t.name) || !(t.fee > 0) || !filled(t.monthly) || !filled(t.impact))) {
  throw new Error('［設定：会費・寄付口座］サポーター会員の「名前」「年会費（数字）」「月あたりの説明」「できること」をすべて入力してください');
}

/** 例：おやつ会員（年3,000円）・ランチ会員（年6,000円）・ディナー会員（年12,000円） */
export const tiersSummary = tiers.map((t) => `${t.name}（年${yen(t.fee)}）`).join('・');

/** 寄附金口座。空欄があると空の行やコピーボタンが出てしまうため、ビルドを止める（前回のサイトがそのまま残る） */
export const donation = supportData.donation;
const DONATION_LABELS: Record<keyof typeof donation, string> = {
  minimum: '金額の案内', bankName: '銀行名', bankCode: '金融機関コード', branchCode: '店番', accountType: '預金種目',
  branchName: '店名', accountNumber: '口座番号', transferNumber: '払込取扱票の口座記号番号', holder: '加入者名',
};
const emptyDonation = (Object.keys(DONATION_LABELS) as (keyof typeof donation)[]).filter((k) => !filled(donation[k]));
if (emptyDonation.length) {
  throw new Error(`［設定：会費・寄付口座］寄附金口座の次の欄が空です：${emptyDonation.map((k) => DONATION_LABELS[k]).join('・')}`);
}
