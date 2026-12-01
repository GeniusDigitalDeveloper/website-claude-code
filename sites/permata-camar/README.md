# PERMATA CAMAR: Sistem Pemarkahan Murid

Sistem pemarkahan untuk **Sekolah Rendah** (Tahun 1–6) dan **Sekolah Menengah** (Tingkatan 1–5).
Gred dan Tahap Penguasaan (TP) dikira automatik ikut jadual sekolah. Markah boleh diisi terus dalam
sistem atau melalui Excel. Output tersedia dalam PDF dan Excel.

Stack: Next.js (static export) + Tailwind + Firebase (Auth, Firestore, Hosting).

## Peraturan kiraan (daripada PDF sekolah)

Sistem mempunyai **dua bahagian yang ASING**, ditentukan oleh *kategori* jenis penilaian:

| | **Peperiksaan → GRED** (UB, PPT, UASA, PAT, Percubaan SPM) | **PBD → TAHAP PENGUASAAN (TP)** (PBD Pertengahan / Akhir Tahun) |
|---|---|---|
| Tahun 1–3 | Markah → % (tiada jadual gred) | Markah → % → TP: 0–19 TP1 · 20–39 TP2 · 40–59 TP3 · 60–74 TP4 · 75–89 TP5 · 90–100 TP6 |
| Tahun 4–6 | Markah → % → UASA: 82–100 A · 66–81 B · 50–65 C · 35–49 D · 20–34 E · 0–19 F | Markah → % → TP (jadual sama) |
| Tingkatan 1–3 | Markah → % → UASA: 82–100 A · 66–81 B · 50–65 C · 35–49 D · 20–34 E · 0–19 F | TP1–TP6 **dipilih guru** (tiada markah) |
| Tingkatan 4–5 | Markah → % → 90 A+ · 80 A · 70 A- · 65 B+ · 60 B · 55 C+ · 50 C · 45 D · 40 E · 0–39 G | TP1–TP6 **dipilih guru** (tiada markah) |

Peratus = (Markah diperoleh ÷ Markah penuh) × 100, **dibundarkan ke nombor bulat (0.5 ke atas naik)** sebelum gred/TP ditentukan.
Bagi subjek yang ada beberapa kertas: jumlah semua kertas ÷ jumlah markah penuh. Gred tidak pernah dipaparkan di bahagian PBD,
dan TP tidak pernah dipaparkan di bahagian Peperiksaan — termasuk borang markah, template Excel, keputusan, slip PDF dan eksport Excel.

- **TH** = tidak hadir. Jika semua kertas TH, subjek itu tidak dikira dan tidak masuk purata. Jika hanya sebahagian kertas TH, kertas itu dikira 0 dan sistem memberi amaran.
- Admin boleh ubah julat skala di **Tetapan → Skala** (contohnya bila KPM tukar julat bagi sesi baharu).

Kod: `src/lib/grading/` (enjin kiraan dan skala). Ujian: `src/lib/grading/kira.test.ts` menyemak setiap peratus 0–100 bagi setiap skala.

## Firebase (projek dikongsi dengan apps lain)

Projek `permata-camar` turut digunakan oleh apps lain, jadi sistem ini dibina supaya **tidak mengusik** apa-apa yang sedia ada:

- **Firestore:** semua koleksi berawalan `akademik_` (`akademik_kelas`, `akademik_markah`, ...).
- **Rules:** fail [`firestore.akademik.rules`](firestore.akademik.rules) hanya untuk ujian. Yang dideploy ialah blok
  `=== AKADEMIK MULA/TAMAT ===` sahaja, yang **disisip ke dalam rules sedia ada** menggunakan
  [`scripts/gabung-rules.mjs`](scripts/gabung-rules.mjs). Rules Realtime Database tidak disentuh.
  **Jangan** tambah `firestore` ke dalam `firebase.json`, kerana `firebase deploy` akan menimpa rules apps lain.
- **Hosting:** site berasingan `akademik-permatacamar` (target `akademik`), disambungkan ke
  **akademik.permatacamar.org**. Laman lain dalam projek tidak terjejas.
- **Auth:** guna akaun Firebase Auth sedia ada (tiada pendaftaran awam di laman ini). **Pemilik asal projek**
  (UID yang sama dalam rules website/aset) ialah admin akademik. Akaun lain mendapat profil "menunggu" bila log masuk
  kali pertama; admin luluskan di halaman **Pengguna**. Akaun guru baharu dicipta di Firebase Console → Authentication → Add user.
- **Domain:** `akademik.permatacamar.org` → rekod DNS **CNAME `akademik` → `akademik-permatacamar.web.app`**
  (DNS domain diurus di Namecheap).

### Kemas kini rules akademik

```bash
npx firebase login
# 1. Ambil rules sedia ada (Firebase Console → Firestore → Rules, salin ke fail), cth. live.rules
node scripts/gabung-rules.mjs live.rules > firestore.gabung.rules   # blok akademik diganti/ditambah
# 2. Semak fail firestore.gabung.rules, kemudian tampal semula ke Console → Publish
```

### Deploy laman

```bash
npm install
npm run deploy      # build + firebase deploy --only hosting:akademik
```

## Peranan

| Peranan | Akses |
|---|---|
| Admin | Semua: tetapan, skala, subjek, kelas, pengguna, markah |
| Guru / Warden | Lihat semua kelas; tambah murid dan isi markah **bagi kelas yang ditugaskan sahaja** |
| Menunggu | Baru daftar; tiada akses sehingga diluluskan admin |

Peraturan ini dikuatkuasakan di server melalui [`firestore.rules`](firestore.rules) dan diuji dengan `npm run test:rules`.

## Excel

- **Template markah** (halaman markah → *Template Excel*): nama murid sudah diisi. Kotak kuning ialah tempat isi markah. Sel markah ada validasi (0 hingga markah penuh, atau TH). Lajur TP ialah dropdown TP1–TP6. Lajur kelabu (jumlah, peratus, gred/TP semakan) dikira automatik oleh Excel.
- **Muat naik**: sistem menerima `.xlsx`, `.xls`, `.csv` dan `.ods`. Murid dipadankan ikut ID sistem, kemudian No. ID/MyKid, kemudian nama. Sebelum disimpan, guru semak dahulu; baris yang tidak sepadan boleh dipadankan secara manual.
- Fail Excel bebas (bukan template) juga diterima, dengan syarat ada lajur bertajuk "Nama" dan lajur markah bertajuk "Kertas"/"Markah".
- **Keselamatan data**: jika markah penuh dalam fail berbeza daripada sistem, dan ada murid lain yang sudah ada markah tetapi tiada dalam fail, import akan disekat.
- **Eksport keputusan**: helaian Keputusan, Analisis dan Skala. Semua nilai statik (tiada formula), jadi tiada risiko error.

## Arahan

```bash
npm run dev          # http://localhost:3000
npm test             # ujian enjin kiraan + Excel
npm run test:rules   # ujian security rules (Firestore emulator, perlukan Java)
npm run build        # hasil di folder out/
```
