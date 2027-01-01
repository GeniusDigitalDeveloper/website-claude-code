# Permata Camar: arahan tetap ustaz

## WAJIB: hantar buku preview selepas SETIAP kemas kini
Selepas setiap perubahan, besar atau kecil, terbitkan semula buku preview dan beri link kepada ustaz. Jangan tunggu ustaz minta.
**SETIAP balasan kepada ustaz mesti ada link buku preview**, tidak kira soalan apa (termasuk copywriting, soalan biasa, tiada perubahan kod). Terbitkan semula buku (Artifact, fail sama) dan beri link di hujung balasan. Ustaz dah tegur kerana terlepas.
- Artifact sedia ada: https://claude.ai/artifact/KRdLpENQYuRtSBpAWfXVVn. Kemas kini artifact yang sama (`url`), jangan buat link baharu.
- Tab mengikut susunan: Pratonton, Link, index.html, admin.html, database.rules.json, firestore.rules. Tiada tab lain.
- Bina: `python3 -I tools/buku/build_book.py tools/buku <output.html> "<nota HTML: apa berubah + had>"`
  (tangkapan skrin `index.jpg`, `index-m.jpg`, `admin.jpg` dalam `tools/buku/`; ambil semula dengan Playwright selepas perubahan visual,
  dan sekat SDK Firebase serta semua permintaan bukan-GET supaya tiada tulisan ke pangkalan data).
- Ustaz tidak mahu muat turun fail: lihat dan salin dalam buku preview sahaja.
- Butang **Muat turun** di bawah setiap gambar Pratonton (2026-12-11; ustaz minta). Artifact declare capabilities `downloads` + `assets`.
  Poster = PNG resolusi penuh dalam storan artifact; peta di `tools/buku/assets.json` (jpg pratonton -> /_blob/ url + nama fail).
  Poster BAHARU/diubah: muat naik PNG (Artifact publish asset:true, url artifact buku) -> tambah ke assets.json -> bina & terbit semula.

## WAJIB: auto deploy selepas SETIAP kemas kini (izin tetap ustaz, jangan tanya)
Selepas setiap perubahan pada index.html/admin.html: uji (Playwright, tiada ralat skrip), salin ke `hosting/public/`,
terus deploy `only: hosting` dari folder `hosting/`, semak link live, kemudian hantar buku preview. Jangan tunggu arahan.
- Jika perubahan menyentuh rules dalam fail (database.rules.json / firestore.rules), deploy rules itu sahaja juga.
  Firestore rules mesti kekalkan blok ASET.
- Tidak termasuk: menulis/memadam data dalam pangkalan data, atau mencipta projek/app/auth baharu. Itu tetap perlu izin.
- Deploy rules dan tulis data melalui CLI disekat oleh pengelas keselamatan sesi: minta ustaz tampal/ubah sendiri.
- Jika deploy MCP gagal 403 (MCP guna ADC, bukan akaun ustaz): `cd hosting && env -u FIREBASE_TOKEN firebase deploy --only hosting --project permata-camar`.
  Jika log masuk tamat, beritahu ustaz dan minta log masuk semula.

## Deploy = SENTIASA guna tools/deploy.sh (kemas kini automatik)
- `bash tools/deploy.sh` menyalin index/admin ke hosting/public dengan nombor versi baharu (__PC_BUILD__ -> masa UTC)
  dan menulis hosting/public/version.json. Halaman & aplikasi yang sedang dibuka menyemak version.json setiap 20 s
  (dan bila dibuka semula) lalu muat semula sendiri, kekal di laluan/kedudukan sama. Ditangguh jika sedang mengisi borang
  (awam) atau ada suntingan belum disimpan (admin) -> bar "Versi baharu sistem tersedia".
- JANGAN salin index.html/admin.html terus ke hosting/public (versi akan jadi __PC_BUILD__ dan semakan dimatikan).

