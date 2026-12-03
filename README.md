# RepLog - 爬虫類管理記録

爬虫類の給餌・体重・繁殖記録をスマホで素早く入力し、PCで成長グラフや履歴を見返してブログ記事に活用するための PWA です。
サーバー・ログインなし。データは各端末のブラウザ内（IndexedDB）に保存されます。

- 仕様：[SPEC.md](SPEC.md)
- 公開手順（初心者向け）：[DEPLOY.md](DEPLOY.md)

## 開発

```powershell
npm install
npm run dev       # 開発サーバー http://localhost:5173
npm run build     # 本番ビルド（dist/）
npm run preview   # 本番ビルドの確認 http://localhost:4173/replog/
npm run icons     # public/icon.svg から PWA アイコンを再生成
```

## 技術スタック

React 19 + TypeScript + Vite / Tailwind CSS v4 / Dexie.js（IndexedDB）/ Recharts / html-to-image / vite-plugin-pwa / GitHub Pages（GitHub Actions で自動デプロイ）
