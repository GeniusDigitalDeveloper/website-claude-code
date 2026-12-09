# Kamus ejaan (semakan teks OCR)

- `id_ID.aff`, `id_ID.dic` — kamus Hunspell Bahasa Indonesia daripada projek LibreOffice dictionaries
  (hunspell-id, SPDX: LGPL-3.0-only). Digunakan tanpa ubah suai sebagai fail data berasingan.
- Kamus Inggeris diambil daripada pakej npm `dictionary-en` (lesen dalam pakej itu).
- Perkataan Bahasa Melayu tambahan (istilah sekolah/PBD) ada dalam `src/lib/ejaan.ts`.

Fail disalin ke `public/vendor/kamus/` oleh `scripts/copy-workers.mjs` semasa build.
