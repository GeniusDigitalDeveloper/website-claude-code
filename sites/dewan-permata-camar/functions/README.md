# API Agent: Dewan Permata Camar

> **Status: TIDAK digunakan.** Pemilik memilih kekal pada pelan Firebase percuma (Spark), dan Cloud Functions perlukan pelan Blaze.
> API yang aktif kini ialah mod Firebase percuma: agent guna REST API Realtime Database dengan akaun agent khas.
> Panduannya di `public/api/agent.json` (dijana oleh `tools/build_agent_guide.mjs`). Kod di bawah disimpan untuk kegunaan jika projek dinaik taraf ke Blaze;
> rewrite `/api/agent` dan blok `functions` perlu ditambah semula dalam `firebase.json` sebelum deploy.

Cloud Function `agentApi` (Node 22, asia-southeast1). Ia dihubungkan ke
`https://dewancamar.com/api/agent` melalui rewrite Firebase Hosting dalam `../firebase.json`.

- Panduan penuh (semua endpoint, medan, contoh, had): `GET https://dewancamar.com/api/agent`
  dengan header `Authorization: Bearer <API_KEY>`.
- Key dijana dan dibatalkan di Panel Admin > API Agent (akaun pemilik sahaja).
  Hanya hash SHA-256 key disimpan, dalam `_agentApi/keys` dan `_agentApi/keyIndex`.
  Key penuh tiada dalam kod, repo atau frontend.
- Data dalaman API berada di nod Realtime Database `_agentApi/*` (log, versi, blob gambar,
  cadangan rules, had kadar). Rules sedia ada menutup akar (`.read/.write: false`) dan tiada
  blok untuk nod ini, jadi hanya pelayan (Admin SDK) boleh membacanya. **Tiada rules diubah.**
- API key tidak boleh mengubah rules. Cadangan rules masuk ke `_agentApi/proposals` dan hanya
  pemilik boleh meluluskannya di Panel Admin. Meluluskan tidak menukar rules secara automatik.

## Syarat deploy

Projek `dewan-camar` perlu pelan **Blaze** (Cloud Functions tidak boleh di-deploy pada Spark).

```bash
cd sites/dewan-permata-camar/functions && npm ci
cd .. && npx firebase-tools deploy --only functions:agent-api,hosting --project dewan-camar
```

Jangan sekali-kali guna `--only database`, `--only firestore` atau deploy tanpa `--only`:
rules sedia ada mesti kekal.

Sebelum function wujud, hosting di-deploy tanpa rewrite `/api/agent` (config sementara
yang hanya mengandungi blok `hosting`, tanpa rewrite function), kerana rewrite ke function
yang belum wujud akan menggagalkan deploy.

## Ujian tempatan

Emulator: auth, database, firestore, storage, functions, hosting (`firebase-tools@14` jika
Java < 25). Ujian penuh (39 semakan): tambah, edit, muat naik gambar, padam, pulih versi,
tolak tanpa key, tolak ubah rules, dan pastikan kandungan kembali sama.

`defaults.json` dijana daripada `public/index.html` dengan `node ../tools/extract_defaults.mjs`.
Jana semula setiap kali teks lalai dalam index.html diubah.
