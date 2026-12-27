'use strict';
/* Daftar semua kandungan laman (settings/*) yang boleh dibaca & diubah melalui API Agent.
   Struktur mengikut apa yang index.html & admin.html sedia ada baca/tulis. Kunci bertanda "baharu" ialah
   tetapan tambahan untuk API: jika tiada dalam database, laman kekal rupa asal. */
const D = require('../defaults.json');
const { ApiError, isObj, arr, clone } = require('./util');
const { normalizeImage } = require('./images');

const SVC_KEYS = ['perkahwinan', 'badminton', 'seminar', 'graduasi'];
const TEXT_KEYS = D.texts.map(t => t.key);
const TEXT_DEF = Object.fromEntries(D.texts.map(t => [t.key, t.default]));
const SECTION_IDS = D.sections;

const S = {
  str: (max, extra = {}) => ({ kind: 'string', max, ...extra }),
  text: max => ({ kind: 'string', max, multiline: true }),
  num: (min, max) => ({ kind: 'number', min, max }),
  bool: () => ({ kind: 'boolean' }),
  url: (extra = {}) => ({ kind: 'url', ...extra }),
  date: () => ({ kind: 'date' }),
  color: () => ({ kind: 'color' }),
  font: () => ({ kind: 'font' }),
  image: (max, png = false) => ({ kind: 'image', max, png }),
  oneOf: values => ({ kind: 'enum', values }),
  list: (of, max) => ({ kind: 'list', of, max }),
  obj: (fields, extra = {}) => ({ kind: 'object', fields, ...extra }),
  map: (keys, of) => ({ kind: 'map', keys, of })
};

const THEME_DEFAULT = {
  colors: {
    background: '#ffffff', backgroundSoft: '#f7f3fd', backgroundTint: '#efe7fb', line: '#e2d8f3',
    text: '#1f1535', textSecondary: '#43386a', textMuted: '#5f557f',
    primary: '#3b1f80', secondary: '#6a3fc8', accent: '#7c4dd6', accentDark: '#5a32b4', accentLight: '#d9c8fb'
  },
  fontHeading: 'EB Garamond',
  fontBody: 'Lato'
};

const SEO_DEFAULT = {
  title: 'Dewan Permata Camar | Keanggunan & Kemewahan Majlis Anda',
  description: 'Dewan Permata Camar - Dewan serbaguna berhawa dingin untuk majlis perkahwinan berprestij, sukan badminton, seminar, dan acara graduasi di Kuantan, Pahang.',
  ogTitle: 'Dewan Permata Camar | Keanggunan & Kemewahan Majlis Anda',
  ogDescription: 'Dewan serbaguna serba lengkap di Kuantan, Pahang. Abadikan majlis perkahwinan, acara persidangan, sukan dan keraian anda di sini.',
  ogImage: 'https://dewancamar.com/assets/og-dewancamar.jpg',
  keywords: ''
};

