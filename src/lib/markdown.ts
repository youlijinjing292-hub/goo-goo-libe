/**
 * カレンダーの説明欄（担当者が書いた短い文章）を安全なHTMLにする小さな変換。
 * HTMLタグはすべてエスケープし、改行・URL・**太字**・[文字](URL) だけを解釈する。
 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function marked(src: string): string {
  if (!src) return '';
  return src
    .replace(/\r/g, '')
    // 旧サイトから移した文のMarkdownエスケープ（\* など）を元の記号に戻す
    .replace(/\\([*_[\]()#+\-.!`~>|\\])/g, '$1')
    .split(/\n{2,}/)
    .map((block) => {
      let h = esc(block.trim());
      h = h.replace(/!\[[^\]]*\]\(([^)\s]+)\)/g, (_m, u) => `<img src="${u}" alt="" loading="lazy" />`);
      h = h.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g, (_m, t, u) => `<a href="${u}"${u.startsWith('http') ? ' rel="noopener"' : ''}>${t}</a>`);
      h = h.replace(/(^|[\s（(])(https?:\/\/[^\s<）)]+)/g, (_m, pre, u) => `${pre}<a href="${u}" rel="noopener">${u}</a>`);
      h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      h = h.replace(/ {2}\n|\n/g, '<br />');
      return h ? `<p>${h}</p>` : '';
    })
    .join('\n');
}
