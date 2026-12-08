# Analisis video "Dashboard V63" → Website V6

Sumber: video Google Drive yang ustaz kongsi (rakaman skrin papan pemuka kaca, ~30 s).
Frame rujukan: `rujukan-frame.jpg`.

## 1. Susun atur

- **Latar:** foto bilik/ruang tamu yang sangat kabur, nada hangat (krim, perang, merah jambu pudar).
  Dalam kod diganti dengan gradien radial berlapis + butiran hingar (`.v6-room`) supaya tiada foto berat.
- **Sidebar terapung** (kiri, ~240px): kaca mauve gelap, sudut ~28px, jarak dari tepi.
  Logo + nama + subjudul, kotak carian dengan `⌘K`, kumpulan menu berlabel huruf besar kecil
  (HOME / BUSINESS / TEAM / WORKSPACE). Item aktif = pil putih yang **meluncur** antara item (`layoutId`).
- **Tetingkap utama:** satu panel kaca rose besar, sudut ~32px, tepi atas bercahaya (inset highlight).
- **Kepala halaman:** salam besar ("Good afternoon, …") + subjudul kecil; butang kaca + butang hitam di kanan.
- **Baris 1:** kad hero **merah delima** (gradien 135°, sorotan radial di sudut kanan atas) dengan cip kecil,
  tajuk besar berisi **satu perkataan italic serif**, perenggan, dua butang (putih pejal + garis), dan **cincin progres**
  di kanan. Di sebelahnya kad kaca kalendar (nombor besar "05", hari, jalur tarikh, senarai acara dengan bar warna).
- **Baris 2:** 4 kad statistik (ikon dalam bulatan, nombor besar, label, lencana % hijau/merah, sparkline).
  Satu daripadanya kad merah delima untuk penekanan.
- **Halaman lain (Analytics/Clients):** bar bertindan berbelang (hatched), senarai bar mendatar dengan lencana warna,
  donut, kawalan bersegmen (pil).

## 2. Token

| Token | Nilai |
|---|---|
| Teks utama | `#2a1719` |
| Teks lembut | `#5b4044` |
| Merah delima | `#8e1b3a` → `#a0244a` → `#6d1230` (gradien) |
| Tetingkap | `rgba(238,214,209,.46)` + `blur(34px) saturate(165%)` |
| Kad | `rgba(255,250,249,.5)` |
| Sidebar | `rgba(116,62,66,.5)`, teks `#fff7f7` |
| Tepi kaca | inset `0 1px 0 rgba(255,255,255,.62)` + `0 0 0 1px rgba(255,255,255,.22)` |
| Bayang | `0 24px 60px -28px rgba(48,18,22,.38)` |
| Jejari | tetingkap 2rem, kad 1.4rem, pil 999px |
| Font | Inter Variable (UI) + Instrument Serif italic (perkataan aksen) |

## 3. Gerakan (masa dianggar daripada video)

| Kesan | Butiran |
|---|---|
| Pembuka | Logo di tengah ~1.5 s, kemudian ruang kerja muncul daripada kabur (`blur 14px → 0`, `y 10 → 0`, 0.55 s) |
| Transisi halaman | Keluar: opacity 0 + blur 12px (0.22 s). Masuk: kad berperingkat (stagger 0.06 s), setiap satu `blur 10px → 0`, `y 14 → 0`, `scale .985 → 1`, 0.6 s, ease `[0.22,1,0.36,1]` |
| Nombor scramble | Digit berpusing rawak ~0.9 s sebelum mendarat pada nilai sebenar (nampak jelas pada "$…,000" dan "000.0h") |
| Cincin progres | Lengkok dilukis 0 → nilai (~1.2 s) dengan titik/avatar **mengorbit** perlahan |
| Pil sidebar | Pil putih meluncur ke item baharu (spring stiffness ~420, damping ~34) |
| Hover kad | Naik 4–5px |
| Bar & donut | Tumbuh dari bawah / lengkok dilukis, berperingkat |

## 4. Mudah alih & skrin besar (tambahan, tiada dalam video)

- < 1024px: sidebar jadi bar atas + **tab bawah kaca terapung** + laci menu.
- Modal jadi lembaran bawah (bottom sheet).
- TV: saiz `html` 18/23/30px pada 1920/2560/3400px; fokus jelas untuk alat kawalan jauh.