/* type: object (gabung dengan lalai), list (senarai item), value (satu nilai), map (kunci->nilai) */
const CONTENT = {
  hero: { label: 'Bahagian utama (banner)', type: 'object', spec: S.obj({ eyebrow: S.str(120), title: S.str(120), subtitle: S.str(300) }), def: D.DEF.hero },
  aboutUs: { label: 'Mengenai Kami: dua perenggan', type: 'object', spec: S.obj({ p1: S.text(3000), p2: S.text(3000) }), def: D.DEF.aboutUs },
  contact: {
    label: 'Maklumat hubungan, alamat & media sosial', type: 'object', def: D.DEF.contact,
    spec: S.obj({ whatsapp: S.str(20, { pattern: /^[0-9]{8,15}$/, hint: 'nombor sahaja dengan kod negara, cth 60109349015' }), phone: S.str(30), name: S.str(160), address: S.text(400), facebook: S.url({ empty: true }), instagram: S.url({ empty: true }), tiktok: S.url({ empty: true }) })
  },
  rates: { label: 'Kadar tempahan (badminton & diskaun malam perkahwinan)', type: 'object', spec: S.obj({ badmintonDay: S.num(0, 10000), badmintonNight: S.num(0, 10000), nightDiscount: S.num(0, 1000000) }), def: D.DEF.rates },
  services: {
    label: 'Kad perkhidmatan: perkahwinan, badminton, seminar, graduasi (Dewan Utama)', type: 'object', def: D.DEF.services, nested: SVC_KEYS,
    spec: S.obj(Object.fromEntries(SVC_KEYS.map(k => [k, S.obj({ badge: S.str(80), title: S.str(160), desc: S.text(1200), rate: S.str(60), rateNote: S.str(200), list: S.list(S.str(200), 20), img: S.image(1200) }, { partial: true })])), { partial: true })
  },
  features: { label: 'Ciri-ciri dewan (kad ikon di Mengenai Kami)', type: 'list', def: D.DEF.features, spec: S.list(S.obj({ icon: S.oneOf(D.icons), title: S.str(120), desc: S.text(600) }, { required: ['title'] }), 24) },
  packages: {
    label: 'Pakej perkahwinan (harga, kapasiti, butiran)', type: 'list', def: D.DEF.packages,
    spec: S.list(S.obj({ id: S.num(0, 1e9), name: S.str(120), pax: S.num(0, 100000), price: S.num(0, 10000000), badge: S.str(40), features: S.list(S.str(160), 12), pelamin: S.text(1500), tempat: S.text(1500), percuma: S.text(1500), menu: S.text(1500) }, { required: ['name', 'price'] }), 20)
  },
  faq: { label: 'Soalan lazim (FAQ)', type: 'list', def: D.DEF.faq, spec: S.list(S.obj({ q: S.str(300), a: S.text(2000) }, { required: ['q', 'a'] }), 60) },
  banners: { label: 'Banner auto-slide di bahagian utama', type: 'list', def: [], idPrefix: 'ban-', spec: S.list(S.obj({ id: S.str(60), title: S.str(120), url: S.image(1400) }, { required: ['url'] }), 20) },
  gallery: { label: 'Galeri foto', type: 'list', def: [], idPrefix: 'gal-', spec: S.list(S.obj({ id: S.str(60), title: S.str(120), category: S.str(60), url: S.image(1200) }, { required: ['url'] }), 80) },
  holidays: {
    label: 'Cuti tambahan / cuti disembunyikan di kalendar tempahan', type: 'list', def: [],
    spec: S.list(S.obj({ date: S.date(), end: S.date(), name: S.str(120), type: S.oneOf(Object.keys(D.HOL_TYPES)), remove: S.bool() }, { required: ['date'] }), 400)
  },
  texts: { label: 'Teks laman (menu, butang, tajuk seksyen, footer, bot). *kata* = huruf condong; {tahun} = tahun semasa', type: 'map', def: TEXT_DEF, spec: S.map(TEXT_KEYS, S.str(800)) },
  coopName: { label: 'Nama badan kerjasama (kad Nadwah, kanan banner)', type: 'value', def: D.DEF.coopName, spec: S.str(120) },
  coopLink: { label: 'Pautan bila logo kerjasama diklik', type: 'value', def: '', spec: S.url({ empty: true }) },
  coopLogo: { label: 'Logo badan kerjasama (Nadwah)', type: 'value', def: '', spec: S.image(420, true) },
  logo: { label: 'Logo lama (settings/logo). Tidak dipaparkan lagi di header; guna brandLogo', type: 'value', def: '', spec: S.image(420, true) },
  brandLogo: { label: 'BAHARU: logo header & footer. Kosong = logo PCM asal (/assets/logo-pcm-192.png)', type: 'value', def: '', spec: S.image(420, true), isNew: true },
  favicon: { label: 'BAHARU: ikon tab pelayar. Kosong = favicon asal', type: 'value', def: '', spec: S.image(192, true), isNew: true },
  theme: {
    label: 'BAHARU: warna & font laman awam. Kosong = tema lilac asal', type: 'object', isNew: true, def: THEME_DEFAULT,
    spec: S.obj({ colors: S.obj(Object.fromEntries(Object.keys(THEME_DEFAULT.colors).map(k => [k, S.color()])), { partial: true }), fontHeading: S.font(), fontBody: S.font(), allowLowContrast: S.bool() }, { partial: true })
  },
  seo: { label: 'BAHARU: SEO (tajuk tab, penerangan, kata kunci, imej kongsi)', type: 'object', isNew: true, def: SEO_DEFAULT, spec: S.obj({ title: S.str(90), description: S.str(320), keywords: S.str(300), ogTitle: S.str(120), ogDescription: S.str(320), ogImage: S.url({ empty: true }) }, { partial: true }) },
  sections: { label: 'BAHARU: papar (true) / sembunyi (false) bahagian laman', type: 'map', isNew: true, def: Object.fromEntries(SECTION_IDS.map(s => [s, true])), spec: S.map(SECTION_IDS, S.bool()) },
  documents: { label: 'BAHARU: dokumen untuk dimuat turun (dipapar di footer bila ada)', type: 'list', isNew: true, def: [], idPrefix: 'doc-', spec: S.list(S.obj({ id: S.str(60), title: S.str(120), url: S.url() }, { required: ['title', 'url'] }), 30) },
  videos: { label: 'BAHARU: video (dipapar bawah galeri bila ada). MP4 https atau pautan YouTube', type: 'list', isNew: true, def: [], idPrefix: 'vid-', spec: S.list(S.obj({ id: S.str(60), title: S.str(120), url: S.url() }, { required: ['url'] }), 20) }
};

