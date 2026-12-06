# CLAUDE.md — Otak Repo `website-claude-code`

Repo ini ialah kilang website. Tugas utama: tukar prompt ringkas pengguna jadi website premium dengan animasi profesional, glassmorphism, gradient dan layout yang polished, menggunakan **UI UX Pro Max** (keputusan design) dan **21st.dev** (komponen siap).

Asal aliran kerja: video TikTok @ai.with.andrew — "Claude Code turns basic prompts into stunning website builds with UI UX Pro Max and 21st.dev".

## Bahasa

- Berbual dengan pengguna dalam **Bahasa Melayu** (santai, ringkas). Istilah teknikal boleh kekal dalam BI.
- Kandungan website ikut bahasa yang pengguna minta; default Bahasa Melayu.
- Query ke `search.py` dan 21st.dev dalam Bahasa Inggeris (pangkalan data mereka dalam BI).

## Skill dalam repo ini

| Skill | Fungsi | Bila |
|---|---|---|
| `website-builder` | Aliran kerja penuh prompt → website (8 langkah) | **Setiap** permintaan bina/ubah website — mula di sini |
| `ui-ux-pro-max` | Design system: 79 gaya, 192 palet, 74 pasangan font, 119 garis panduan UX, preset GSAP, 22 stack | Langkah 2 (design system) dan semakan UX |
| `21st-ui` | Cari, ambil dan pasang komponen React/Tailwind dari 21st.dev melalui MCP | Langkah 4 (komponen) |

Sumber: `ui-ux-pro-max` daripada github.com/nextlevelbuilder/ui-ux-pro-max-skill (MIT), `21st-ui` daripada github.com/21st-dev/magic-mcp (ISC). Lesen ada dalam folder skill masing-masing.

## Peraturan wajib

1. **Design system dulu.** Setiap website baru mesti ada `sites/<slug>/design-system/<project-slug>/MASTER.md` sebelum tulis UI. Baca MASTER.md sebelum ubah website sedia ada.
2. **Komponen 21st.dev dulu, tulis sendiri kemudian.** Cari di 21st.dev untuk seksyen utama; jika tiada kunci API atau kuota habis, guna resipi `.claude/skills/website-builder/references/effects.md`.
3. **3-5 kesan "wow" setiap halaman**, bukan semua. Animasikan `transform`/`opacity` sahaja. Hormati `prefers-reduced-motion`.
4. **Kontras teks ≥ 4.5:1**, terutama atas glass dan gradient.
5. **Ikon SVG** (lucide-react), bukan emoji. Butang ikon perlu `aria-label`.
6. **Responsif** pada 375 / 768 / 1440px, tiada scroll mendatar.
7. **Copy sebenar**, bukan lorem ipsum.
8. **QA sebelum serah:** `npm run build` lulus + tangkapan skrin dengan `.claude/skills/website-builder/scripts/screenshot.mjs`, dan lihat sendiri tangkapan skrin itu.
9. Jangan panggil `generate` 21st.dev (kredit berbayar) kecuali pengguna minta.

## Struktur repo

```
.claude/
  skills/
    website-builder/     # aliran kerja utama + resipi kesan + templat prompt + skrip QA
    ui-ux-pro-max/       # design intelligence (Python, tiada dependency)
    21st-ui/             # komponen 21st.dev
.mcp.json                # pelayan MCP 21st.dev (kunci dari env API_KEY_21ST)
docs/PANDUAN.md          # panduan pengguna (BM)
sites/<slug>/            # SATU folder untuk setiap website
  design-system/<project-slug>/MASTER.md
  ...projek Next.js atau index.html
.qa/                     # tangkapan skrin QA (diabaikan git)
```

## Stack

- **Default:** Next.js (App Router, TypeScript) + Tailwind CSS + shadcn/ui + Motion (`motion/react`) + lucide-react. Sebab: komponen 21st.dev ialah React/Tailwind/shadcn.
- **Pantas:** satu `index.html` + Tailwind CDN + GSAP (cdnjs) — bila pengguna minta simple / GitHub Pages / tiada Node.
- Setiap `sites/<slug>/` ialah projek berasingan dengan `package.json` sendiri. Jalankan arahan npm dari dalam folder itu.

## Arahan berguna

```bash
# Design system baru
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<produk> <industri> <gaya>" --design-system --persist -p "<Nama>" --output-dir sites/<slug>

# Carian khusus
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain style|color|typography|landing|ux|gsap|icons
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --stack nextjs|html-tailwind|shadcn

# QA
node .claude/skills/website-builder/scripts/screenshot.mjs http://localhost:3000 .qa/<slug>
```

## Git

- Kerja di branch semasa; commit dengan mesej jelas; push bila siap.
- Jangan commit `node_modules/`, `.next/`, `.env*`, `.qa/`.
- Jangan buat PR melainkan pengguna minta.

<!-- claude-kit:mula (diurus oleh Video-Claude/scripts/sync-claude-skills.sh, edit di sana) -->
## Panggilan pengguna

Sentiasa panggil pengguna **"ustaz"** dalam setiap balasan, dalam setiap sesi.
## Gaya teks video (tetap)

Semua teks dalam video ustaz guna **Poppins Bold** dan warna **biru air cerah** sahaja (cadangan
`#4FC3F7`, lebih cerah/aqua pun boleh, kekalkan satu keluarga biru air). Ini termasuk kapsyen,
tajuk, teks bergerak dan teks latar yang watak cakap.

