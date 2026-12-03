# RepLog を GitHub Pages で公開する手順（初心者向け）

公開すると、スマホから `https://<あなたのGitHubユーザー名>.github.io/replog/` で開けるようになります。
一度設定すれば、以降は **ファイルを変更して GitHub に送る（push）だけで自動的に公開が更新** されます。

> **データについて**：記録データは各端末のブラウザ内（IndexedDB）にだけ保存され、GitHub には一切アップロードされません。リポジトリを「公開（Public）」にしても記録が見られることはありません。

---

## 全体の流れ

1. GitHub アカウントを作る
2. GitHub Desktop をインストールする
3. このフォルダを GitHub に公開（push）する
4. GitHub Pages を有効にする
5. 公開されたか確認する
6. スマホのホーム画面に追加する

所要時間の目安：30分ほど

---

## 1. GitHub アカウントを作る（持っていれば飛ばしてOK）

1. https://github.com/signup を開く
2. メールアドレス・パスワード・ユーザー名を入力して登録
3. 届いたメールの確認コードを入力

**ユーザー名は公開URLの一部になります**（例：ユーザー名が `taro-reptile` なら `https://taro-reptile.github.io/replog/`）。

---

## 2. GitHub Desktop をインストールする

コマンドを使わずにボタン操作で GitHub とやりとりできる公式アプリです（Git も一緒に入ります）。

1. https://desktop.github.com/ を開き、「Download for Windows」をクリック
2. ダウンロードした `GitHubDesktopSetup-x64.exe` を実行（自動でインストールされて起動します）
3. 「Sign in to GitHub.com」をクリック → ブラウザが開くので GitHub にログインして「Authorize desktop」を許可
4. 「Configure Git」画面で名前とメールアドレスを確認して「Finish」
   - ここで入れた名前・メールは変更履歴（コミット）に記録されます。メールを公開したくない場合は、GitHub の Settings → Emails にある `xxxx@users.noreply.github.com` 形式のアドレスを使えます

---

## 3. このフォルダを GitHub に公開（push）する

### 3-1. フォルダを GitHub Desktop に登録する

1. GitHub Desktop のメニュー **File → Add local repository...** を選ぶ
2. 「Local path」の「Choose...」で `C:\Users\REFUGIA\Desktop\replog` を選ぶ
3. 「This directory does not appear to be a Git repository.」と表示されるので、その中の **「create a repository」** リンクをクリック
4. 表示された画面で以下を確認して **「Create repository」**
   - Name: `replog`
   - Git ignore: **None**（このフォルダには設定済みの `.gitignore` があります）
   - License: None でOK

### 3-2. 最初のコミットを確認する

- 左側の「Changes」タブに**ファイルが並んでいる場合**：左下の「Summary」に `Initial commit` と入力して **「Commit to main」** をクリック
- **何も並んでいない場合**：自動で最初のコミットが作られています。「History」タブに `Initial commit` があればOKです

> `node_modules` や `dist` フォルダは `.gitignore` で除外されているので、一覧に出なくて正常です。

### 3-3. GitHub に公開する

1. 上部の **「Publish repository」** ボタンをクリック
2. 以下を設定して **「Publish repository」**
   - Name: **`replog`**（必ずこの名前。URL と設定がこの名前に合わせてあります）
   - **「Keep this code private」のチェックを外す**
     （無料プランの GitHub Pages は公開リポジトリでのみ使えます）

完了すると、ブラウザで `https://github.com/<ユーザー名>/replog` を開くとファイル一覧が見えるようになります。

---

## 4. GitHub Pages を有効にする

1. ブラウザで `https://github.com/<ユーザー名>/replog` を開く
2. 上部メニューの **「Settings」**（歯車アイコン）をクリック
3. 左メニューの **「Pages」** をクリック
4. 「Build and deployment」の **Source** を **「GitHub Actions」** に変更
   （「Deploy from a branch」ではありません。選ぶだけで保存されます）

---

