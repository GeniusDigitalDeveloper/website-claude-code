# PERMATA CAMAR: Sistem Pemarkahan Murid

Sistem pemarkahan untuk **Sekolah Rendah** (Tahun 1–6) dan **Sekolah Menengah** (Tingkatan 1–5).
Gred dan Tahap Penguasaan (TP) dikira automatik ikut jadual sekolah. Markah boleh diisi terus dalam
sistem atau melalui Excel. Output tersedia dalam PDF dan Excel.

Stack: Next.js (static export) + Tailwind + Firebase (Auth, Firestore, Hosting).

## Peraturan kiraan (daripada PDF sekolah)

Peratus = (Markah diperoleh ÷ Markah penuh) × 100. Peratus ini **dibundarkan ke nombor bulat (0.5 ke atas naik)**
sebelum gred/TP ditentukan. Bagi subjek yang ada beberapa kertas: jumlah semua kertas ÷ jumlah markah penuh.

| Peringkat | Gred | TP |
|---|---|---|
| Tahun 1–3 | Tiada | Auto: 0–19 TP1 · 20–39 TP2 · 40–59 TP3 · 60–74 TP4 · 75–89 TP5 · 90–100 TP6 |
| Tahun 4–6 | UASA: 82–100 A · 66–81 B · 50–65 C · 35–49 D · 20–34 E · 0–19 F | Auto (jadual sama seperti di atas) |
| Tingkatan 1–3 | UASA: 82–100 A · 66–81 B · 50–65 C · 35–49 D · 20–34 E · 0–19 F | Diisi guru (TP1–TP6) |
| Tingkatan 4–5 | 90 A+ · 80 A · 70 A- · 65 B+ · 60 B · 55 C+ · 50 C · 45 D · 40 E · 0–39 G | Diisi guru (TP1–TP6) |

- **TH** = tidak hadir. Jika semua kertas TH, subjek itu tidak dikira dan tidak masuk purata. Jika hanya sebahagian kertas TH, kertas itu dikira 0 dan sistem memberi amaran.
- Admin boleh ubah julat skala di **Tetapan → Skala** (contohnya bila KPM tukar julat bagi sesi baharu).

Kod: `src/lib/grading/` (enjin kiraan dan skala). Ujian: `src/lib/grading/kira.test.ts` menyemak setiap peratus 0–100 bagi setiap skala.

## Pasang Firebase (sekali sahaja)

1. Firebase Console → projek **PERMATA CAMAR**:
   - **Authentication** → Sign-in method → aktifkan **Email/Password**.
   - **Firestore Database** → Create database (mod production, region `asia-southeast1`).
   - **Project settings → Your apps → Web app** → salin objek `firebaseConfig`.
2. Tampal config tersebut dalam [`src/firebase-config.ts`](src/firebase-config.ts) (ganti `null`).
3. Tukar `permata-camar` dalam [`.firebaserc`](.firebaserc) kepada **Project ID** sebenar.
4. Deploy:
   ```bash
   npm install
   npx firebase login
   npm run build
   npx firebase deploy --only hosting,firestore:rules
   ```
5. Buka laman web, kemudian **daftar akaun pertama**. Akaun pertama yang didaftarkan akan **menjadi admin secara automatik**.
   Guru/warden lain mendaftar sendiri, kemudian admin luluskan mereka di **Pengguna** dan tandakan kelas mereka.

Selagi config belum ditampal, sistem berjalan dalam **Mod Demo** (data disimpan dalam browser sahaja).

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