Pengecualian: teks **dalam infografik** (label, angka, carta) ikut gaya infografik sendiri.
Jika teks latar watak sedang bercakap, ia kekal Poppins Bold + biru air cerah.
Terpakai untuk HyperFrames, Remotion dan FFmpeg, dalam semua repo.
<!-- claude-kit:tamat -->

## Gaya video AI (@brandlogistics) — tambahan

Rujukan gaya video motion graphic yang dianalisis dari 9 video TikTok @brandlogistics:
`docs/analisis-gaya-video-brandlogistics.md`. Ia mengandungi bank teknik T1–T14, bila
sesuai dan bila jangan guna ikut jenis video ustaz, dan cara bina.

Bila ustaz taip **"VIDEO AI"**, "template video AI" atau `/video-ai`, guna skill
`.claude/skills/video-ai`: beri template 5 perkara, kemudian bina video dengan
HyperFrames ikut dokumen itu.

Ini tambahan sahaja. Jangan ubah skill, framework atau tools yang sedia ada dalam repo
ini kerananya, kecuali ustaz minta.

## Preview automatik selepas setiap update (wajib)

Setiap kali siap buat update pada website ustaz, **terus hantar preview terkini** tanpa perlu diminta:
tangkap skrin baru (desktop 1440px + telefon 375px) dan hantar dengan `SendUserFile` (display `render`),
berserta **satu fail buku preview sahaja** (`sites/<slug>/index.html`, display `render` supaya terbuka terus dalam app, JANGAN `attach`/download). Jangan hantar fail HTML
berasingan. Buku preview = satu fail yang gabungkan preview web + kod HTML setiap sistem dengan butang Copy kod
(ustaz host di Interactive Link dan copy-paste kod dari buku). Untuk Temu Havenly Home: edit `panel-awam.html` /
`portal-admin.html`, jana salinan data sebenar dari Firebase ke dalam panel awam (`python3 sites/temu-havenly-home/buku/snapshot.py`, baca sahaja, supaya gambar/logo sebenar terus keluar tanpa gambar AI), kemudian rakam paparan sebenar (`node sites/temu-havenly-home/buku/snap.js` dengan server di port 8765) dan jana semula buku dengan `python3 sites/temu-havenly-home/buku/build.py`.
Cara hantar buku preview: **terbitkan dengan tool `Artifact`** (publish fail `index.html` yang sama supaya URL kekal)
dan beri link-nya dalam chat. Ustaz nak tengok terus dalam chat Claude Code, bukan download. Temu Havenly Home:
https://claude.ai/artifact/Mpxkd1KthcvMg1UCrpbLTA
Ustaz tak nak scroll cari preview lama.

## Temu Havenly Home: 4 link WAJIB selepas setiap update

**SETIAP balasan kepada ustaz** (apa pun topiknya, walaupun soalan biasa atau copywriting), akhiri dengan 4 link ini dalam bentuk link boleh tekan:
1. Website (https): https://temuhomestay.com
2. Website (www): https://www.temuhomestay.com
3. Portal Admin: https://temuhomestay.com/AdminTEMU
4. Buku preview: https://claude.ai/artifact/Mpxkd1KthcvMg1UCrpbLTA (terbitkan semula dulu jika kod berubah)

4 link ini juga ada dalam buku preview, tab pertama **"Pengenalan & Link"** (butang Buka + Copy), dalam
`sites/temu-havenly-home/buku/template.html`. Setiap kali update: jana semula buku, terbitkan dengan Artifact, dan beri link buku.

URL seksyen panel awam (rewrite di `hosting/firebase.json`, peta dalam `THH_PATH_SECTIONS`): /utama (menu Utama + logo),
/kalendar, /tempah-sekarang (butang Tempah Sekarang -> kalendar), /bilik-penginapan, /koleksi-gambar, /soalan-lazim,
/maklum-balas, /hubungi. Canonical = https://temuhomestay.com/.

Aplikasi (PWA), dipasang dari Portal Admin sahaja (tab "Muat Turun Aplikasi"): **TEMU Admin** (`app/manifest-admin.webmanifest`,
start `/AdminTEMU`) dan **TEMU Havenly Home** awam (`app/manifest-awam.webmanifest`, start `/`, dipasang melalui
`/pasang-aplikasi-awam` yang hanya terbuka selepas log masuk admin). Panel awam TIDAK boleh ada manifest atau butang pasang.
`app/sw.js` tanpa cache supaya aplikasi sentiasa versi terkini.

## Temu Havenly Home: hosting (Firebase)

- Hosting: projek Firebase **`temuhavenlyhome`** (site `temuhavenlyhome`, domain temuhomestay.com). Sejak 24 Nov 2026, bukan lagi Interactive Link.
- Database: projek **`temu-havenly-home-4443a`** (RTDB). JANGAN deploy `database`/rules; deploy `hosting` SAHAJA.
- Selepas ubah `panel-awam.html`/`portal-admin.html`: `python3 sites/temu-havenly-home/hosting/build.py`, kemudian
  deploy hosting (firebase_deploy only=hosting, project dir `sites/temu-havenly-home/hosting`, project `temuhavenlyhome`).
  **Ustaz beri izin tetap (24 Nov 2026): setiap kali siap update, TERUS deploy hosting tanpa tanya.** Tetap hosting SAHAJA, jangan sentuh database/rules.
- Laluan: `/` panel awam, `/AdminTEMU` admin (noindex), `/home` -> `/` (301).
