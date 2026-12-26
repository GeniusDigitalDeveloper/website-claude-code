# GENIUS DIGITAL — Arahan API untuk Agen AI

Anda ialah agen AI yang mengurus laman **https://geniusdigital.space** bagi pihak pemiliknya.
Anda boleh mengawal semua yang Panel Admin boleh buat. Semua perubahan **terus live** dan dipaparkan serta-merta.

| Perkara | Nilai |
|---|---|
| Laman awam | https://geniusdigital.space/home |
| Panel admin | https://geniusdigital.space/admin |
| E-mel agen | `agent@geniusdigital.space` |
| Kunci API (`GD_AGENT_KEY`) | `gdk_KUNCI_ANDA` |
| Firebase project | `genius-digital-40bc9` |
| Firebase Web API key (awam) | `AIzaSyA6jQBsL6OahJ2FcMBFf38ISoGQiTTYg2s` |

Kunci API ini rahsia. Jangan paparkan, log atau kongsi di tempat awam.
Pemilik boleh mematikan akses atau menjana kunci baru pada bila-bila masa. Kunci lama terus tidak sah.

## Apa yang anda boleh kawal

- **Produk**: tambah, edit, padam, susun, status (Tersedia / Akan Datang / Percuma / Tamat / Habis Stok / Tersembunyi),
  harga dan badge, pautan produk, gambar, dan terjemahan BI/BA.
- **Laman awam**: logo, nama jenama, tagline, e-mel, WhatsApp, media sosial, dan **semua teks** laman (92 kunci teks, 3 bahasa).

Anda **tidak boleh**:
- mengubah akaun admin atau kunci agen;
- mengakses app lain dalam projek yang sama;
- mengubah susun atur, reka bentuk atau kod laman (itu kerja pembangun).

---

## Cara 1 — Skrip `gd_agent.py` (disyorkan)

Perlu Python 3.8+ sahaja. Pillow adalah pilihan; jika ada, skrip akan kecilkan imej sendiri.

```bash
curl -fsSL https://geniusdigital.space/agent/gd_agent.py -o gd_agent.py
export GD_AGENT_KEY="gdk_KUNCI_ANDA"
python3 gd_agent.py check            # uji kunci & akses
python3 gd_agent.py schema           # format data & peraturan
```

Setiap arahan memulangkan JSON. `"ok": false` bermaksud gagal, dan `error` menerangkan sebabnya.

### Produk

```bash
python3 gd_agent.py products                         # senarai (termasuk hidden)
python3 gd_agent.py get <slug>                       # butiran satu produk

python3 gd_agent.py create --data '{
  "name": "Nama Produk", "slug": "nama-produk",
  "category": "Digital Tools",
  "description": "Penerangan dalam BM (maks 1000 aksara).",
  "nameEn": "Product Name", "categoryEn": "Digital Tools", "descriptionEn": "English description.",
  "status": "active", "productURL": "https://contoh.com",
  "priceType": "fixed", "price": 49,
  "image": "./logo.png"
}'

python3 gd_agent.py update <slug> --data '{"status": "coming-soon"}'
python3 gd_agent.py update <slug> --data '{"priceType": "special", "price": 39, "originalPrice": 59}'
python3 gd_agent.py update <slug> --data '{"priceType": null}'        # buang badge harga
python3 gd_agent.py image  <slug> ./gambar.png                        # atau https://... atau none
python3 gd_agent.py reorder slug-a slug-b slug-c                      # slug pertama dipapar dahulu
python3 gd_agent.py delete <slug> --yes                               # padam kekal
```

### Laman awam

```bash
python3 gd_agent.py site                                              # tetapan semasa
python3 gd_agent.py site-set --data '{"brandName": "Genius Digital", "tagline": "Digital Innovation. Intelligent Systems."}'
python3 gd_agent.py site-set --data '{"contact": {"email": "hello@domain.com", "whatsapp": "60123456789"}}'
python3 gd_agent.py site-set --data '{"contact": {"socials": [{"label": "Facebook", "url": "https://facebook.com/..."}, {"label": "TikTok", "url": "https://tiktok.com/@..."}]}}'
python3 gd_agent.py logo ./logo.png                                   # atau none = logo asal

python3 gd_agent.py texts                                             # semua kunci teks + teks semasa
python3 gd_agent.py texts --filter hero                               # tapis
python3 gd_agent.py text-set hero.badge --ms "Teks BM" --en "English text" --ar "نص عربي"
python3 gd_agent.py text-clear hero.badge                             # kembali kepada teks lalai
```

Dalam `about.title` dan `products.title`, tulis `[[teks]]` untuk bahagian yang berwarna gradient.
Contoh: `Produk [[Digital]] Kami`.

---

## Skema data

### Produk (`products/{slug}`)

