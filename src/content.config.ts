import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** 活動の分類（レポートの振り分け・関連レポートの表示に使う） */
export const ACTIVITY_KEYS = [
  'books', 'bunko', 'afterschool', 'hiroba', 'nurturing', 'picture-book-and-talk',
  'ohanashi-panda', 'googoo-bunko', 'seminar', 'musashino', 'other',
] as const;

const article = z.object({
  title: z.string(),
  date: z.coerce.date(),
  /** 旧サイトのURL（移行した記事だけ）。この記事のURLとして使う */
  legacyPath: z.string().optional(),
  cover: z.string().optional(),
  summary: z.string().optional(),
  draft: z.boolean().optional().default(false),
});

/** お知らせ（Pages CMS で編集） */
const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: article,
});

/** 活動レポート（Pages CMS で編集） */
const reports = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/reports' }),
  schema: article.extend({ activity: z.enum(ACTIVITY_KEYS).default('other') }),
});

/** 旧サイトの固定ページの本文（原文を保全し、新しいページの本文として読み込む。Pages CMS で編集可） */
const legacy = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/legacy' }),
  schema: z.object({
    title: z.string(),
    legacyPath: z.string(),
    newPath: z.string().optional(),
    modified: z.string().optional(),
  }),
});

export const collections = { news, reports, legacy };
