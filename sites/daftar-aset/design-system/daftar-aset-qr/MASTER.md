# MASTER — Daftar Aset QR

Design system untuk `sites/daftar-aset`. Asas: carian `ui-ux-pro-max` (gaya **Glassmorphism**, aksen hijau `#059669`),
diselaraskan dengan **Sistem Pemarkahan Akademik V6** (kaca berlapis, sidebar kaca berwarna, butang pil,
Inter + Instrument Serif) dan arahan ustaz: hijau + hijau cerah + putih, versi kaca, gerakan gaya iOS.

> Nota: cadangan automatik pertama (Flat Design + serif akademik) ditolak kerana bercanggah dengan permintaan
> "versi kaca seperti V6". Arahan pengguna mengatasi cadangan enjin.

## Idea
Sebuah **label aset** sebenar: kad kecil dengan QR di kiri dan maklumat di kanan. Seluruh aplikasi bertindak
seperti meja kerja untuk membuat, menyusun dan mencetak label itu. Halaman imbasan pula ialah "kad aset" yang
naik dari bawah seperti helaian iOS.

## Warna (light)
| Token | Nilai | Guna |
|---|---|---|
| `--leaf-900` | `#053b2c` | Teks tajuk atas kaca, sidebar paling gelap |
| `--leaf-700` | `#047857` | Butang utama, ikon aktif |
| `--leaf-600` | `#059669` | Aksen / CTA (dari carian) |
| `--leaf-400` | `#34d399` | Sorotan, cincin fokus |
| `--mint-200` | `#a7f3d0` | Blob latar |
| `--mint-50`  | `#ecfdf5` | Latar paling cerah |
| `--ink`      | `#0b2a20` | Teks badan (kontras 14:1 atas putih) |
| `--muted`    | `#3f5f54` | Teks sekunder (≥ 6:1 atas kaca putih 80%) |
| `--danger`   | `#b42318` | Padam |

Latar: aurora — `#ecfdf5` → `#d1fae5` dengan 3 blob (`#6ee7b7`, `#a7f3d0`, `#bbf7d0`) kabur 80px, bergerak perlahan.
Mod gelap: latar `#03140e`, blob `#065f46`/`#047857`, kaca `rgba(10,40,30,.55)`, teks `#e7fff5`.

## Kaca (ikut V6)
- `.glass-panel` — blur 30px saturate 140%, `linear-gradient(140deg, #ffffff73, #ffffff38)`, border `#ffffff8c`, bayang lembut hijau.
- `.glass-card` — blur 22px, `linear-gradient(150deg, #ffffffc7, #ffffff80)`, border `#ffffffb3`, `inset 0 1px #fff`.
- `.glass-leaf` — kad hijau: `linear-gradient(135deg, #10b981, #047857 45%, #064e3b)` + kilauan radial putih.
- `.glass-sidebar` — `linear-gradient(185deg, #065f46d9, #064e3bf0)`, teks putih.
- Fallback tanpa `backdrop-filter`: latar legap (lihat `@supports not`).

## Tipografi
- Tajuk paparan: **Instrument Serif** (italic untuk satu perkataan sorotan), 32–52px, line-height 1.05.
- UI / badan: **Inter** 400/500/600/700, badan 15–16px, label 13px min.
- Label cetak: Inter sahaja (serif kecil kabur bila dicetak).

## Gerakan (gaya iOS)
- Spring: `stiffness 380, damping 32` untuk tab/helaian; `260/26` untuk kad masuk.
- Masuk kad: `opacity 0→1`, `y 14→0`, `scale .98→1`, stagger 40ms.
- Helaian imbasan: naik dari bawah (`y 40→0`), lencana "Aset berdaftar" dengan tanda semak dilukis (pathLength).
- Tekan butang: `scale .97`.
- Hanya `transform`/`opacity`. `prefers-reduced-motion` → semua animasi dimatikan (MotionConfig `reducedMotion="user"` + CSS).

## Susun atur
- ≥ 1024px: sidebar kaca kiri (240px) + kandungan.
- < 1024px: bar atas + **tab bar bawah** gaya iOS (safe-area aware).
- TV / skrin ≥ 1800px: skala fon `html{font-size:18px}` dan sasaran fokus besar (navigasi dengan anak panah/Tab).
- Sasaran sentuh ≥ 44px, input 16px (elak zoom iOS).

## Label cetak (2 saiz)
| Saiz | Dimensi | Guna |
|---|---|---|
| Tag nama | 86 × 54 mm (saiz kad CR80), 8 sehelai A4, jarak 8 mm | Pemegang tag nama biasa |
| Tag besar | 96 × 68 mm, 6 sehelai A4, jarak 6 mm | Pemegang tag besar / tampal pada peralatan |

Kandungan label: QR (kiri), nama aset, ID, jenis · jenama, tarikh daftar, nama penanggungjawab, nama organisasi.
Cetak atas A4 dengan garis potong; hitam/hijau gelap atas putih sahaja.

## Elak
Emoji sebagai ikon, teks kelabu pucat atas kaca, gradien ungu, animasi `width/height/top/left`.