/* Nilai berkesan = apa yang laman awam paparkan (database digabung dengan lalai, ikut logik compute() index.html). */
function effective(key, dbVal) {
  const c = CONTENT[key];
  if (c.type === 'object') {
    if (key === 'services') {
      const out = {};
      SVC_KEYS.forEach(k => {
        const v = isObj(dbVal) && isObj(dbVal[k]) ? dbVal[k] : {};
        const m = Object.assign({}, c.def[k]);
        Object.keys(v).forEach(f => { if (v[f] !== '' && v[f] != null) m[f] = v[f]; });
        const l = arr(v.list).map(String).filter(Boolean);
        m.list = l.length ? l : c.def[k].list;
        if (m.list == null) delete m.list;
        out[k] = m;
      });
      return out;
    }
    if (key === 'theme') {
      const v = isObj(dbVal) ? dbVal : {};
      return { colors: Object.assign({}, c.def.colors, isObj(v.colors) ? v.colors : {}), fontHeading: v.fontHeading || c.def.fontHeading, fontBody: v.fontBody || c.def.fontBody };
    }
    const out = Object.assign({}, c.def);
    if (isObj(dbVal)) Object.keys(dbVal).forEach(f => { if (dbVal[f] !== '' && dbVal[f] != null) out[f] = dbVal[f]; });
    return out;
  }
  if (c.type === 'list') { const l = arr(dbVal); return l.length ? l : clone(c.def); }
  if (c.type === 'map') { return Object.assign({}, c.def, isObj(dbVal) ? Object.fromEntries(Object.entries(dbVal).filter(([, v]) => v !== '' && v != null)) : {}); }
  return dbVal == null || dbVal === '' ? c.def : dbVal;
}

function describe(spec) {
  switch (spec.kind) {
    case 'string': return `string (maks ${spec.max} aksara${spec.multiline ? ', boleh berbilang baris' : ''}${spec.hint ? '; ' + spec.hint : ''})`;
    case 'number': return `number (${spec.min}..${spec.max})`;
    case 'boolean': return 'boolean';
    case 'url': return `string URL https://${spec.empty ? ' (atau "" untuk kosongkan)' : ''}`;
    case 'date': return 'string tarikh YYYY-MM-DD';
    case 'color': return 'string warna hex, cth "#3b1f80"';
    case 'font': return 'string nama Google Font, cth "Playfair Display"';
    case 'image': return `gambar: URL https, data URL, { "fromUrl": "https://..." }, { "base64": "...", "mimeType": "image/jpeg" } atau "blob:<hash>" (kekal gambar sedia ada). Dimampat ke maks ${spec.max}px${spec.png ? ' PNG' : ' JPEG'}`;
    case 'enum': return `salah satu: ${spec.values.join(', ')}`;
    case 'list': return { type: 'array', maxItems: spec.max, items: describe(spec.of) };
    case 'object': return { type: 'object', fields: Object.fromEntries(Object.entries(spec.fields).map(([k, v]) => [k, describe(v)])), ...(spec.required ? { required: spec.required } : {}) };
    case 'map': return { type: 'object', allowedKeys: spec.keys.length > 20 ? `${spec.keys.length} kunci (lihat GET /api/agent/content/${'texts'}?catalog=1)` : spec.keys, values: describe(spec.of) };
    default: return spec.kind;
  }
}

const hexOk = s => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s);