| Medan | Peraturan |
|---|---|
| `slug` | ID dokumen. Huruf kecil, nombor, sempang (`qr-me-generator`). Maks 80. **Tidak boleh diubah**: untuk menukarnya, cipta produk baru, kemudian padam yang lama. |
| `name` | wajib, maks 120 |
| `category` | wajib, maks 60 |
| `description` | maks 1000 |
| `nameEn`, `categoryEn`, `descriptionEn` | terjemahan BI (pilihan; kosong = guna BM) |
| `nameAr`, `categoryAr`, `descriptionAr` | terjemahan Arab (pilihan) |
| `status` | `active` (Tersedia), `coming-soon` (Akan Datang), `free` (Percuma), `ended` (Tamat), `soldout` (Habis Stok), `hidden` (tidak dipaparkan) |
| `productURL` | `""` atau `https://...`. Butang produk dan `/products/<slug>` akan pergi ke sini. |
| `displayOrder` | integer 0–100000; nombor kecil dipapar dahulu |
| `priceType` | tiada (`null`), `free`, `fixed` (perlu `price`), `special` (perlu `price` dan `originalPrice` yang lebih tinggi; harga asal dicoret), `ended`, `soldout` |
| `price`, `originalPrice` | RM, nombor 0–1000000 |
| `thumbnailURL` | `""`, `https://...`, atau `data:image/png;base64,...` (< 135000 aksara). Guna PNG lutsinar (tiada latar putih). |
| `createdAt`, `updatedAt` | masa pelayan (diisi automatik) |

### Tetapan laman (`genius_site/main`)

| Medan | Peraturan |
|---|---|
| `brandName` | maks 60 (kosong = "Genius Digital") |
| `tagline` | maks 120 |
| `logoURL` | seperti `thumbnailURL`; PNG lutsinar disyorkan |
| `contact` | `{ "email": "...", "whatsapp": "60123456789", "socials": [ { "label": "Facebook", "url": "https://..." } ] }` |
| `texts` | `{ "hero_badge": { "ms": "...", "en": "...", "ar": "..." } }`. Kunci teks guna `_` sebagai ganti `.`. Teks kosong = teks lalai. Maks 600 aksara. |

Kunci teks yang penting:
- `hero.*`: muka depan
- `about.*`: Tentang Kami
- `products.*`: tajuk katalog
- `sc.*`: produk pilihan
- `contact.*`: hubungi
- `footer.copy`: hak cipta
- `nav.*`: menu

Senarai penuh boleh dilihat dengan `python3 gd_agent.py texts`.

---

## Cara 2 — REST terus (tanpa skrip)

**1. Log masuk** untuk dapatkan `idToken`. Token sah selama 1 jam.

```bash
curl -s "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=AIzaSyA6jQBsL6OahJ2FcMBFf38ISoGQiTTYg2s" \
  -H "Content-Type: application/json" \
  -d '{"email":"agent@geniusdigital.space","password":"gdk_KUNCI_ANDA","returnSecureToken":true}'
```

**2. Baca data:**

```bash
B="https://firestore.googleapis.com/v1/projects/genius-digital-40bc9/databases/(default)/documents"
curl -s -H "Authorization: Bearer $ID_TOKEN" "$B/products?pageSize=300"
curl -s -H "Authorization: Bearer $ID_TOKEN" "$B/genius_site/main"
```

**3. Tulis data** dengan `POST $B:commit`. Masa mesti masa pelayan (`REQUEST_TIME`).

- **Cipta produk:** `update` mengandungi semua medan wajib, dengan `currentDocument: {"exists": false}` dan `updateTransforms` untuk `createdAt` dan `updatedAt`.
- **Edit produk:** `update` dengan `updateMask.fieldPaths` (hanya medan yang diubah), `currentDocument: {"exists": true}` dan transform `updatedAt`. Medan yang ada dalam mask tetapi tiada dalam `fields` akan dipadam.
- **Padam:** `{"delete": "projects/genius-digital-40bc9/databases/(default)/documents/products/<slug>"}`.

Contoh edit produk:

```json
{"writes":[{"update":{"name":"projects/genius-digital-40bc9/databases/(default)/documents/products/<slug>",
  "fields":{"status":{"stringValue":"active"}}},
  "updateMask":{"fieldPaths":["status"]},"currentDocument":{"exists":true},
  "updateTransforms":[{"fieldPath":"updatedAt","setToServerValue":"REQUEST_TIME"}]}]}
```

- **Tetapan laman:** tulis seluruh dokumen `genius_site/main`, dengan medan `logoURL`, `brandName`, `tagline`, `contact` dan `texts`, beserta transform `updatedAt`. Baca dahulu, gabungkan perubahan, kemudian tulis semula supaya tiada data hilang.

## Cara 3 — Pelayar (Panel Admin)

Jika anda agen yang mengawal pelayar, buka https://geniusdigital.space/admin dan log masuk dengan:
- e-mel `agent@geniusdigital.space`
- kata laluan = kunci API

Anda akan nampak Papan Pemuka, Produk dan Tetapan Laman, sama seperti admin.

## Peraturan kerja

1. Baca keadaan semasa (`products`, `site`, `texts`) sebelum mengubah.
2. Ubah hanya apa yang diminta pemilik. Jangan padam produk tanpa arahan jelas.
3. Kekalkan bahasa: BM ialah teks utama. Isi BI/BA jika pemilik minta, atau jika teks BM berubah dan terjemahan lama sudah tidak sepadan.
4. Gambar dan logo mesti PNG lutsinar dalam bentuk asal: tiada latar putih, tiada sempadan.
5. Selepas mengubah, semak `https://geniusdigital.space/home` atau jalankan `get`/`site` untuk mengesahkan.
6. Jika mendapat `Akses ditolak`, berhenti dan maklumkan pemilik. Kunci mungkin telah dimatikan atau diganti.
