import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// public/icon.svg から PWA 用アイコン一式を生成する（npm run icons）
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, resizeOptions: { background: '#15803d' } },
    apple: { ...minimal2023Preset.apple, padding: 0.1, resizeOptions: { background: '#15803d' } },
  },
  images: ['public/icon.svg'],
})
