# Daftar Aset QR

**Alamat rasmi: https://permatacamar.org/aset** (tiada butang menu di laman Permata Camar, pautan sahaja).

Sistem daftar aset Permata Camar dengan kod QR. Gaya kaca hijau-putih, gerakan gaya iOS, sama keluarga dengan Sistem Pemarkahan Akademik V6. Menggantikan sistem aset lama (site `aset-permata-camar` dan `aset-permata-camar-admin`, kini dialihkan ke alamat di atas).

- **Daftar aset**: nama, jenis, jenama, model, no. siri, lokasi, tarikh daftar, dan nama-nama penanggungjawab (peranan + telefon pilihan).
- **QR dijana serta-merta** dengan pratonton tag secara langsung. **Duplikat** aset: ID dan QR baharu, teks lain kekal.
- **Cetak tag** atas A4 (cetak terus atau Simpan PDF siap cetak) dengan garis potong, dua saiz:
  - Tag nama: 86 × 54 mm (8 sehelai, jarak 8 mm untuk gunting)
  - Tag besar: 96 × 68 mm (6 sehelai, jarak 6 mm untuk gunting)
- **Imbas QR** dengan kamera telefon biasa: terus keluar nama aset, ID, tarikh daftar, nama-nama penanggungjawab dan butiran lain. Tiada aplikasi atau log masuk diperlukan.
- **Log masuk admin** dengan akaun E-mel/Kata Laluan Permata Camar sedia ada (Firebase Authentication). Tiada pendaftaran.
- **Masa nyata**: data dalam Firestore, perubahan terus kelihatan di semua peranti admin.
- **Kemas kini automatik**: aplikasi (termasuk yang dipasang di skrin utama) menyemak `version.json` setiap 20 saat dan muat semula sendiri bila versi baharu dideploy. Tiada service worker, jadi tiada versi lama tersangkut.
- Simpan tag/QR PNG, PDF, CSV dan sandaran JSON. Responsif: telefon (iOS/Android), iPad/tablet, laptop/PC dan TV.

## Cara ia berfungsi

- **Imbasan QR tidak membaca pangkalan data.** Maklumat aset dimampatkan terus ke dalam pautan QR (selepas `#`), jadi orang awam tiada akses ke data aset dan QR tetap berfungsi walaupun pangkalan data sibuk.
  Jika maklumat aset berubah, **cetak semula tag** kerana tag lama menyimpan maklumat lama.
- **Pengurusan (admin sahaja)**: Firestore projek `permata-camar`, koleksi `aset_senarai` (satu dokumen setiap aset) dan `aset_tetapan/utama` (nama organisasi, awalan ID, pautan QR).
- **Rules Firestore**: `firebase-rules/blok-firestore-aset.rules` = blok ASET sahaja (ganti blok ASET lama dalam Firebase Console → Firestore → Rules; blok app lain jangan diubah). `firebase-rules/firestore.rules` = contoh fail penuh. Diuji dengan emulator Firestore (17 ujian).

## Deploy (automatik)

Workflow `.github/workflows/daftar-aset-deploy.yml` di branch lalai repo:

1. bina folder ini dari branch `claude/jolly-lamport-ia4w9c` dengan `VITE_BASE=/aset/`,
2. salin `dist/` ke `sites/permata-camar/hosting/public/aset/` dalam branch site utama (`claude/wonderful-wozniak-pexs5a`) dan commit,
3. deploy site utama guna `sites/permata-camar/tools/deploy.sh`,
4. alihkan site aset lama (`lama/firebase.json`) ke https://permatacamar.org/aset.

Berjalan setiap 15 minit (deploy hanya jika kod berubah) atau terus melalui workflow_dispatch. Cukup push ke branch kerja.

## Jalankan sendiri

```bash
cd sites/daftar-aset
npm install
VITE_DEMO=1 npm run dev     # pratonton dengan data contoh, tiada log masuk
npm run dev                 # Firebase sebenar (perlu akaun admin)
```

Pemboleh ubah binaan: `VITE_BASE` (cth. `/aset/`), `VITE_PUBLIC_URL` (pautan QR lalai), `VITE_BUILD` (cap versi untuk kemas kini automatik), `VITE_DEMO=1` (pratonton artifact).

## Struktur

```
src/lib/backend.ts     # Firestore masa nyata (atau pratonton localStorage)
src/lib/store.ts       # keadaan aplikasi, ID aset automatik, duplikat, import/eksport
src/lib/codec.ts       # mampat/nyahmampat data aset ke dalam pautan QR
src/pages/Login.tsx    # log masuk admin (Firebase Authentication)
src/components/AssetTag.tsx  # tag cetak (unit mm)
src/pages/ScanView.tsx # paparan awam bila QR diimbas
src/pages/PrintPage.tsx# susun atur A4 + cetak + PDF
firebase-rules/        # blok rules ASET + fail penuh
lama/                  # pengalihan site aset lama
design-system/daftar-aset-qr/MASTER.md
```