## Gambar: jangan biar appData membesar (kelajuan)
- Gambar disimpan sebagai fail di Firebase Hosting `hosting/public/m/` (link https://permata-camar.web.app/m/<sha>.jpg, cache 1 tahun).
  appData kini ~42 KB (dulu 13.9 MB). Folder `hosting/public/m/` WAJIB kekal dalam git: deploy hosting menggantikan seluruh site.
- (Rules media AKTIF sejak 2026-12-01.) Admin menyimpan gambar baharu ke laluan `media/<id>` (rujukan `pcm:<id>` dalam appData); laman awam/admin menyelesaikannya sendiri.
  Jika rules `media` belum aktif, admin automatik simpan gambar base64 dalam appData (cara lama) supaya tidak gagal.
- Setiap kemas kini: jalankan `python3 -I tools/migrate-media.py <patch.json>`; jika ada medan, deploy hosting DAHULU,
  kemudian `firebase database:update /appData <patch.json> --instance permata-camar-default-rtdb` (unset FIREBASE_TOKEN).
- Sandaran appData sebelum pemindahan: `backup/`.

## Aplikasi (PWA): DUA aplikasi berasingan, pemasangan HANYA dari admin (arahan ustaz)
- Laman awam: TIADA butang pasang dan tiada manifest untuk pelawat biasa. Manifest awam disuntik hanya bila `?pasang=1`
  (dibuka dari butang admin "Pasang Aplikasi Awam") atau mod aplikasi (`?app=awam` / standalone).
- Admin: butang "Pasang Aplikasi Admin" (log masuk + header) dan "Pasang Aplikasi Awam" (header, pautan /?pasang=1).
- Awam: /app/awam.webmanifest (id /?app=awam, skop /), SW /sw-awam.js. Admin: /app/admin.webmanifest (id /admin?app=admin, skop /admin), SW /sw-admin.js.
- Ikon: hosting/public/app/. SW TIADA cache. Pautan "Laman Awam" admin: jika tetapan masih interactivelink, guna domain semasa.

## Dibuang atas permintaan ustaz (jangan tambah semula kecuali diminta)
- Pembantu sembang / chatbot robot Camar di laman awam (dibuang 2026-12-01).
- Butang pasang aplikasi di laman awam (pemasangan hanya melalui admin).

## Laluan bersih (tanpa #) - arahan ustaz
- /utama, /mengenai-kami (+ /sejarah-penubuhan, /ahli-jawatankuasa, /carta-organisasi, /keterangan-logo), /bidang-teras (+ /t1../t6),
  /alumni, /berita (+ /berita/<id>), /galeri, /sumbangan (+ /kewangan, /peralatan-makanan), /hubungi, /borang (-> admissionUrl).
- firebase.json: rewrite ** -> /index.html (fail statik & /admin didahulukan). Penghala: skrip "Laluan bersih" di hujung index.html.
- Pautan lama #seksyen / #berita-ID ditukar automatik. Kongsi berita (awam & admin) = https://permatacamar.org/berita/<id>.
- Pemasang: tools/apply_routes.py (sudah dijalankan; rujukan sahaja).

## Khidmat Pelanggan & Sumbangan (2026-12-02)
- Menu "Khidmat Pelanggan": /khidmat-pelanggan/borang-lawatan, /borang-pertanyaan (popup), /hubungi (seksyen; /hubungi = alias).
- Popup Sumbangan Makanan / Peralatan: /sumbangan/peralatan-makanan (FPX, QR & bank, borang barangan berbilang pilihan).
- Borang -> WhatsApp admin (contactWhatsapp) + rekod `inquiries` (type: lawatan|pertanyaan|barangan). Seksyen Hubungi: talian + peta sahaja.
- FPX: appData.fpxUrl (admin > Akaun Bank & QR > Pembayaran FPX). Kosong = butang disembunyikan.
- Tarikh Cadangan: kalendar Melayu sendiri, waktu Asia/Kuala_Lumpur (Pahang), Isnin dahulu, tarikh lepas dikunci. Cuti umum TIDAK ditanda.
- Alamat (header/Hubungi/footer) -> https://maps.app.goo.gl/4KKB2YzNM3j1bEJg8 (window.pcMapsUrl). Kaligrafi: hosting/public/kaligrafi-camar.png (#800000).
- Galeri lalai T1; "Semua" di hujung. Skrip: tools/apply_khidmat.py, tools/apply_kalendar.py (sudah dijalankan).

## Laman Terima Kasih (tersembunyi) - 2026-12-02
- https://permatacamar.org/terima-kasih = fail sendiri terima-kasih.html (BUKAN dalam index.html). Untuk "redirect URL" payment gateway FPX.
- Tiada pautan dari laman, tiada dalam sitemap, meta noindex + header X-Robots-Tag. JANGAN papar no. rujukan gateway (arahan ustaz).
  Papar No. Pendaftaran ROS tetap: PPM-015-06-27102014 (dibetulkan 2026-12-04; dulu tersalah '271020I4'). status_id=3/failed -> "Belum Berjaya"; 2/pending -> "Dalam Proses".
- Buku preview: link ini PALING ATAS dalam tab Link (arahan ustaz).
- Reka letak: logo PNG berstrok putih (/logo-camar-strok.png) kiri + Jawi kanan; desktop/laptop/TV muat 1 skrin TANPA skrol
  (telefon boleh skrol); latar bunga-bunga mekar/terapung/pudar. Gelaran: "Tuan/Puan/Dato'/Datin".

## Logo header & FPX (2026-12-02)
- Header laman: /logo-camar-strok.png (strok putih, TIADA bingkai bulat, drop-shadow hitam lembut). Tidak lagi ikut appData.logoImage.
- Seksyen Kewangan: baris "Bayar melalui FPX" di ATAS akaun bank (saiz sama) -> popup /sumbangan/fpx (tajuk Sumbangan Kewangan).
  Lencana "FPX" teks sementara: ganti dengan logo FPX rasmi bila ustaz beri fail.
- Pautan FPX (CHIP): https://pay.chip-in.asia/OM2dMuQArFfQd0ShWr = lalai (window.pcFpxUrl; admin fpxUrl menggantikan jika diisi).
  (1) Kewangan: baris "Bayar melalui FPX" = TERUS ke link (tab baharu). (2) Popup Peralatan/Makanan > Maklumat FPX > butang "Sumbangan FPX" HIJAU (#16a34a, tab baharu). rel="noopener noreferrer".
  Butang "Derma Sekarang" lama tidak dibuat; TETAPI ustaz minta (2026-12-17) butang header "Sumbang Sekarang" (lihat bawah). Tiada API key/secret dalam kod.

## Sumbangan = POPUP SAHAJA (2026-12-02)
- Seksyen #kos-operasi DIBUANG dari laman. /sumbangan & /sumbangan/kewangan -> popup kewanganModal (kiri: Kos Operasi jubin
  berikon + hadis; kanan: Saluran Sumbangan Rasmi = QR besar tanpa kapsyen + FPX (terus ke CHIP) + akaun bank).
- /sumbangan/peralatan-makanan -> sumbanganModal memanjang: kiri 'Saluran Sumbangan Rasmi' = 3 kotak (FPX + butang hijau, CIMB, Maybank), TIADA QR; kanan borang barangan 2 lajur.
- Desktop/laptop (>=1024px) TANPA skrol (diuji 1280x720..1920x1080); telefon/iPad boleh skrol.
- Logo bank: kotak .pc-banklogo berstrok putih (FPX = logo penuh ustaz, tiada jalur kuning; CIMB tanpa 'MALAYSIA', di tengah); fail /bank/fpx.png (jalur kuning bawah), /bank/cimb.png, /bank/maybank.png
  SUDAH ADA (192px, segi empat penuh, sama saiz) daripada fail ustaz. Bank baharu: tambah /bank/<nama>.png (pcBankLogo).
- Hero: padding atas dikurangkan (#utama > .wrap).

- Nombor akaun bank: Poppins SemiBold (600). Butang 'Sumbangan FPX' hijau berkelip (fpxGlow + fpxRing, 1.8s).

## Poster & ikon aplikasi awam (2026-12-02)
- poster/Poster-FPX-PermataCamar-1x1.png (2160x2160) dari poster/poster-fpx-1x1.html; banner 1920x1080 (render 3840x2160) dari poster/poster-fpx-1920x1080.html. QR (qr-fpx.png) = https://pay.chip-in.asia/OM2dMuQArFfQd0ShWr (disahkan jsQR).
- Ikon aplikasi AWAM: /app/awam-logo-192.png & 512 (logo PNG berstrok putih, LUTSINAR, tiada kotak putih). Admin tidak diubah.

## Salinan untuk subdomain interactivelink (2026-12-03)
- index-interactivelink.html = DIJANA daripada index.html oleh tools/build_interactivelink.py (deploy.sh menjalankannya).
  JANGAN sunting tangan. index.html kekal untuk permatacamar.org (ustaz: jangan ubah kod terkini dalam buku preview).
- Beza: window.PC_EMBED=true (penghala tidak ubah URL), gambar/fail -> https://permatacamar.org/..., Borang & kongsi berita -> permatacamar.org.
- Tab buku preview: index-interactivelink.html (selepas index.html).

## No. Pendaftaran ROS: PPM-015-06-27102014
- Laman utama: lencana di hero (bawah moto) + footer + JSON-LD NGO.identifier. Juga di /terima-kasih. (Untuk pendaftaran payment gateway.)

## SEO / Google
- index.html: canonical https://permatacamar.org/, JSON-LD (WebSite "Permata Camar" + NGO), og:url. admin.html: noindex.
- hosting/public: robots.txt (Disallow /admin), sitemap.xml, logo-camar.png, favicon.ico + favicon-48/96/144/192.png (ikon Google: fail sebenar, gandaan 48px; JANGAN guna data URL). Search Console: harta Domain permatacamar.org (TXT di Namecheap).

## Hosting dan link
- Firebase Hosting, site `permata-camar`. Folder deploy: `hosting/` (firebase.json di situ HANYA ada hosting).
  HTML dihantar dengan `Cache-Control: no-cache`, jadi kemas kini terus kelihatan.
- Link: https://permatacamar.org, https://permatacamar.org/admin, https://www.permatacamar.org, https://www.permatacamar.org/admin
  (sementara: https://permata-camar.web.app, /admin). DNS di Namecheap.
- Site hosting lain: permata-camar-9c426 milik app lain: jangan sentuh. aset-permata-camar dan aset-permata-camar-admin
  kini hanya mengalihkan ke https://permatacamar.org/aset (Daftar Aset QR, 2026-12-11).

## Firebase
- Guna projek `permata-camar` sedia ada. Jangan cipta projek/app/pangkalan data/authentication baharu. Jangan tukar firebaseConfig.
- Laman awam tanpa log masuk. Hanya admin guna Firebase Auth sedia ada (e-mel/kata laluan).
- Jangan deploy rules atau tulis data tanpa izin khusus ustaz. Firestore rules ada blok ASET (Daftar Aset QR) dan AKADEMIK: jangan buang.

Butiran penuh: `PROMPT-PEMINDAHAN.txt`.

## Halaman berita untuk Google & thumbnail kongsi (2026-12-07)
- deploy.sh menjalankan tools/build_seo.py: halaman statik /berita/<id> (og:image = gambar HEADER berita), /berita, /galeri, sitemap, seo-sig.txt.
  Gambar pcm: (dalam pangkalan data) ditukar jadi fail /m/<sha>.jpg semasa deploy (baca sahaja).
- Berita yang belum dijana -> /berita-baru.html (tiada og:image, tiada ikon).
- AUTOMASI AKTIF (2026-12-07): .github/workflows/permata-camar-berita.yml di branch lalai (PR #3, #4). Setiap 5 min semak seo-sig;
  PEMANTAU BERTERUSAN (PR #5): job semak setiap 20 s; berubah -> git reset ke branch kerja + tools/deploy.sh (diuji: 22 s).
  Job ~5j40m kemudian mula semula sendiri (workflow_dispatch); jadual 5 min = sandaran.
  Log masuk Google: Workload Identity (pool `github`, provider `website-claude-code`, syarat repo + ref branch lalai) ->
  akaun `github-deploy@permata-camar.iam.gserviceaccount.com` (role Firebase Hosting Admin SAHAJA). Tiada kunci rahsia.
  PENTING: CI deploy kod dari branch kerja, jadi SENTIASA push selepas setiap perubahan (jika tidak, CI boleh deploy kod lama).
- Admin: saiz tajuk berita (A↑/A↓/pilih saiz bila tajuk dipilih) = newsCards.titleSize (pt); toolbar tidak lagi skrol ke teks berita.
- Nota resit FPX (2026-12-11): kotak merah berkelip `.pc-fpx-resit` "Resit dihantar ke e-mel yang anda isi di FPX."
  di bawah baris FPX popup Kewangan (renderBankAccounts) DAN bawah butang "Sumbangan FPX" popup Peralatan/Makanan (#kpFpxResit). Hanya bila FPX ON.

## Daftar Aset QR di /aset (2026-12-11, arahan ustaz)
- https://permatacamar.org/aset = sistem Daftar Aset QR (menggantikan sistem aset lama). TIADA butang/menu ke /aset dalam laman awam
  atau admin: ustaz mahu pautan sahaja. Jangan tambah.
- Folder `hosting/public/aset/` = hasil binaan (Vite) dari branch `claude/jolly-lamport-ia4w9c` folder `sites/daftar-aset`.
  JANGAN sunting atau padam dengan tangan. Ia dikemas kini oleh workflow `daftar-aset-deploy` (branch lalai) yang commit ke branch ini
  dan deploy guna tools/deploy.sh. Sebelum deploy dari sesi lain: `git pull` dahulu supaya /aset ikut serta (deploy menggantikan seluruh site).
- firebase.json: rewrite `/aset{,/**}` -> /aset/index.html (sebelum `**`), pengepala no-cache/immutable/noindex untuk /aset.
- Firestore: blok ASET dalam rules = koleksi `aset_senarai` + `aset_tetapan` (admin sahaja, isAdmin()). Sumber rules:
  branch `claude/jolly-lamport-ia4w9c`, `sites/daftar-aset/firebase-rules/`.
- Gambar admin: SEMUA format diterima (2026-12-14). pcDecodeImage dalam admin.html: pelayar dahulu, kemudian HEIC/HEIF (/lib/heic-to.js, sandaran /lib/heic2any.min.js),
  TIFF (/lib/UTIF.js + /lib/pako_inflate.min.js), RAW kamera (pratonton JPEG terbenam). Semua ditukar jadi JPG. Lib dimuat hanya bila perlu (self-host hosting/public/lib/).
  Gagal 1 fail tidak hentikan yang lain; mesej "Gambar X tidak dapat dibaca".
- Pautan dalam berita (2026-12-14): laman awam (openNews) menjadikan URL/www/domain/e-mel dalam teks berita boleh diklik (linkify, tab baharu)
  dan memaparkan perkataan berpautan dari admin (<a> dalam bodyRich, href disaring safeHref: http(s)/mailto/tel sahaja).
  Admin: butang Pautan (ikon rantai) dalam reben / Ctrl+K -> #linkPop (Letak / Buang pautan). readRich/runsToHtml simpan run.h.
- Gambar pcm: lewat tiba (2026-12-14, dibetulkan): pemegang tempat kini BERTANDA `PH#pcm=<id>`. Laman awam: pcHealDom() kemas kini <img> yang
  sudah dipaparkan (cth. berita dibuka terus /berita/<id>) + pcFixUrl untuk lightbox. Admin: pcHealMedia() (DOM + newsDraft.photos) dan
  pcExtractMedia tukar pemegang bertanda kembali ke 'pcm:<id>' semasa simpan, jadi gambar TIDAK hilang walau editor dibuka sebelum gambar sampai.
- Butang header "Sumbang Sekarang" (2026-12-17, arahan ustaz): hijau #15803d, tulisan putih berkelip (.pc-sumbang/.pc-blink + fpxGlow/fpxRing),
  kelipan LEMBUT (pcSumbangGlow + pcBlink 2.6s ease-in-out, tiada cincin; 2026-12-17 ustaz minta), butang header 36px tinggi, 11.5px.
  di KIRI "Borang Kemasukan" (#ctaSumbangDesktop, >=640px) + dalam menu telefon (#ctaSumbangMobile). Pautan = pcFpxUrl() (tab baharu);
  disembunyikan bila FPX OFF (pcSyncSumbang dalam renderAllComponents). Header dipadatkan 640-1599px supaya tiada skrol mendatar;
  nama "KOMPLEKS ANAK YATIM / PERMATA CAMAR" SENTIASA dipapar (2026-12-17 ustaz tegur tiada di tablet): pada 640-767px & 1280-1439px
  logo 48px + nama 16px/8.5px dipadatkan. Diuji 375..1920px. JANGAN sembunyikan nama lagi.

## Kelajuan iPad/telefon (2026-12-17, ustaz: iPad "loading")
- build_seo.py (deploy.sh & CI) menjana /media-map.json (no-cache, CORS *): pcm:<id> -> /m/<sha>.jpg, dan gambar LUAR yang besar
  -> salinan kecil /m/x-<sha(url)>.png|jpg (maks 1600px; perlu Pillow; tanpa Pillow guna fail sedia ada dalam git).
  Cth. QR DuitNow arleta.site/.../qr.png 6250x6250 / 9.7 MB -> 1600px / 665 KB (disahkan jsQR). URL QR baharu = salinan baharu automatik.
- index.html: resolver baca peta dahulu (tunggu maks 4 s) sebelum paparan pertama; tiada lagi data URL 5.8 MB / QR 10 MB.
- YouTube "klik untuk main" (window.pcYtFacade): gambar kecil i.ytimg.com + butang main; iframe dimuat bila diklik (Alumni + Album Video).
- Animasi cahaya (Sumbang header, WhatsApp, pusat 6T) = pseudo-elemen opacity/transform sahaja (bukan box-shadow beranimasi).
- Ujian iPad (emulasi, CPU x4): muat turun ~24 MB -> ~6 MB, HTML 1.35 MB -> 0.31 MB.

## Komen Pelanggan (2026-12-18, arahan ustaz)
- Laman awam: seksyen #komen (sebelum Hubungi) = /khidmat-pelanggan/komen; sub-menu "Komen Pelanggan" bawah Khidmat Pelanggan (desktop + telefon).
  Butang "Tulis Komen" -> popup komenModal (/khidmat-pelanggan/tulis-komen): Nama, Komen (maks 600), tanda setuju dipaparkan.
- Hantar = rekod `inquiries` jenis 'komen' (rules sedia ada; TIADA terus ke laman). Laman awam papar HANYA userComments dengan show === true
  (renderKomen; 6 dahulu + "Lihat semua"). Tiada komen dipapar -> mesej kosong + butang Tulis Komen.
- Admin > Komen Awam: kotak kuning "Komen baharu menunggu semakan" (+ lencana nav #komenBadge): Papar di Laman / Simpan, Jangan Papar / Padam.
  Diterima -> userComments {id,name,comment,date,show,fromInq}. Suis hijau Dipaparkan/Disembunyikan setiap komen (fastSaveKey userComments, terus).
- 2 komen lama ("Hj. Ahmad Razali", "Siti Aminah", Ogos 2026) = CONTOH TEMPLAT dalam kod admin, bukan pelanggan sebenar. Tiada medan show
  -> DIPADAM 2026-12-24 atas arahan ustaz (kod lalai admin = [], appData/userComments dibuang; sandaran backup/userComments-20261224.json).

## Thumbnail Google & banner laman (2026-12-24, arahan ustaz)
- Gambar dron kompleks (Drive ustaz, 8000x4500, EXIF/GPS DIBUANG) dicerahkan + nada emas, logo strok putih, khat Jawi PUTIH, nama Lora emas.
  Sumber reka letak: poster/banner-laman/banner.html (latar bg.jpg tidak disimpan dalam git; render semula dari gambar asal jika perlu).
- hosting/public/og/permata-camar-16x9.jpg (1200x675) = og:image, twitter:image, image_src laman utama.
  JSON-LD laman utama: NGO.image = 16x9/4x3/1x1 + nod WebPage (#webpage) primaryImageOfPage. build_seo.py buang nod WebPage
  dari halaman berita/galeri/spa supaya halaman itu guna gambar sendiri.
- Banner 1920x1080: poster/banner-laman/Banner-PermataCamar-1920x1080.png (buku preview: Muat turun).
- Google kemas kini thumbnail ikut jadual sendiri; boleh minta cepat melalui Search Console > Pemeriksaan URL > Minta Pengindeksan.

## Admin > Banner Autoslide: susun dengan klik (2026-12-26, arahan ustaz)
- TIADA anak panah kiri/kanan (ustaz: susah). Klik gambar (atau butang "Alih") = pilih; klik gambar/tempat lain = banner masuk ke nombor itu,
  yang lain beranjak. Batal: klik gambar sama, butang Batal, bar bawah (#bnBar), Esc, atau tukar tab.
- Kod: bannerTap / bannerCancel / bannerPicking (admin.html). Simpan guna fastSaveKey('heroSlides'). pcBusy menahan muat semula semasa memilih.
- Album Video sama (2026-12-26): butang "Alih" = pilih (klik video kekal untuk main), klik kad lain = letak. Kod vaTap / vaCancel / vaPicking / vaMark;
  semasa memilih hanya kelas CSS ditukar (.va-ov) supaya iframe video tidak dimuat semula. vaMove dibuang.

## Galeri: 3 tab (2026-12-26, arahan ustaz)
- Susunan tab: Galeri Camar (LALAI) -> Video Camar (dulu "Album Video", appData.videoAlbum) -> Gambar 6T (dulu "Album Gambar 6T").
  index.html: window.galleryFilter = 'camar' | 'video' | '1'..'6' | 'all'. Kosong -> kotak mesej + butang ke dua tab lain.
- Data baharu: appData.galeriCamar = [{id,url,caption}] (dalam LIST_KEYS awam & admin). 12 gambar dahulu, butang "Lihat semua gambar (n)".
- Paparan gambar penuh (lightbox): leret kiri/kanan pada telefon/tablet.
- Admin > Galeri Camar (#panel-galericamar): muat naik banyak gambar dari peranti (semua format, 1600px), pautan (Google Drive ditukar ke lh3),
  keterangan pilihan, Ganti, Padam. Susun: SERET (tetikus; telefon tekan lama 0.28 s) atau klik -> klik. Terus simpan (fastSaveKey galeriCamar).
- fastSaveKey: simpanan lama yang lambat tidak lagi menimpa simpanan lebih baharu bagi kunci sama (saveSeq).
- build_seo.py: seo-sig, /galeri dan peta gambar merangkumi galeriCamar (CI deploy sendiri bila galeri berubah).
- Bila SIG build_seo.py berubah: PUSH kod dahulu, baru deploy (elak CI deploy kod lama).

## Galeri gambar: 3 baris + skrol (2026-12-31, arahan ustaz)
- #sequentialGalleryFeed (Galeri Camar & Gambar 6T): 3 baris sahaja kelihatan, selebihnya SKROL dalam kotak (.pc-gscroll, pcGalFit()).
  JANGAN letak butang "Lihat semua" atau bilangan gambar. Bilangan gambar tiada had. Video tidak dihadkan.

## Sistem Borang (2026-12-31, daripada PDF ustaz "Pindah Sistem Borang Permata Camar")
- 4 halaman: /borang (awam, Pengambilan Baharu SAHAJA) · /panel-pentadbir · /dashboard-penghuni · /dashboard-penghuni/borang-penghuni-lama
  (dibuka melalui butang dalam dashboard selepas log masuk). TIADA menu/butang ke panel & dashboard dalam laman awam (arahan ustaz). noindex.
- Fail ASAL: sistem-borang/asal/ (SHA-256 sama dengan PDF; JANGAN sunting). tools/build_borang.py menjana ke hosting/public (dipanggil deploy.sh).
  Reka bentuk, medan dan nama data TIDAK boleh diubah. Ejaan pautan lain (/panelpentadbir, /dashboard penghuni...) -> redirects firebase.json.
- Data: Realtime Database, folder permata_camar/ (senarai_pendaftaran, tetapan_sistem) dalam projek permata-camar. Data sedia ada tidak disentuh.
  Firestore tidak digunakan oleh sistem borang (tiada rules Firestore baharu diperlukan).
- Rules: GABUNG blok permata_camar ke dalam rules sedia ada (jangan ganti). Ustaz yang Publish di Console.
  Pendaftaran akaun awam nampaknya TERBUKA (signUp balas WEAK_PASSWORD), jadi blok guna senarai emel pentadbir, bukan auth != null (arahan PDF).
- Selagi rules belum hidup (bacaan 401), /borang membawa pemohon ke borang lama (appData/admissionUrl). Bertukar sendiri sebaik rules di-Publish.
- Projek lama borang-camar: baca sahaja, jangan ubah/padam. Alat Pindah Data (fail 5) dihantar terus kepada ustaz; JANGAN commit (repo ini AWAM).
- JANGAN letak data pelajar dalam repo, chat atau artifact.
- CLI Firebase dalam bekas baharu tidak log masuk: deploy hosting melalui workflow `daftar-aset-deploy` (workflow_dispatch, mode deploy).
- KEPUTUSAN ustaz (2026-12-31): bacaan panel KEKAL terbuka (tanpa log masuk) macam sistem asal; tulis = 2 emel pentadbir sahaja.
  Emel TIDAK disimpan dalam repo (awam): templat = sistem-borang/rules-permata-camar.templat.txt (EMEL1/EMEL2).
- database.rules.json dalam repo BELUM ada blok permata_camar: JANGAN deploy fail itu (akan membuang blok yang ustaz Publish).
- Nod permata_camar/akses (.read = emel pentadbir) digunakan dashboard untuk menolak akaun lain.
- KEPUTUSAN AKHIR ustaz (2026-12-31): DUA LINK, SATU DATABASE. Borang/panel interactivelink guna database permata-camar yang sama, dan rekod lama (borang-camar) disalin masuk.
  interactivelink/ = 2 halaman untuk ditampal ustaz di sana (DIJANA oleh build_borang.py, JANGAN sunting tangan; tiada pengalih /borang, elak gelung). Tampal HANYA selepas rules di-Publish.
  Selepas ustaz tampal, jalankan salinan data sekali lagi (borang yang sempat masuk database lama).
- STATUS 2026-12-31: rules permata_camar SUDAH di-Publish (digabung dengan rules HIDUP) dan 20 rekod + 2 tetapan lama SUDAH disalin (sama sebiji). Tinggal: ustaz tampal 2 kod di interactivelink, kemudian salin sekali lagi.
- Projek permata-camar & borang-camar berada di bawah akaun Google "mediapc2026" (bukan izzulmedia01). Log masuk: alat firebase_login, ustaz tampal kod.
- Rules hidup juga ada nod akademikCamar yang TIADA dalam database.rules.json repo. Sebelum deploy rules: baca /.settings/rules dahulu, gabung dengan versi HIDUP, JANGAN guna fail repo.
- Dashboard: rekod TANPA jenisPemohon dikira BAHARU (sama seperti panel). Fail asal mengiranya "BELUM", jadi 2 pelajar hilang dari tab Baharu (dibaiki 2027-01-01 dalam build_borang.py).

## Poster & banner Tahun Baru 2027 (2027-01-01, arahan ustaz)
- poster/tahun-baru-2027/: poster 2160x2160 + banner 1920x1080 dari ny.html?k=sq|wd (2x). Gambar utama: pejabat + court futsal (pejabat.jpg); gambar dron 50% opacity (dron-lapis.jpg) atas latar biru cerah di belakang teks (dua-dua TIADA dalam git),
  2027 jingga, jalur biru/hijau/kuning, bunga api gaya foto (zarah canvas, bukan vektor 2D), hero + 2027 tulisan berangkai Galada, teks lain Poppins. Doa: Al-Baqarah 201.
- Ustaz TOLAK versi malam/ungu gelap ("aku xnk design ungu gelap") dan font Unbounded (huruf B nampak cacat), konfeti ("macam hari jadi") dan bunga api 2D ("macam kartun"). Poster: cerah, kemas, tiada teks atas gambar.
- Banner: JANGAN padat. Kiri = logo + hero + 2027 sahaja; doa & harapan dalam jalur putih bawah (ustaz tegur "terlalu padat sebelah kiri").
- JANGAN gaya "Canva" (garis putih tebal keliling huruf, teks letak biasa): hero + 2027 = huruf timbul melengkung (badan biru, muka putih/emas berserong), doa di tengah (Lora italic + garis emas), harapan atas ruang biru.
- Ustaz: setiap poster perayaan guna gaya baharu ikut tema, jangan tiru gaya poster lepas.

## Banner Tahun Baru di laman + poster Sedekah Jumaat (2027-01-01, arahan ustaz)
- Banner laman = gambar yang ustaz hasilkan sendiri (gaya: reben emas berlipat, huruf timbul, corak geometri). Papan tanda pejabat yang AI ubah
  ("Teratak Bonda Maryam") dibetulkan guna foto asal (Nafisah). Fail /m/d4f4350604bb85684216.jpg, tempat PERTAMA dalam appData.heroSlides (14 banner lama kekal).
- SEMAK gambar AI ustaz dari dekat (papan tanda, khat, logo, doa) sebelum pasang.
- poster/infaq-jumaat/: poster 2160x2160 + banner 1920x1080 dari ij.html?k=sq|wd (+ ij2.js). Zamrud + emas, huruf Oleo Script Swash Caps, QR FPX (disahkan jsQR),
  CIMB 8603 2193 87 (sama dengan appData.bankAccounts), logo + khat Jawi, hadis al-Bukhari 5304. Banner DIPASANG di laman (/m/1cfdbbf42cd05fad458e.jpg, tempat pertama) atas arahan ustaz.
- Anak panah banner (.slider-btn): opacity 35% juga (ustaz minta); hover pada butang = 90%.
- Titik penunjuk banner (#sliderIndicators): opacity 35%, TANPA kabur (backdrop-blur), supaya banner tidak terhalang (ustaz minta 30-40%). Hover = 90%.
