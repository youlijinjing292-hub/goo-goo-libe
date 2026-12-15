# 仮のURL（workers.dev）でホームページを見られるようにする手順

> 対象：サイトの公開を担当する編集者
> 目的：独自ドメイン（goo-goo-libe.jp）へ切り替える前に、`https://goo-goo-libe.（アカウント固有の名前）.workers.dev` という仮のURLで、北川様がサイトを確認できる状態にします。
> 所要時間の目安：アカウント作成とファイルの保存で1時間ほど、公開の実行で5〜10分
> 費用：すべて無料プランで行えます。

---

## 0. 準備済みのこと（確認済み）

- 公開の設定（`wrangler.jsonc`）は、公開の試験（実際には公開しない確認）で問題なく読み込めました。公開するファイルは10,634個で、無料プランの上限（2万個）に収まっています。
- 仮のURLは、検索結果に載らないように設定してあります（`public/_headers` の `X-Robots-Tag: noindex`。本番のドメインには付きません）。
- 公開の流れ（`.github/workflows/deploy.yml`）は、GitHubの画面から手動で実行できます。

## 1. この手順で必要になる3つのもの

| 必要なもの | 用意する人 | 備考 |
|---|---|---|
| GitHub のアカウント | 団体（または編集者） | 無料。ログインに使うメールアドレスを決めておきます |
| Cloudflare のアカウント | 団体（または編集者） | 無料プラン |
| サイトのファイル一式 | ZIPの `03_ホームページ本体・編集用データ一式` | 展開して使います |

アカウントの名義（団体のメールアドレスにするか、ご自身にするか）を先に決めてください。後から変えるのは手間がかかります。

---

## 2. GitHub にサイトを保存する

### 2-1. アカウントを作る

1. https://github.com/signup を開きます。
2. メールアドレス、パスワード、ユーザー名を入力します。
3. メールに届く確認コードを入力します。

### 2-2. 保存先（リポジトリ）を作る

1. GitHub の右上の「＋」→「New repository」を押します。
2. 「Repository name」に `goo-goo-libe` と入力します。
3. 公開の範囲は **「Public」** を選びます。（自動更新の無料枠が無制限になります。サイトの中身は、もともと公開される情報です）
4. 「Add a README file」などのチェックは入れません。
5. 「Create repository」を押します。

### 2-3. サイトのファイルを保存する

ファイルが約9,600個あるため、ブラウザからのアップロードはできません。次のどちらかで保存します。

**方法A：GitHub Desktop（画面で操作できます）**

1. https://desktop.github.com/ から GitHub Desktop を入れ、GitHub のアカウントでサインインします。
2. ZIP（`納品一式_編集者向け.zip`）を展開し、中の `03_ホームページ本体・編集用データ一式` フォルダを、分かりやすい場所に置きます。
3. GitHub Desktop の「File」→「Add local repository」で、そのフォルダを選びます。
4. 「create a repository」と表示されたら、それを押して作成します。
5. 左下の「Summary」に「最初の保存」と入力し、「Commit to main」を押します。
6. 上の「Publish repository」を押し、名前が `goo-goo-libe` であることを確認して、「Keep this code private」のチェックを**外して**から「Publish repository」を押します。

**方法B：コマンド（Git を入れている場合）**

フォルダ `03_ホームページ本体・編集用データ一式` を開いた PowerShell で、順に実行します。

```powershell
git init -b main
```

```powershell
git add -A
```

```powershell
git commit -m "最初の保存"
```

```powershell
git remote add origin https://github.com/（ユーザー名）/goo-goo-libe.git
```

```powershell
git push -u origin main
```

**どちらの場合も、保存先の枝（ブランチ）の名前は `main` にしてください。** 自動更新は `main` に保存されたときに動きます。

---

## 3. Cloudflare の準備

### 3-1. アカウントを作る

1. https://dash.cloudflare.com/sign-up を開きます。
2. メールアドレスとパスワードを入力し、届いたメールで確認します。
3. 無料プラン（Free）のままで進みます。