/* Sahkan & bersihkan nilai mengikut spec. Async kerana gambar perlu diproses. */
async function validate(spec, value, field, ctx) {
  const bad = (msg, code = 'INVALID_FIELD') => { throw new ApiError(422, code, `Medan ${field}: ${msg}`, { field, expected: describe(spec) }); };
  switch (spec.kind) {
    case 'string': {
      if (value == null) return '';
      if (typeof value === 'number') value = String(value);
      if (typeof value !== 'string') bad('mesti string.');
      const v = spec.multiline ? value.replace(/\r\n/g, '\n').trim() : value.replace(/\s+/g, ' ').trim();
      if (v.length > spec.max) bad(`terlalu panjang (${v.length}/${spec.max} aksara).`);
      if (spec.pattern && v && !spec.pattern.test(v)) bad(`format tidak sah${spec.hint ? ' (' + spec.hint + ')' : ''}.`);
      return v;
    }
    case 'number': {
      const n = typeof value === 'string' && value.trim() !== '' ? Number(value.replace(/,/g, '')) : value;
      if (typeof n !== 'number' || !Number.isFinite(n)) bad('mesti nombor.');
      if (n < spec.min || n > spec.max) bad(`mesti antara ${spec.min} dan ${spec.max}.`);
      return n;
    }
    case 'boolean': if (typeof value !== 'boolean') bad('mesti true atau false.'); return value;
    case 'url': {
      if ((value == null || value === '') && spec.empty) return '';
      if (typeof value !== 'string' || !/^https:\/\/[^\s"'<>]+$/i.test(value.trim()) || value.length > 2000) bad('mesti URL https:// yang sah.');
      return value.trim();
    }
    case 'date': {
      if (value == null || value === '') return '';
      if (typeof value !== 'string' || !/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) bad('mesti tarikh YYYY-MM-DD.');
      return value;
    }
    case 'color': if (typeof value !== 'string' || !hexOk(value.trim())) bad('mesti warna hex seperti "#3b1f80".'); return value.trim().toLowerCase();
    case 'font': if (typeof value !== 'string' || !/^[A-Za-z0-9 ]{2,40}$/.test(value.trim())) bad('mesti nama Google Font (huruf, nombor, ruang; 2-40 aksara).'); return value.trim();
    case 'enum': if (!spec.values.includes(value)) bad(`mesti salah satu daripada: ${spec.values.join(', ')}.`); return value;
    case 'image': return normalizeImage(value, spec, field, ctx);
    case 'list': {
      if (!Array.isArray(value)) bad('mesti array.');
      if (value.length > spec.max) bad(`maksimum ${spec.max} item.`);
      const out = [];
      for (let i = 0; i < value.length; i++) out.push(await validate(spec.of, value[i], `${field}[${i}]`, ctx));
      return out;
    }
    case 'object': {
      if (!isObj(value)) bad('mesti objek JSON.');
      const unknown = Object.keys(value).filter(k => !(k in spec.fields));
      if (unknown.length) throw new ApiError(422, 'UNKNOWN_FIELD', `Medan ${field}: medan tidak dikenali: ${unknown.join(', ')}.`, { field, allowed: Object.keys(spec.fields) });
      const out = {};
      for (const k of Object.keys(spec.fields)) {
        if (!(k in value) || value[k] === undefined) continue;
        if (value[k] === null) continue;
        out[k] = await validate(spec.fields[k], value[k], `${field}.${k}`, ctx);
        if (out[k] === '' || (Array.isArray(out[k]) && !out[k].length)) delete out[k];
      }
      for (const r of spec.required || []) if (out[r] == null || out[r] === '') throw new ApiError(422, 'MISSING_FIELD', `Medan ${field}.${r} wajib diisi.`, { field: `${field}.${r}` });
      return out;
    }
    case 'map': {
      if (!isObj(value)) bad('mesti objek JSON {kunci: nilai}.');
      const unknown = Object.keys(value).filter(k => !spec.keys.includes(k));
      if (unknown.length) throw new ApiError(422, 'UNKNOWN_FIELD', `Medan ${field}: kunci tidak dikenali: ${unknown.slice(0, 10).join(', ')}.`, { field, allowedKeys: spec.keys });
      const out = {};
      for (const k of Object.keys(value)) { if (value[k] === null) { out[k] = null; continue; } out[k] = await validate(spec.of, value[k], `${field}.${k}`, ctx); }
      return out;
    }
    default: bad('jenis tidak disokong.');
  }
}

/* Semakan kontras teks (peraturan projek: >= 4.5:1). */
function lum(hex) {
  let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function checkThemeContrast(colors) {
  const pairs = [['text', 'background'], ['text', 'backgroundSoft'], ['textSecondary', 'background'], ['textMuted', 'background'], ['primary', 'background'], ['primary', 'backgroundSoft']];
  const fails = [];
  pairs.forEach(([f, b]) => { const r = contrast(colors[f], colors[b]); if (r < 4.5) fails.push(`${f} (${colors[f]}) atas ${b} (${colors[b]}) = ${r.toFixed(2)}:1`); });
  const w = contrast('#ffffff', colors.primary); if (w < 4.5) fails.push(`teks putih atas butang primary (${colors.primary}) = ${w.toFixed(2)}:1`);
  return fails;
}

module.exports = { CONTENT, SVC_KEYS, TEXT_KEYS, TEXT_DEF, SECTION_IDS, D, S, effective, validate, describe, checkThemeContrast, THEME_DEFAULT, SEO_DEFAULT };
