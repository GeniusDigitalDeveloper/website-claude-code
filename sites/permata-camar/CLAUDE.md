# Permata Camar: arahan tetap ustaz

## WAJIB: hantar buku preview selepas SETIAP kemas kini
Selepas setiap perubahan, besar atau kecil, terbitkan semula buku preview dan beri link kepada ustaz. Jangan tunggu ustaz minta.
- Artifact sedia ada: https://claude.ai/artifact/KRdLpENQYuRtSBpAWfXVVn. Kemas kini artifact yang sama (`url`), jangan buat link baharu.
- Tab mengikut susunan: Pratonton, Link, index.html, admin.html, database.rules.json, firestore.rules. Tiada tab lain.
- Bina: `python3 -I tools/buku/build_book.py tools/buku <output.html> "<nota HTML: apa berubah + had>"`
  (tangkapan skrin `index.jpg`, `index-m.jpg`, `admin.jpg` dalam `tools/buku/`; ambil semula dengan Playwright selepas perubahan visual,
  dan sekat SDK Firebase serta semua permintaan bukan-GET supaya tiada tulisan ke pangkalan data).
- Ustaz tidak mahu muat turun fail: lihat dan salin dalam buku preview sahaja.

## Hosting dan link
- Firebase Hosting, site `permata-camar`. Folder deploy: `hosting/` (firebase.json di situ HANYA ada hosting).
  Selepas ubah index.html/admin.html: salin ke `hosting/public/`, deploy `only: hosting` (dengan izin ustaz).
- Link: https://permatacamar.org, https://permatacamar.org/admin, https://www.permatacamar.org, https://www.permatacamar.org/admin
  (sementara: https://permata-camar.web.app, /admin). DNS di Namecheap.
- Site hosting lain (aset-permata-camar, aset-permata-camar-admin, permata-camar-9c426) milik app lain: jangan sentuh.

## Firebase
- Guna projek `permata-camar` sedia ada. Jangan cipta projek/app/pangkalan data/authentication baharu. Jangan tukar firebaseConfig.
- Laman awam tanpa log masuk. Hanya admin guna Firebase Auth sedia ada (e-mel/kata laluan).
- Jangan deploy rules atau tulis data tanpa izin khusus ustaz. Firestore rules ada blok ASET (app lain): jangan buang.

Butiran penuh: `PROMPT-PEMINDAHAN.txt`.
