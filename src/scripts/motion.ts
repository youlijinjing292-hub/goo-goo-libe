/**
 * 小さな演出のためのスクリプト（ライブラリなし）。
 * - [data-once] … 画面に入った時に1回だけ .is-in を付ける（2階の窓から顔を出す など）
 * - #to-top     … ページの下半分で「うえへ」ボタン（キャラが画面の端から覗く）を出す
 * - [data-copy] … 口座番号などのコピー
 * 動きを減らす設定（OSの prefers-reduced-motion）にはCSS側で自動対応する。画面上の切り替えボタンは置かない。
 * JSが動かない環境では、すべて最終の姿勢で静止表示になる（CSS側で html.no-js を見ている）。
 */
const root = document.documentElement;
root.classList.remove('no-js');

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        const delay = Number(el.dataset.delay || 0);
        if (delay && !reduce.matches) setTimeout(() => el.classList.add('is-in'), delay); else el.classList.add('is-in');
        io.unobserve(el);
      }
    },
    { threshold: 0.6 },
  );
  document.querySelectorAll<HTMLElement>('[data-once]').forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('[data-once]').forEach((el) => el.classList.add('is-in'));
}

// 「うえへ」ボタン
const toTop = document.getElementById('to-top');
if (toTop) {
  let ticking = false;
  const update = () => {
    ticking = false;
    toTop.classList.toggle('is-shown', window.scrollY > window.innerHeight * 0.9);
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
  toTop.addEventListener('click', (ev) => {
    ev.preventDefault();
    window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
    (document.getElementById('top') as HTMLElement | null)?.focus({ preventScroll: true });
  });
}

// コピー用ボタン（口座番号など）
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) =>
  b.addEventListener('click', async () => {
    const text = b.dataset.copy || '';
    try {
      await navigator.clipboard.writeText(text);
      const old = b.textContent;
      b.textContent = 'コピーしました';
      setTimeout(() => { b.textContent = old; }, 1600);
    } catch {
      window.prompt('コピーしてください', text);
    }
  }),
);
