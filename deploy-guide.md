# Renderデプロイ 詳細手順書

> カポエイラ月謝管理アプリを Render.com に無料でデプロイする手順です。
> 技術的な知識がなくても、この手順通りに進めれば完了できます。

---

## 所要時間

約 **15〜20分**（初回のみ）

---

## 事前準備

以下の2つのアカウントを用意してください（どちらも無料）：

- [ ] **GitHubアカウント** → https://github.com
- [ ] **Renderアカウント** → https://render.com

---

## PART 1: GitHubにコードをアップロードする

### 1-1. GitHubにログイン

1. https://github.com にアクセス
2. 右上の「Sign in」からログイン
   - アカウントがない場合は「Sign up」から無料登録

---

### 1-2. 新しいリポジトリを作成

1. ログイン後、右上の「**＋**」アイコンをクリック
2. 「**New repository**」を選択

   ```
   ┌─────────────────────────────────────┐
   │  Repository name: capoeira-fee-manager │
   │  ○ Public  ● Private               │
   │  [Create repository]                │
   └─────────────────────────────────────┘
   ```

3. 「**Create repository**」をクリック

---

### 1-3. ファイルをアップロード

1. 作成されたリポジトリのページで「**uploading an existing file**」のリンクをクリック

   > ページ中央あたりに「…or upload files」という文字があります

2. このzipファイル（`capoeira-fee-manager.zip`）を解凍する
3. 解凍してできたフォルダの**中身をすべて**ドラッグ＆ドロップ

   > ⚠️ フォルダごとではなく、フォルダの**中身**をドロップしてください

4. 画面下部の「**Commit changes**」をクリック
5. アップロードが完了するまで待つ（ファイル数によって1〜2分）

---

## PART 2: Renderアカウントを作成する

### 2-1. Renderに登録

1. https://render.com にアクセス
2. 「**Get Started for Free**」をクリック
3. 「**GitHub**」ボタンをクリックしてGitHubアカウントで登録

   ```
   ┌─────────────────────────────┐
   │  Sign up with GitHub        │
   │  [GitHub ロゴ] Continue     │
   └─────────────────────────────┘
   ```

4. GitHubの認証画面が出たら「**Authorize Render**」をクリック
5. メールアドレスの確認メールが届いたら確認する

---

## PART 3: Renderにデプロイする

### 3-1. 新しいWeb Serviceを作成

1. Renderダッシュボード（https://dashboard.render.com）にアクセス
2. 「**New +**」ボタンをクリック
3. 「**Web Service**」を選択

---

### 3-2. GitHubリポジトリを接続

1. 「**Connect a repository**」画面で「**GitHub**」を選択
2. 「**Connect GitHub**」をクリックしてGitHubと連携
3. リポジトリ一覧から「**capoeira-fee-manager**」を選択
4. 「**Connect**」をクリック

---

### 3-3. 基本設定を入力

以下の通りに設定してください：

| 設定項目 | 入力値 |
|---------|--------|
| **Name** | `capoeira-fee-manager` |
| **Region** | `Singapore (Southeast Asia)` |
| **Branch** | `main` |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |
| **Plan** | `Free` |

---

### 3-4. 環境変数を設定する

「**Advanced**」をクリックして展開し、「**Add Environment Variable**」で以下を追加：

| Key（変数名） | Value（値） | 説明 |
|-------------|------------|------|
| `NODE_ENV` | `production` | 本番環境モード |
| `PORT` | `10000` | ポート番号 |
| `SESSION_SECRET` | ※下記参照 | セッション暗号化キー |
| `ADMIN_PASSWORD` | 好きなパスワード | 管理者ログイン用 |
| `MEMBER_PASSWORD` | 好きなパスワード | メンバー共通パスワード |
| `DATABASE_PATH` | `/opt/render/project/data/db.sqlite` | DBファイルの場所 |

**SESSION_SECRETの生成方法：**
1. https://generate-secret.vercel.app/32 にアクセス
2. 表示された文字列をコピーして貼り付け

> ⚠️ `ADMIN_PASSWORD` と `MEMBER_PASSWORD` は必ず変更してください！

---

### 3-5. ディスク（データ保存領域）を設定する

> ⚠️ この設定をしないとデータが消えます！

1. 「**Advanced**」の中の「**Add Disk**」をクリック
2. 以下を入力：

   | 項目 | 値 |
   |------|-----|
   | **Name** | `capoeira-data` |
   | **Mount Path** | `/opt/render/project/data` |
   | **Size** | `1 GB` |

> 💡 Renderの無料プランではDiskが使えない場合があります。
> その場合は「**Starter**プラン（$7/月）」が必要です。

---

### 3-6. デプロイを開始

1. 画面下部の「**Create Web Service**」をクリック
2. デプロイが自動的に開始されます
3. ログに以下が表示されれば成功：

   ```
   ✅ カポエイラ月謝管理サーバー起動: http://localhost:10000
   ```

4. 画面上部のURLをコピー（例: `https://capoeira-fee-manager-xxxx.onrender.com`）

---

## PART 4: アプリを使い始める

### 4-1. 管理者としてログイン

1. コピーしたURLにアクセス
2. 「**管理者**」タブをクリック
3. 設定した `ADMIN_PASSWORD` を入力してログイン

### 4-2. メンバーを登録する

1. 管理者ダッシュボードの下部にある入力欄にメンバーの名前を入力
2. 「＋ 追加」をクリック
3. 全メンバーを登録する

### 4-3. メンバーに使い方を伝える

メンバーには以下の情報を伝えてください：

```
【カポエイラ月謝管理アプリ】

URL: https://capoeira-fee-manager-xxxx.onrender.com
（実際のURLに変更してください）

ログイン方法:
1. 上記URLにアクセス
2. 「メンバー」タブを選択
3. お名前: （登録した名前を正確に入力）
4. パスワード: ●●●●●●（管理者から別途お知らせします）
```

---

## パスワードの変更方法

1. https://dashboard.render.com にアクセス
2. 「capoeira-fee-manager」サービスをクリック
3. 左メニューの「**Environment**」をクリック
4. 変更したい変数の鉛筆アイコンをクリックして編集
5. 「**Save Changes**」をクリック
6. 自動的に再デプロイされます（約2〜3分）

---

## トラブルシューティング

### アプリが開かない・遅い

- Renderの無料プランは15分間アクセスがないとスリープします
- 最初のアクセス時は30秒〜1分かかることがあります
- 少し待ってから再度アクセスしてください

### 「メンバーが見つかりません」と表示される

- 名前の入力が登録時と完全に一致しているか確認してください
- 全角・半角、スペースの有無も確認してください

### ログインできない

- パスワードが正しいか確認してください
- Renderダッシュボードの「Environment」で設定したパスワードを確認してください

### データが消えた

- Diskの設定が正しくされているか確認してください
- Renderダッシュボードの「Disks」タブで確認できます

---

## 料金について

| プラン | 月額 | 特徴 |
|--------|------|------|
| **Free** | 無料 | スリープあり、Disk使用不可 |
| **Starter** | $7 | スリープなし、Disk使用可能 |

> 💡 継続的に使用する場合は **Starter プラン** をお勧めします。
> データを永続化するためにDiskが必要です。

---

## サポート

問題が解決しない場合は、Renderの公式ドキュメントを参照してください：
https://render.com/docs
