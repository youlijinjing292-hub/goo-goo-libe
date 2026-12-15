// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import keepWords from './src/integrations/keep-words.mjs';

const SITE = 'https://www.goo-goo-libe.jp';

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  build: { format: 'directory' },
  // 子ども向けの読み物が多いので、インライン要素の間の空白は従来どおり保つ
  compressHTML: true,
  // src/fetch.ts は使わないので、高度なルーティングは無効にする
  fetchFile: null,
  devToolbar: { enabled: false },
  integrations: [
    // 固有名詞（ぐーぐーぶっくす・吉祥寺 など）を途中で改行しない
    keepWords(),
    sitemap({
      filter: (page) => !/\/(404|contact\/thanks)\/?$/.test(page),
      changefreq: 'weekly',
    }),
  ],
  image: {
    // 担当者がスマホで撮った大きな写真も、配信時は自動で縮小する
    layout: 'constrained',
  },
  vite: {
    build: {
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'],
    },
  },
});
