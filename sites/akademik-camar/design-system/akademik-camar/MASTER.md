# MASTER — Akademik Camar (Website V6 "Spatial Glass")

Gaya ditetapkan ustaz: tiru video Dashboard V63 → skill `.claude/skills/website-v6`.
(Hasil carian automatik claymorphism/indigo ditolak kerana ustaz mahu gaya video.)

## Token
- Teks `#2a1719`, teks lembut `#5b4044`, aksen merah delima `#8e1b3a` / `#b0304f`, gelap `#1d1214`.
- Status: ok `#15803d`/`#dcfce7`, gagal `#be123c`/`#ffe4e6`, amaran `#b45309`/`#fef3c7`.
- Kaca: tetingkap `rgba(238,214,209,.46)`, kad `rgba(255,250,249,.5)`, sidebar `rgba(116,62,66,.5)`, blur 34px saturate 165%.
- Jejari: tetingkap 2rem, kad 1.4rem. Font: Inter Variable + Instrument Serif italic untuk perkataan aksen.

## Kesan "wow" (5)
1. Splash logo Camar → ruang kerja muncul daripada kabur.
2. Transisi halaman kabur + kad berperingkat.
3. Angka scramble pada statistik.
4. Cincin progres dengan avatar mengorbit (kad hero).
5. Pil sidebar / tab bawah meluncur (`layoutId`).

## Peraturan
- Kontras teks ≥ 4.5:1 (teks gelap atas kaca cerah; teks putih atas merah delima).
- Kelas `.v6-*` dalam `@layer components`. Grid mudah alih `grid-cols-[minmax(0,1fr)]`.
- Responsif 375 / 768 / 1440 / 1920 (TV). Tiada scroll mendatar. Input ≥ 16px (iOS).
- Peperiksaan (Bahagian A) dan TP (Bahagian B) sentiasa dipaparkan berasingan.
