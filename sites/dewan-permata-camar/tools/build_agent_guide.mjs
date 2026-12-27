// Jana panduan API Agent (mod Firebase percuma) ke public/api/agent.json.
// Skema medan diambil dari functions/src/schema.js supaya sama dengan apa yang laman awam baca.
// Panduan ini AWAM (fail statik): jangan letak kata laluan, key, e-mel agent, rules atau semakan rules di sini.
// Guna: node tools/build_agent_guide.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const require = createRequire(path.join(here, '../functions/'));
const S = require('./src/schema.js');

const DB = 'https://dewan-camar-default-rtdb.asia-southeast1.firebasedatabase.app';
const WEB_KEY = 'AIzaSyAFLnoZCJ1VbjuPRLy0c4TvUMQHr4JsNaQ'; // kunci web awam Firebase (sudah ada dalam kod laman)

const IMG = max => `gambar: (a) pautan https://... (disimpan sebagai pautan), atau (b) data URL "data:image/jpeg;base64,..." yang SUDAH dimampat oleh agent: maks ${max}px sisi terpanjang, JPEG kualiti ~0.82, saiz di bawah 900 KB (sama seperti Panel Admin). "" = tiada gambar / kembali lalai.`;
function desc(spec) {
  if (!spec) return null;
  if (spec.kind === 'image') return IMG(spec.max || 1200);
  if (spec.kind === 'list') return { type: 'array', maxItems: spec.max, items: desc(spec.of) };
  if (spec.kind === 'object') return { type: 'object', fields: Object.fromEntries(Object.entries(spec.fields).map(([k, v]) => [k, desc(v)])), ...(spec.required ? { required: spec.required } : {}) };
  if (spec.kind === 'map') return S.describe(spec);
  return S.describe(spec);
}

const content = {};
for (const [k, c] of Object.entries(S.CONTENT)) {
  const p = `settings/${k}`;
  const e = { label: c.label, path: p, type: c.type, isNew: !!c.isNew, schema: desc(c.spec) };
  if (c.type === 'object') e.howTo = { read: `GET ${DB}/${p}.json`, update: `PATCH ${DB}/${p}.json?auth=ID_TOKEN  body: { medan yang diubah }`, resetToDefault: `DELETE ${DB}/${p}.json?auth=ID_TOKEN` };
  if (c.type === 'value') e.howTo = { read: `GET ${DB}/${p}.json`, set: `PUT ${DB}/${p}.json?auth=ID_TOKEN  body: "nilai"`, resetToDefault: `DELETE ${DB}/${p}.json?auth=ID_TOKEN` };
  if (c.type === 'map') e.howTo = { read: `GET ${DB}/${p}.json`, update: `PATCH ${DB}/${p}.json?auth=ID_TOKEN  body: { "kunci": nilai }`, resetOne: `DELETE ${DB}/${p}/<kunci>.json?auth=ID_TOKEN`, resetAll: `DELETE ${DB}/${p}.json?auth=ID_TOKEN` };
  if (c.type === 'list') e.howTo = {
    read: `GET ${DB}/${p}.json`,
    addAtEnd: `PUT ${DB}/${p}/<N>.json?auth=ID_TOKEN  body: {item}   (N = bilangan item sedia ada)`,
    updateOne: `PATCH ${DB}/${p}/<index>.json?auth=ID_TOKEN  body: { medan yang diubah }`,
    deleteOrReorder: `PUT ${DB}/${p}.json?auth=ID_TOKEN  body: [senarai penuh baharu]  (jangan DELETE satu indeks di tengah: senarai jadi berlubang)`,
    resetToDefault: `DELETE ${DB}/${p}.json?auth=ID_TOKEN`
  };
  if (c.idPrefix) e.itemId = `Item baharu wajib ada "id": "${c.idPrefix}" + Date.now(), cth "${c.idPrefix}1798000000000".`;
  if (k === 'packages') e.itemId = 'Item baharu wajib ada "id" nombor unik (nombor terbesar sedia ada + 1).';
  if (c.type !== 'value' && c.def !== undefined && !(Array.isArray(c.def) && !c.def.length)) e.defaultWhenEmpty = c.def;
  if (k === 'texts') e.catalog = S.D.texts.map(t => ({ key: t.key, group: t.group, label: t.label, default: t.default }));
  if (k === 'features') e.icons = S.D.icons;
  if (k === 'theme') e.rule = 'Kontras teks wajib >= 4.5:1 (text/textSecondary/textMuted atas background, warna butang atas teks putih). Jangan simpan warna yang gagal kecuali pemilik minta.';
  content[k] = e;
}

