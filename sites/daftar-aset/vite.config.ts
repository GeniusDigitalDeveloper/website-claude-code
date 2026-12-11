import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// base './' supaya boleh dihoskan di mana-mana folder (GitHub Pages, Vercel, Netlify, pelayan sekolah).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/logo.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Daftar Aset QR',
        short_name: 'Daftar Aset',
        description: 'Daftar aset, jana QR, cetak tag dan imbas untuk lihat penanggungjawab.',
        lang: 'ms',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#ecfdf5',
        theme_color: '#047857',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] }
    })
  ]
})
