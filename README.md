# カポエイラ月謝管理アプリ

カポエイラグループのメンバーの月謝支払い状況を管理するWebアプリです。

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

---

## 機能

- **管理者**: 全メンバーの月謝支払い状況を一覧確認・更新、メンバーの追加・削除
- **メンバー**: 自分の名前とパスワードでログインして、自分の支払い状況を確認

---

## Renderへのデプロイ手順（初心者向け）

### 必要なもの

- GitHubアカウント（無料）
- Renderアカウント（無料）

---

### ステップ1: GitHubにコードをアップロードする

1. **GitHubにアクセス** → https://github.com
2. 右上の「**Sign up**」からアカウントを作成（すでにある場合はログイン）
3. ログイン後、右上の「**＋**」ボタン → 「**New repository**」をクリック
4. 以下のように入力：
   - **Repository name**: `capoeira-fee-manager`
   - **Public** または **Private** を選択（どちらでもOK）
   - 「**Create repository**」をクリック
5. 次の画面で「**uploading an existing file**」のリンクをクリック
6. このzipファイルを解凍してできたフォルダの中身を**すべてドラッグ＆ドロップ**
7. 「**Commit changes**」をクリック

> 💡 **ヒント**: ファイルが多い場合は、GitHubデスクトップアプリ（https://desktop.github.com）を使うと便利です。

---

### ステップ2: Renderアカウントを作成する

1. **Renderにアクセス** → https://render.com
2. 「**Get Started for Free**」をクリック
3. 「**GitHub**」でサインアップ（GitHubアカウントと連携）
4. GitHubの認証画面が出たら「**Authorize Render**」をクリック

---

### ステップ3: Renderにデプロイする

1. Renderのダッシュボードで「**New +**」→「**Web Service**」をクリック
2. 「**Connect a repository**」でGitHubを選択
3. 先ほど作成した「**capoeira-fee-manager**」リポジトリを選択
4. 以下の設定を確認・入力：

   | 項目 | 値 |
   |------|-----|
   | **Name** | capoeira-fee-manager |
   | **Region** | Singapore（日本から近い） |
   | **Branch** | main |
   | **Build Command** | `npm install && npm run build` |
   | **Start Command** | `npm start` |
   | **Plan** | Free |

5. 「**Advanced**」をクリックして環境変数を設定：

   | 変数名 | 値 | 説明 |
   |--------|-----|------|
   | `NODE_ENV` | `production` | 本番環境設定 |
   | `SESSION_SECRET` | （ランダムな文字列） | セッション暗号化キー |
   | `ADMIN_PASSWORD` | 任意のパスワード | 管理者ログインパスワード |
   | `MEMBER_PASSWORD` | 任意のパスワード | メンバー共通パスワード |
   | `PORT` | `10000` | サーバーポート |
   | `DATABASE_PATH` | `/opt/render/project/data/db.sqlite` | DBファイルパス |

   > 💡 `SESSION_SECRET` は https://generate-secret.vercel.app/32 で生成できます

6. 「**Disk**」セクションで「**Add Disk**」をクリック：
   - **Name**: `capoeira-data`
   - **Mount Path**: `/opt/render/project/data`
   - **Size**: 1 GB

7. 「**Create Web Service**」をクリック

---

### ステップ4: デプロイ完了を待つ

- デプロイには **3〜5分** かかります
- ログに「✅ カポエイラ月謝管理サーバー起動」と表示されれば成功
- 画面上部に表示される `https://capoeira-fee-manager-xxxx.onrender.com` がアプリのURLです

---

### ステップ5: 初回設定

1. アプリのURLにアクセス
2. 「**管理者**」タブを選択してログイン（設定した `ADMIN_PASSWORD` を入力）
3. メンバーを追加する
4. メンバーには以下を伝える：
   - アプリのURL
   - 自分の名前（登録した通りに入力）
   - `MEMBER_PASSWORD` で設定したパスワード

---

## パスワードの変更方法

Renderのダッシュボードから変更できます：

1. Renderダッシュボード → サービスを選択
2. 「**Environment**」タブをクリック
3. 変更したい変数の値を編集
4. 「**Save Changes**」→ 自動で再デプロイされます

---

## ローカルでの起動方法（開発者向け）

```bash
# 依存パッケージのインストール
npm install

# 環境変数の設定
cp .env.example .env
# .env ファイルを編集してパスワードを設定

# 開発サーバーの起動（フロントエンドとバックエンドを別々に起動）
# ターミナル1: バックエンド
npm run dev

# ターミナル2: フロントエンド（別ターミナルで）
cd client && npx vite

# または本番ビルドして起動
npm run build
npm start
```

ブラウザで http://localhost:3001 にアクセス

---

## ファイル構成

```
capoeira-fee-manager/
├── server/
│   ├── index.ts      # サーバー本体（API・認証）
│   └── db.ts         # データベース操作
├── client/
│   ├── src/
│   │   ├── App.tsx              # アプリのルート
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx    # ログイン画面
│   │   │   ├── AdminDashboard.tsx  # 管理者画面
│   │   │   └── MemberDashboard.tsx # メンバー画面
│   │   └── lib/api.ts           # API通信
│   └── index.html
├── data/             # SQLiteデータベース（自動作成）
├── .env.example      # 環境変数のサンプル
├── render.yaml       # Renderデプロイ設定
└── README.md         # このファイル
```

---

## よくある質問

**Q: 無料プランで使えますか？**
A: はい。Renderの無料プランで動作します。ただし、15分間アクセスがないとスリープ状態になり、次のアクセス時に起動に30秒ほどかかります。

**Q: データは消えませんか？**
A: Diskを設定することでデータは永続化されます。ただし、Renderの無料プランではDiskが使えない場合があります。その場合は有料プラン（$7/月〜）が必要です。

**Q: メンバーのパスワードを個別に設定できますか？**
A: 現在は全メンバー共通のパスワードです。個別パスワードが必要な場合はカスタマイズが必要です。

**Q: パスワードを忘れた場合は？**
A: Renderダッシュボードの環境変数から確認・変更できます。

---

## 技術スタック

- **バックエンド**: Node.js + Express + TypeScript
- **データベース**: SQLite（better-sqlite3）
- **フロントエンド**: React + TypeScript + Vite
- **認証**: JWT（jose）
- **デプロイ**: Render.com
