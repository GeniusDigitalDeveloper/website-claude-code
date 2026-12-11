import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/*
  Binaan:
  - Production (permatacamar.org/aset): VITE_BASE=/aset/ VITE_PUBLIC_URL=https://permatacamar.org/aset VITE_BUILD=<git tree>
  - Pratonton artifact: VITE_DEMO=1 (base './', data contoh, tiada Firebase)
  Tiada service worker: aplikasi menyemak version.json dan muat semula sendiri bila ada versi baharu.
*/
const base = process.env.VITE_BASE || './'

/** Manifest aplikasi (Tambah ke Skrin Utama). Skop = /aset (tanpa "/" akhir, sama dengan pautan rasmi). */
function manifest(): Plugin {
  const abs = base.startsWith('/')
  const scope = abs ? base.replace(/\/$/, '') || '/' : './'
  return {
    name: 'daftar-aset-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.webmanifest',
        source: JSON.stringify(
          {
            name: 'Daftar Aset QR',
            short_name: 'Daftar Aset',
            description: 'Daftar aset, jana QR, cetak tag dan imbas untuk lihat penanggungjawab.',
            lang: 'ms',
            id: scope,
            start_url: scope,
            scope,
            display: 'standalone',
            background_color: '#ecfdf5',
            theme_color: '#047857',
            icons: [
              { src: `${base}icons/permata-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
              { src: `${base}icons/permata-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
              { src: `${base}icons/permata-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              { src: `${base}icons/permata.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
            ]
          },
          null,
          2
        )
      })
    },
    transformIndexHtml() {
      return [{ tag: 'link', attrs: { rel: 'manifest', href: `${base}manifest.webmanifest` }, injectTo: 'head' }]
    }
  }
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), manifest()]
})
