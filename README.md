# ぐーぐーらいぶ公式ホームページ　引き継ぎ README

NPO法人ぐーぐーらいぶ 公式ホームページ（https://www.goo-goo-libe.jp/）の引き継ぎの要点です。日常の更新は、同梱の「担当者向けガイド」だけで行えます。このファイルは、サイトの保守・再作成を引き継ぐ方向けです。

## 1. 構成のあらまし

| 役割 | 使うもの |
|---|---|
| サイト本体 | Astro 7（静的サイト。サーバー側のプログラムなし） |
| 日常の編集 | Pages CMS（お知らせ・活動レポート・基本情報など。設定は `.pages.yml`）と Googleカレンダー（営業日・開庫日・イベント） |
| 自動更新 | GitHub Actions（`.github/workflows/deploy.yml`）。保存時・毎時（日本時間 7〜22時）・手動で再作成して公開 |
| 公開先 | Cloudflare Workers の静的配信（`wrangler.jsonc`、転送は `public/_redirects`） |

## 2. フォルダの見方

| 場所 | 内容 |
|---|---|
| `src/` | ページ・部品・本文・データ（`src/content/` と `src/data/` は管理画面から更新される） |
| `public/` | 画像・PDF・転送設定（`public/uploads/` と `public/files/` は管理画面からアップロードされる） |
| `scripts/` | 予定の取り込み、公開前の検査、画像の縮小、転送対応表、絵文字の除去（5つ） |
| `docs/` | 運用手順（`operation-manual.md`）、転送対応表、担当者向けガイドの元原稿、検査用の一覧、予定のカレンダー用ファイル |
| `.pages.yml` | 管理画面のメニューと入力項目 |
| `.env.example` | 公開に使う認証情報の記入例（値は空。実際の値は GitHub の Secrets に登録） |
| `_archive_保管用_編集不要/` | 今後編集しないもの（制作過程の資料、旧版デザイン、制作時に使用した処理、元素材）。サイトの動作には不要 |
| `納品一式_NPO法人ぐーぐーらいぶ様/` | 納品物一式。「北川様向け」（担当者向けガイド、チラシ・店頭看板）と「編集者向け」（仕様書、印刷・店頭用デザインデータ、ホームページ本体・編集用データ一式）に分けて格納。それぞれ `.zip` も作成 |

## 3. サイトの作り直し

Node.js 22.23.4 以上が必要です。

```powershell
npm ci
```

```powershell
npm run build
```

```powershell
npm run preview
```

- `npm run build` は「カレンダー取り込み → サイト作成 → 公開前の検査」を順に実行します。検査に1つでも失敗すると公開しません。
- プレビューは http://localhost:4321 で開きます。

## 4. 公開の流れ（初回のみ）

独自ドメインに切り替える前に、仮のURL（`〜.workers.dev`）で先に確認する場合は、`docs/仮URL公開の手順.md` の手順で行えます。独自ドメインへの切り替えを含む詳しい手順は `docs/operation-manual.md` の「A. 本番公開・独自ドメイン切り替えチェックリスト」にあります。

1. GitHub に団体用のアカウントを作り、このフォルダの中身を保存します（リポジトリは Public を推奨）。
2. Cloudflare に団体用のアカウントを作り、API トークンを発行します。
3. GitHub の Secrets に `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` を登録します。
4. GitHub の Actions から「deploy」を手動実行し、緑のチェックを確認します。
5. Cloudflare でドメイン `goo-goo-libe.jp` を追加し、DNS・転送・https を設定します。
6. Pages CMS（https://app.pagescms.org/）にリポジトリをつなぎ、担当者のメールアドレスを招待します。

## 5. 日常の更新

- 営業日・開庫日・イベント：Googleカレンダー（3つのカレンダー）
- お知らせ・活動レポート・一行お知らせ・事業報告書PDF・基本情報：Pages CMS
- 手順：同梱の「担当者向けガイド」（PDF）

## 6. 同梱の資料

- 仕様書兼操作マニュアル（PDF）：サイトの仕様、更新手順、公開環境、確認項目
- 担当者向けガイド（PDF）：日常の更新と、うまく反映されないときの連絡方法
- `docs/operation-manual.md`：運用手順の詳細（公開手順・日常更新・費用・復旧）
- `docs/仮URL公開の手順.md`：仮のURL（workers.dev）で公開して確認する手順
- `docs/redirect-map.md`：旧アドレス → 新アドレスの対応表