### 3-2. 「アカウントID」を控える

1. Cloudflare にログインし、左のメニューの「Workers & Pages」を開きます。
2. 画面の右側にある「Account ID」の英数字を、コピーして控えます。

### 3-3. 「APIトークン」（GitHubがCloudflareに公開をお願いするための合言葉）を作る

1. 右上の人型アイコン →「My Profile」→「API Tokens」を開きます。
2. 「Create Token」を押します。
3. テンプレート **「Edit Cloudflare Workers」** の「Use template」を押します。
4. 内容はそのままで「Continue to summary」→「Create Token」を押します。
5. 表示された合言葉（トークン）を**今のうちにコピー**します。後からは見られません。

**この合言葉は、他人に見せたり、ファイルやメールに書いたりしないでください。** 次の手順で GitHub の画面にだけ入力します。

---

## 4. 合言葉を GitHub に登録する

1. GitHub のリポジトリ `goo-goo-libe` を開きます。
2. 「Settings」→「Secrets and variables」→「Actions」を開きます。
3. 「New repository secret」を押します。
4. 「Name」に `CLOUDFLARE_API_TOKEN`、「Secret」に手順3-3でコピーした合言葉を入力して、「Add secret」を押します。
5. もう一度「New repository secret」を押します。
6. 「Name」に `CLOUDFLARE_ACCOUNT_ID`、「Secret」に手順3-2で控えたアカウントIDを入力して、「Add secret」を押します。

---

## 5. 公開を実行する

1. GitHub のリポジトリの「Actions」を開きます。
2. 左の「deploy」を選び、右の「Run workflow」→「Run workflow」を押します。
3. 5〜10分待ちます。一番上の行が **緑のチェック** になれば成功です。
4. 赤いバツになったときは、その行を開いて、赤くなっている段階の名前と、表示されているエラーの文を控えます。

**よくあるつまずき：仮のURLの名前（サブドメイン）が未登録のとき**

「workers.dev subdomain」に関するエラーが出たときは、Cloudflare の画面で、仮のURLに使う名前を1回だけ登録します。

1. Cloudflare の「Workers & Pages」を開きます。
2. 「Your subdomain」（またはサブドメインの登録）の案内が出ていれば、希望の名前（英数字）を入力して登録します。
3. もう一度、手順5を実行します。

---

## 6. 仮のURLを確認して、北川様に共有する

1. Cloudflare の「Workers & Pages」→「goo-goo-libe」を開きます。
2. 「Settings」→「Domains & Routes」に表示される、`https://goo-goo-libe.（名前）.workers.dev` が仮のURLです。
3. そのURLを、スマホとパソコンで開いて、表示を確認します。
4. 問題がなければ、このURLを北川様に送ります。

### 確認していただくときの注意（北川様への伝え方）

- 仮のURLは、URLを知っていれば誰でも開けます（パスワードはありません）。関係者だけに送ってください。
- **予定の表示は、見本のデータです。** Googleカレンダーの公開URLを設定するまでは、カレンダー・「ひらいてる日」・イベントには、あらかじめ入れてある見本の予定が出ます。
- **お問い合わせフォームは、まだ送信できません。** 送信先のキー（Web3Forms）を設定するまでは、メールが届きません。
- LINEのボタンや、地図の位置の情報も、設定前のものがあります。

これらの設定を入れる手順は、`docs/operation-manual.md` の「A-1. 事前準備」にあります。

---

## 7. このあとの更新について

- 仮のURLでも、Pages CMS で保存すると、2〜3分でサイトに反映されます（Pages CMS をつなぐ手順は、`docs/operation-manual.md` の「A-2」の最後を参照）。
- 毎時0分（日本時間の7時〜22時）に、自動で作り直されます。
- 独自ドメイン（goo-goo-libe.jp）への切り替えは、`docs/operation-manual.md` の「A-3」以降を参照してください。切り替え後は、仮のURLも引き続き開けます。