const guide = {
  name: 'API Agent: Dewan Permata Camar (mod Firebase percuma)',
  version: '2026-12-27c',
  website: { public: 'https://dewancamar.com/', admin: 'https://dewancamar.com/admin.html' },
  overview: 'Agent mengawal laman awam & Panel Admin terus melalui REST API Firebase Realtime Database. Setiap tulisan ke settings/* muncul serta-merta di laman awam dan Panel Admin tanpa deploy.',
  credentials: {
    given: 'Pemilik memberi agent: URL API (fail ini) dan API_KEY (dari Panel Admin > API Agent). Jangan simpan key dalam kod, repo atau frontend. Jika key ditolak (INVALID_LOGIN_CREDENTIALS), minta key baharu daripada pemilik.',
    agentEmail: 'agent-ai@dewancamar.com',
    step1_login: {
      request: `POST https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${WEB_KEY}`,
      headers: { 'Content-Type': 'application/json' },
      body: { email: 'agent-ai@dewancamar.com', password: 'API_KEY', returnSecureToken: true },
      response: '{ "idToken": "...", "refreshToken": "...", "expiresIn": "3600" }'
    },
    step2_refresh: {
      when: 'idToken tamat selepas 1 jam',
      request: `POST https://securetoken.googleapis.com/v1/token?key=${WEB_KEY}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=refresh_token&refresh_token=REFRESH_TOKEN',
      response: '{ "id_token": "...", "refresh_token": "...", "expires_in": "3600" }'
    },
    step3_call: `Tambah ?auth=ID_TOKEN pada setiap URL database. Base URL: ${DB}`
  },
  baseUrl: DB,
  client: {
    recommended: 'Guna klien rasmi supaya versi & log direkod automatik untuk setiap perubahan, senarai lalai tidak hilang, dan tarikh kalendar ditukar dengan betul.',
    download: 'https://dewancamar.com/api/agent-client.mjs',
    needs: 'Node 18+ (tiada pakej tambahan). Env: DPC_AGENT_KEY sahaja.',
    commands: {
      read: 'node agent-client.mjs get settings/hero',
      readShallow: 'node agent-client.mjs get settings --shallow',
      update: `node agent-client.mjs patch settings/hero '{"title":"Tajuk baharu"}' "arahan pemilik"`,
      text: `node agent-client.mjs patch settings/texts '{"nav_book_full":"Tempah Sekarang"}' "arahan pemilik"`,
      addItem: `node agent-client.mjs list-add faq '{"q":"Soalan?","a":"Jawapan."}' "arahan pemilik" [kedudukan]`,
      updateItem: `node agent-client.mjs list-update gallery 3 '{"title":"Tajuk foto"}' "arahan pemilik"`,
      removeItem: 'node agent-client.mjs list-remove gallery 3 "arahan pemilik"',
      moveItem: 'node agent-client.mjs list-move faq 4 0 "arahan pemilik"',
      lockDay: 'node agent-client.mjs lock perkahwinan 2027-01-15 full "arahan pemilik"',
      lockSlots: `node agent-client.mjs lock badminton 2027-01-15 '["8:00 pagi - 10:00 pagi"]' "arahan pemilik"`,
      unlock: 'node agent-client.mjs unlock perkahwinan 2027-01-15 "arahan pemilik"',
      listLocks: 'node agent-client.mjs locks',
      holiday: `node agent-client.mjs list-add holidays '{"date":"2027-02-17","name":"Cuti ujian","type":"p"}' "arahan pemilik"`,
      bookingStatus: 'node agent-client.mjs booking-status <id> "Disahkan" "arahan pemilik"',
      deleteBooking: 'node agent-client.mjs delete bookings/<id> "arahan pemilik"',
      review: `node agent-client.mjs put reviews/<idBaru> '{"name":"Nama","text":"Ulasan","stars":5,"time":"Baru sahaja","createdAt":1798000000000}' "arahan pemilik"`,
      proposeRules: `node agent-client.mjs propose-rules '{"target":"realtimeDatabase","title":"...","reason":"...","change":"...","proposedRules":"..."}' "arahan pemilik"`,
      rules: 'node agent-client.mjs rules',
      log: 'node agent-client.mjs log 30',
      versions: 'node agent-client.mjs versions 30',
      restore: 'node agent-client.mjs restore <versionId> "arahan pemilik"'
    },
    output: 'Semua arahan mencetak JSON: { "ok": true, ... } atau { "ok": false, "error": { "code", "message" } }.'
  },
  rules: [
    'Agent HANYA membuat perubahan yang diarahkan pemilik. Jangan ubah, tambah atau padam apa-apa atas kehendak sendiri.',
    'Sebelum setiap perubahan: baca nilai semasa (GET), simpan versi lama di _agentApi/versions, kemudian tulis, kemudian rekod di _agentApi/log dengan arahan pemilik.',
    'Rules database & Firestore TIDAK boleh diubah oleh agent (Firebase menolak dengan 401 Permission denied). Jangan cuba.',
    'Cadangan perubahan rules dihantar ke _agentApi/proposals dengan status "pending". Hanya pemilik boleh meluluskan di Panel Admin > API Agent.',
    'Jangan sekali-kali dedahkan API_KEY, idToken, refreshToken atau data pelanggan (tempahan) kepada pihak lain.',
    'Tempahan (bookings) mengandungi data peribadi pelanggan: baca hanya bila perlu untuk arahan pemilik.'
  ],
  quotaAndSize: {
    plan: 'Firebase Spark (percuma): 1 GB simpanan, 10 GB muat turun sebulan, 100 sambungan serentak.',
    important: 'settings/gallery & settings/banners mengandungi gambar besar (beberapa MB). Jangan GET settings.json atau gallery berulang kali. Guna ?shallow=true untuk lihat kunci sahaja, dan GET item tertentu: settings/gallery/3/title.json.',
    shallowExample: `GET ${DB}/settings.json?shallow=true&auth=ID_TOKEN`
  },
  history: {
    note: 'Simpan sejarah supaya setiap perubahan boleh dipulihkan. Nod _agentApi (log, versions, proposals) hanya boleh ditambah, tidak boleh diubah atau dipadam oleh agent.',
    version: {
      request: `POST ${DB}/_agentApi/versions.json?auth=ID_TOKEN`,
      body: { ts: { '.sv': 'timestamp' }, path: 'settings/faq/2 (laluan paling kecil yang berubah, bukan seluruh senarai)', before: 'JSON.stringify(nilai lama) atau null', after: 'JSON.stringify(nilai baharu) atau null', instruction: 'arahan pemilik', by: 'agent' },
      note: 'Untuk gambar besar dalam before, simpan item itu sahaja. Rekod sejarah tidak boleh diubah atau dipadam selepas ditulis.'
    },
    log: {
      request: `POST ${DB}/_agentApi/log.json?auth=ID_TOKEN`,
      body: { ts: { '.sv': 'timestamp' }, by: 'agent', action: 'update|add-item|delete-item|reorder|reset|lock|unlock|update-booking|...', path: 'settings/hero', instruction: 'arahan pemilik', versionId: 'kunci versi dari langkah versi' }
    },
    restore: 'Untuk pulihkan: GET _agentApi/versions/<id>.json, kemudian PUT nilai "before" (JSON.parse) ke "path" yang sama, dan log tindakan "restore".'
  },
  ruleProposals: {
    request: `POST ${DB}/_agentApi/proposals.json?auth=ID_TOKEN`,
    body: { target: 'realtimeDatabase | firestore | storage', title: '5-120 aksara', reason: 'kenapa perlu', change: 'apa yang ditambah/diubah, bahasa mudah', proposedRules: 'rules penuh yang dicadangkan', status: 'pending', createdAt: { '.sv': 'timestamp' }, by: 'agent' },
    note: 'status mesti "pending". Agent tidak boleh meluluskan, menolak atau mengubah cadangan selepas dihantar. Pemilik yang Publish rules di Firebase Console selepas meluluskan.',
    currentRules: `Salinan rules semasa & semakan okey/tidak okey: GET ${DB}/_agentApi/rules.json?auth=ID_TOKEN`
  },
  content,
  otherData: {
    calendarLocks: {
      path: 'lockedSlots/<kategori>/<dateKey>',
      dateKey: 'YYYY-M-D dengan bulan BERMULA 0 (Januari=0, Disember=11), tanpa sifar di depan. Cth 15 Jan 2027 = "2027-0-15".',
      categories: Object.fromEntries(Object.entries(S.D.CATS).map(([k, c]) => [k, { label: c.label, slots: c.slots }])),
      lockFullDay: `PUT ${DB}/lockedSlots/perkahwinan/2027-0-15.json?auth=ID_TOKEN  body: {"fullDay": true}`,
      lockSlots: `PUT ${DB}/lockedSlots/badminton/2027-0-15.json?auth=ID_TOKEN  body: ["label slot tepat", ...]`,
      unlock: `DELETE ${DB}/lockedSlots/<kategori>/<dateKey>.json?auth=ID_TOKEN`
    },
    bookings: {
      path: 'bookings/<id>',
      list: `GET ${DB}/bookings.json?auth=ID_TOKEN`,
      updateStatus: `PATCH ${DB}/bookings/<id>.json?auth=ID_TOKEN  body: {"status": "Disahkan"}`,
      statuses: ['Permohonan baharu - menunggu pengesahan admin', 'Disahkan', 'Selesai', 'Dibatalkan'],
      delete: `DELETE ${DB}/bookings/<id>.json?auth=ID_TOKEN (simpan versi dahulu)`
    },
    reviews: {
      path: 'reviews/<id>',
      fields: { name: '1-60 aksara', text: '1-600 aksara', stars: 'nombor bulat 1-5', img: 'data URL dimampat (maks 480000 aksara) atau ""', time: 'teks masa, cth "Baru sahaja"' },
      add: `POST ${DB}/reviews.json?auth=ID_TOKEN  body: {name, text, stars, time}`,
      edit: `PATCH ${DB}/reviews/<id>.json?auth=ID_TOKEN`,
      delete: `DELETE ${DB}/reviews/<id>.json?auth=ID_TOKEN`
    },
    visitorStats: { path: 'stats/visitors', access: 'baca sahaja: GET ' + DB + '/stats/visitors.json' }
  },
  errors: {
    '401 {"error":"Permission denied"}': 'Tiada token, token tamat/salah, atau laluan tidak dibenarkan (termasuk semua cubaan ubah rules). Log masuk semula (step1/step2).',
    '400 {"error":"..."}': 'Data tidak lulus syarat rules (cth tempahan/ulasan) atau JSON tidak sah.',
    '413 / 400 payload': 'Data terlalu besar: mampatkan gambar.',
    '423 / 429 / 503': 'Kuota percuma atau beban: tunggu dan cuba semula.'
  },
  examples: [
    { title: 'Tukar tajuk utama', request: `PATCH ${DB}/settings/hero.json?auth=ID_TOKEN`, body: { title: 'Dewan Permata Camar' } },
    { title: 'Tukar label butang header', request: `PATCH ${DB}/settings/texts.json?auth=ID_TOKEN`, body: { nav_book_full: 'Tempah Sekarang' } },
    { title: 'Sembunyikan seksyen komen', request: `PATCH ${DB}/settings/sections.json?auth=ID_TOKEN`, body: { 'komen-pelanggan': false } },
    { title: 'Tukar warna utama', request: `PATCH ${DB}/settings/theme/colors.json?auth=ID_TOKEN`, body: { primary: '#2d1a6b' } },
    { title: 'Tambah foto galeri melalui pautan', request: `PUT ${DB}/settings/gallery/<N>.json?auth=ID_TOKEN`, body: { id: 'gal-1798000000000', title: 'Majlis', category: 'Event Besar', url: 'https://contoh.com/foto.jpg' } },
    { title: 'Kunci tarikh perkahwinan 15 Jan 2027', request: `PUT ${DB}/lockedSlots/perkahwinan/2027-0-15.json?auth=ID_TOKEN`, body: { fullDay: true } }
  ],
  notControllable: [
    'Rules database & Firestore (sengaja disekat).',
    'Menambah halaman atau item menu baharu, atau menukar sasaran pautan menu: struktur dalam kod. Label menu boleh diubah melalui settings/texts.',
    'Tag kongsi WhatsApp/Facebook (og:image dalam HTML statik). settings/seo hanya mengubah tajuk & penerangan yang dilihat pelayar dan Google.',
    'Muat naik fail video/dokumen: tiada storan fail pada pelan percuma. Guna pautan (YouTube, Google Drive, https).',
    'Akaun admin, kata laluan dan API key: Firebase Console sahaja.',
    'Statistik pelawat: baca sahaja.'
  ]
};

const out = path.join(here, '../public/api/agent.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
const txt = JSON.stringify(guide, null, 1);
if (/dpc_live_[A-Za-z0-9_-]{20,}|mediapc2026/.test(txt)) throw new Error('Panduan mengandungi maklumat sulit');
fs.writeFileSync(out, txt + '\n');
console.log('ok', out, txt.length, 'bait,', Object.keys(content).length, 'kandungan');
