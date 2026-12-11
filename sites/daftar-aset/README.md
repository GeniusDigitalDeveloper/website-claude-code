# Daftar Aset QR

Sistem daftar aset dengan kod QR. Gaya kaca hijau-putih, gerakan gaya iOS, sama keluarga dengan Sistem Pemarkahan Akademik V6.

- **Daftar aset**: nama, jenis, jenama, model, no. siri, lokasi, tarikh daftar, dan nama-nama penanggungjawab (peranan + telefon pilihan).
- **QR dijana serta-merta** dengan pratonton tag secara langsung.
- **Cetak tag** atas A4 (cetak terus atau Simpan PDF siap cetak) dengan garis potong, dua saiz:
  - Tag nama: 86 × 54 mm (8 sehelai, jarak 8 mm untuk gunting)
  - Tag besar: 96 × 68 mm (6 sehelai, jarak 6 mm untuk gunting)
- **Imbas QR** dengan kamera telefon biasa: terus keluar nama aset, ID, tarikh daftar, nama-nama penanggungjawab dan butiran lain. Tiada aplikasi atau log masuk diperlukan.
- Kunci PIN pilihan untuk halaman pengurusan (paparan imbasan sentiasa terbuka).
- Sandaran eksport/import JSON, muat turun QR PNG, boleh dipasang sebagai aplikasi (PWA) dan berfungsi tanpa internet.
- Responsif: telefon (iOS/Android), iPad/tablet, laptop/PC dan TV.

## Cara ia berfungsi (tiada pelayan)

Semua maklumat aset dimampatkan **terus ke dalam pautan QR** (selepas tanda `#`). Jadi:

- Tidak perlu pangkalan data atau admin pelayan. Sesiapa yang imbas terus nampak maklumat.
- Bahagian `#` tidak dihantar ke pelayan, jadi maklumat tidak tersimpan di mana-mana pelayan.
- Senarai aset untuk pengurusan disimpan dalam pelayar peranti yang mendaftar (localStorage). Guna **Tetapan → Eksport** untuk sandaran atau pindah komputer.
- **Jika maklumat aset berubah, cetak semula tag** kerana tag lama masih menyimpan maklumat lama.

## Jalankan

```bash
cd sites/daftar-aset
npm install
npm run dev        # http://localhost:5173
npm run build      # hasil statik dalam dist/
```

## Hoskan (wajib supaya telefon lain boleh imbas)

QR menghala ke alamat laman tempat sistem ini dibuka. Di `localhost`, telefon lain tidak boleh membukanya, jadi hoskan folder `dist/` di mana-mana hos statik (HTTPS):

- **Vercel / Netlify**: import repo, root directory `sites/daftar-aset`, build `npm run build`, output `dist`.
- **GitHub Pages** atau pelayan sekolah: salin isi `dist/` (laluan relatif, boleh dalam subfolder).

Jika sistem dibuka dari alamat lain daripada yang mahu dicetak dalam QR, isi **Tetapan → Pautan imbasan QR**.

## Struktur

```
src/lib/codec.ts       # mampat/nyahmampat data aset ke dalam pautan QR
src/lib/store.ts       # simpanan tempatan, ID aset automatik, sandaran, PIN
src/components/AssetTag.tsx  # tag cetak (unit mm)
src/pages/ScanView.tsx # paparan awam bila QR diimbas
src/pages/PrintPage.tsx# susun atur A4 + cetak
design-system/daftar-aset-qr/MASTER.md
```
