---
name: website-v6
description: Bina website/dashboard gaya "Website V6" (Spatial Glass) yang ditiru daripada video Dashboard V63 — bilik kabur hangat, tetingkap kaca rose, sidebar kaca terapung, kad merah delima, transisi kabur, nombor scramble, cincin progres berorbit. Guna bila pengguna sebut "website V6", "gaya V6", "template V6" atau /website-v6.
---

# Website V6 — gaya "Spatial Glass"

Kata kunci: **"website V6"**. Bila ustaz sebut, bina dengan gaya dan komponen dalam skill ini.
Skill ini menambah lapisan visual. Aliran kerja kekal ikut `website-builder`
(design system → komponen → QA), dan peraturan dalam `CLAUDE.md` root tetap terpakai.

## Isi skill

| Fail | Guna |
|---|---|
| `references/analisis-video.md` | Analisis video babak demi babak: susun atur, token warna, masa animasi, kesan "wow" |
| `references/rujukan-frame.jpg` | Satu frame rujukan daripada video |
| `template/app/globals.css` | Token `@theme` + kelas kaca `.v6-*` (dalam `@layer components`), latar `.v6-room`, fallback TV, print |
| `template/components/motion.tsx` | `Page`, `Item`, `pageVariants`, `itemVariants`, `EASE` — transisi kabur masuk/keluar |
| `template/components/Shell.tsx` | `Shell` (sidebar kaca + tab bawah mudah alih + laci + ⌘K), `Segmented`, `PageHeader`, `Btn` |
| `template/components/charts.tsx` | `ProgressRing` (orbit), `Sparkline`, `StackedBars` (belang), `HBarList`, `Donut`, `LineChart` |
| `template/components/StatCard.tsx` | Kad statistik + sparkline + lencana perubahan |
| `template/components/Scramble.tsx` | Nombor "scramble" seperti dalam video |
| `template/components/Splash.tsx` | Skrin pembuka (logo → workspace muncul daripada kabur) |
| `template/DEMO.md` | Contoh halaman papan pemuka minimum |

Pelaksanaan penuh dan teruji: `sites/akademik-camar/` (Akademik Camar).

## Langkah

1. **Stack:** Next.js App Router + Tailwind v4 + `motion` + `lucide-react`
   (`npm i motion lucide-react @fontsource-variable/inter @fontsource/instrument-serif`).
2. Salin `template/app/globals.css` ke `src/app/globals.css` dan `template/components/*` ke
   `src/components/v6/`. Buang bahagian `@media print` jika tidak perlu.
3. Tukar warna jenama di `@theme` (`--color-crimson*`, `--color-ink*`) dan `:root` (`--v6-*`)
   ikut MASTER.md projek. Kekalkan struktur: latar bilik hangat → tetingkap kaca → kad kaca + satu kad warna pekat.
4. Susun halaman: `<Splash>` → `<Shell>` → `<AnimatePresence mode="wait"><motion.div key={view} exit={{opacity:0, filter:"blur(12px)"}}>`
   → `<Page>` → beberapa `<Item>`.
5. Pilih **3–5 kesan wow** sahaja (cadangan: transisi kabur, scramble angka, cincin berorbit, pil sidebar `layoutId`, bar belang).
6. QA: `npm run build` + `screenshot.mjs` pada 375/768/1440 (+1920 untuk TV), semak sendiri.

## Perangkap yang sudah diselesaikan (jangan ulang)

- **Kelas `.v6-*` MESTI dalam `@layer components`.** Jika tidak, `position: relative` di situ
  mengalahkan utiliti Tailwind `fixed`/`sticky`/`rounded-none` → tab bawah mudah alih jadi item flex dan
  layout 375px rosak.
- Grid satu lajur di mudah alih: guna `grid-cols-[minmax(0,1fr)]`, bukan `grid` kosong (lajur `auto` boleh melimpah).
- `<fieldset>` perlu `min-w-0` (min-width lalai = min-content → scroll mendatar).
- Elemen anak `AnimatePresence` mesti `motion.*` dengan `key` supaya animasi keluar berjalan.
- iOS: input ≥16px, `viewportFit: "cover"`, `safe-b`/`safe-t` untuk inset. TV: `html` font-size naik di 1920/2560/3400px.
- Pelayar tanpa `backdrop-filter`: blok `@supports not` beri warna pejal (kontras kekal ≥ 4.5:1).
- Animasi hanya `transform`/`opacity`/`filter`; hormati `prefers-reduced-motion` (sudah dalam CSS dan `Splash`).

## Kredit

Resipi kaca diadaptasi daripada komponen 21st.dev "Adjustable Glass Dashboard"
(https://21st.dev/@automateflows/components/adjustable-glass-dashboard). Gaya keseluruhan dianalisis
daripada video "Dashboard V63" yang ustaz kongsi.
