# Dewan Permata Camar: Design System (MASTER)

Hala tuju: **Korporat institusi yang formal**, dengan tema **lilac cerah** yang sedia ada.
Ganti hasil auto `search.py` (gelap/hijau "Vibrant & Block-based") kerana tidak sepadan dengan arahan pengguna.

## Rujukan (gaya & struktur sahaja, tiada salinan jenama)
- Laman institusi Malaysia (contoh zakatpahang.my): bar utiliti atas, nav kemas, slider di bawah header, jubin akses pantas.
- KLCC Convention Centre: halaman ikut jenis acara, maklumat kapasiti/kadar yang jelas.
- Wellcome Conference Centre: susun atur kemas, tidak sesak, untuk penganjur.
- Ford Foundation / Obama Foundation: tipografi serif editorial, kepala seksyen dua lajur.

## Peraturan pengguna (wajib)
- Latar **lilac cerah**, bukan ungu gelap. Footer & band CTA juga cerah.
- Butang gelap = tulisan putih. Butang cerah = tulisan gelap. Bintang rating emas. WhatsApp hijau gelap + putih.
- Logo Nadwah **di sebelah kanan** banner autoslide.
- Bot tanpa AI. Semua details/kandungan kekal.

## Warna (token)
| Token | Nilai | Guna |
|---|---|---|
| `--bg` | `#ffffff` | Latar seksyen utama |
| `--bg-soft` | `#f7f3fd` | Latar lilac cerah (seksyen selang-seli, footer) |
| `--bg-tint` | `#efe7fb` | Panel/jubin, bar utiliti |
| `--line` | `#e2d8f3` | Garis & sempadan |
| `--pri` (`--navy`) | `#3b1f80` | Teks tajuk, butang gelap (teks putih) |
| `--pri-2` (`--gold-dk`) | `#5a32b4` | Hover, label |
| `--acc` (`--gold`) | `#7c4dd6` | Aksen, ikon, garis aktif |
| `--acc-lt` | `#d9c8fb` | Sorotan lembut |
| `--tx` | `#1f1535` | Teks utama (kontras > 15:1 atas putih) |
| `--tx2` | `#43386a` | Teks kedua (> 9:1) |
| `--mut` | `#5f557f` | Teks redup (> 6:1) |

## Tipografi
- Tajuk: **EB Garamond** 500–600 (formal, berwibawa). Tiada huruf besar penuh untuk tajuk besar.
- Badan: **Lato** 400/700, 16px, line-height 1.65.
- Label/eyebrow: Lato 700, 12px, huruf besar, jarak huruf .16em, bar kecil di kiri.

## Bentuk & ruang
- Radius: kad 10px, butang 6px (formal, bukan pil). Avatar/ikon bulat dibenarkan.
- Bayang halus satu lapis; sempadan 1px `--line`.
- Grid 8px; seksyen 88–120px; lebar kandungan 1200px.

## Susun atur halaman
1. Bar utiliti (lokasi, WhatsApp) → header putih melekat (logo + nama + subjudul, nav, CTA).
2. Slider: banner coverflow (kiri) + panel Nadwah (kanan).
3. Jalur pengenalan: tajuk + subtajuk + CTA (kiri), jubin akses pantas 4 perkhidmatan + kalendar (kanan/bawah).
4. Mengenai Kami: kepala dua lajur, petikan formal (bar kiri), grid ciri bersempadan.
5. Perkhidmatan: baris zig-zag (gambar | kandungan).
6. Galeri: grid kemas, 3 baris, skrol.
7. Tempahan: berlangkah (1 jenis → 2 pakej → 3 tarikh → 4 slot → 5 ringkasan).
8. Komen: suapan ulasan (kiri) + borang (kanan).
9. FAQ: dua lajur (pengenalan + CTA | akordion).
10. Band CTA lilac cerah → footer 4 lajur.

## Gerakan
- 3–5 kesan sahaja: reveal masuk (opacity/transform), coverflow banner, hover kad (translateY), garis bawah nav.
- `transform`/`opacity` sahaja. Hormati `prefers-reduced-motion`.

## Semakan sebelum serah
- Kontras ≥ 4.5:1, ikon SVG, `aria-label` pada butang ikon, fokus kelihatan.
- 375 / 768 / 1440px tanpa scroll mendatar. Tiada ralat JS.

## Panel Admin (admin.html)

- Log masuk dua lajur: foto bangunan dewan (lapisan lilac lembut) + logo PCM & teks di kiri; borang di kanan. Telefon: borang sahaja.
- Kerangka: sidebar putih penuh tinggi 272px (logo PCM, navigasi tab dengan penanda kiri navy, e-mel di bawah) + bar atas putih (tajuk tab semasa dalam EB Garamond).
- ≤980px: sidebar jadi bar atas melekit dengan jalur tab mendatar; tab aktif navy + teks putih.
- Token, font dan radius sama dengan laman awam (EB Garamond + Lato, kad 10px, butang 6px, butang utama navy pejal).
