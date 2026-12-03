import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages では https://<ユーザー名>.github.io/replog/ で公開されるため、本番ビルドの base をリポジトリ名に合わせる
const REPO_NAME = 'replog'

// （開発サーバー npm run dev はルート / のまま。ビルドと preview は /replog/）
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? `/${REPO_NAME}/` : '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 新しいバージョンを公開したら、次回起動時に自動で更新する
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'icon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'RepLog - 爬虫類管理記録',
        short_name: 'RepLog',
        description: '爬虫類の給餌・体重・繁殖記録をスマホで素早く入力するアプリ',
        lang: 'ja',
        theme_color: '#166534',
        background_color: '#f5f5f4',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // アプリ本体（グラフの分割チャンク含む）をすべて事前キャッシュしてオフラインで動かす
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
}))
