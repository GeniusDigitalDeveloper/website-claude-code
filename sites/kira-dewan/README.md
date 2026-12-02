# Kira Dewan

Sistem kira jualan, kos dan untung tempahan dewan. Ia aplikasi web (PWA) yang boleh dipasang di telefon atau komputer, dan berfungsi tanpa internet.

- **Utama:** untung bersih, jualan, kos, baki belum bayar, carta bulanan, majlis akan datang
- **Tempahan:** tambah/ubah tempahan; harga, add-on, diskaun, kos ikut baris (boleh tambah), bayaran (deposit, bayaran ke-2, penuh)
- **Kos & Produk:** senarai kos boleh ubah (RM/pax, RM/majlis, RM/unit, % harga), produk/pakej, kos tetap
- **Laporan:** untung rugi, ikut produk, ikut bulan, banding tahun; eksport Excel, cetak PDF
- **Data:** import fail Excel tempahan, backup/buka backup (.json)

Data disimpan dalam peranti (localStorage). Tiada data pelanggan dalam repo ini.

Jalankan secara tempatan: `python3 -m http.server` dalam folder ini, buka http://localhost:8000.