## 5. 公開されたか確認する

1. リポジトリ上部の **「Actions」** タブを開く
2. 「Deploy to GitHub Pages」が実行されていることを確認
   - 🟡 黄色：実行中（1〜2分待つ）
   - ✅ 緑：成功！
   - ❌ 赤：失敗（下の「うまくいかないとき」を参照）
3. 成功したら `https://<ユーザー名>.github.io/replog/` を開く → アプリが表示されれば公開完了です 🎉

> **手順4より先に push した場合**：最初の実行は失敗（❌）していることがあります。
> その場合は Actions タブ → 左の「Deploy to GitHub Pages」→ 右上の **「Run workflow」→「Run workflow」** で再実行してください。

---

## 6. スマホのホーム画面に追加する

ホーム画面に追加すると、アプリのように全画面で起動し、**電波がない場所でも使えます**。

### iPhone（Safari）
1. Safari で `https://<ユーザー名>.github.io/replog/` を開く
2. 下部の **共有ボタン**（□に↑）をタップ
3. **「ホーム画面に追加」** →「追加」

### Android（Chrome）
1. Chrome で同じURLを開く
2. 右上の **︙** メニュー → **「ホーム画面に追加」**（または「アプリをインストール」）

> **iPhone の注意**：Safari のタブで開いた場合と、ホーム画面から開いた場合では**データが別々**です。記録は必ずホーム画面のアイコンから開いて入力してください。

---

## 今後アプリを更新するとき

1. ファイルを変更する（Claude Code に頼む等）
2. GitHub Desktop を開くと、左の「Changes」に変更されたファイルが並ぶ
3. 左下の「Summary」に変更内容を一言書く（例：`体重グラフの色を変更`）→ **「Commit to main」**
4. 上部の **「Push origin」** をクリック
5. 1〜2分で自動的に公開サイトが更新されます

スマホ側のアプリは、次に開いたときに裏で新しい版をダウンロードし、**その次に開いたときから**新しい版になります（すぐ反映したい場合は、アプリを一度完全に閉じてから開き直してください）。

---

## データの引っ越し・バックアップ

開発中に `http://localhost:5173` で入力したデータは、公開サイトには引き継がれません（ブラウザはURLごとにデータを分けて保存するため）。

- **移したい場合**：開発版の「💾 データ」→「JSONを書き出す」→ 公開版の「💾 データ」→「JSONファイルを選択」で読み込む
- **スマホ → PC**：スマホで書き出したJSONを、メール・クラウドドライブ・LINEの自分用トーク等でPCに送り、PC版で読み込む
- **定期バックアップ推奨**：スマホのデータはブラウザ内にしかありません。機種変更やブラウザのデータ削除に備え、ときどきJSONを書き出して保管してください

---

## うまくいかないとき

| 症状 | 確認すること |
| --- | --- |
| Actions が ❌ 失敗 | Settings → Pages の Source が「GitHub Actions」になっているか確認し、「Run workflow」で再実行 |
| ページが真っ白・404 | リポジトリ名が `replog` になっているか（別名にした場合は `vite.config.ts` の `REPO_NAME` を同じ名前に変更して push） |
| Actions タブに何も出ない | GitHub Desktop で「Push origin」まで済んでいるか確認 |
| 更新が反映されない | スマホのアプリを完全に閉じて2回開き直す |
| 「Keep this code private」で公開してしまった | Settings → General の一番下「Change visibility」で Public に変更 |

---

## 参考：コマンドで操作したい場合

GitHub Desktop の代わりにコマンドを使う場合（Git のインストールが必要）：

```powershell
winget install --id Git.Git -e
```

インストール後、PowerShell を開き直してから、GitHub 上で空の `replog` リポジトリ（Public・README なし）を作成し、以下を実行します：

```powershell
cd C:\Users\REFUGIA\Desktop\replog
git init -b main
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/<ユーザー名>/replog.git
git push -u origin main
```

その後は手順4（Pages を有効化）へ進んでください。
