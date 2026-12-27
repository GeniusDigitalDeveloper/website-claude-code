'use strict';
/* API Agent Dewan Permata Camar: https://dewancamar.com/api/agent
   Kunci API: Authorization: Bearer dpc_live_...  (hanya hash SHA-256 disimpan; kunci asal tidak disimpan di mana-mana)
   Panel Admin: Authorization: Bearer <Firebase ID token pemilik> untuk /admin/* sahaja. */
const { ApiError, sha256, randomKey, isObj, arr, clone } = require('./util');
const { CONTENT, SVC_KEYS, D, effective, validate, describe, checkThemeContrast } = require('./schema');
const store = require('./store');
const { db, admin, ROOT } = store;
const { compress, decodeBase64, fetchPublic } = require('./images');
const REVIEW = require('./rulesReview');

const OWNERS = (process.env.AGENT_API_OWNERS || 'mediapc2026@gmail.com').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const BASE = '/api/agent';
const SITE = 'https://dewancamar.com';
const LIMIT_MIN = 60, LIMIT_DAY = 3000;
const BUCKET = process.env.AGENT_API_BUCKET || 'dewan-camar.firebasestorage.app';

/* ---------------- Bantuan HTTP ---------------- */
function send(res, status, body) {
  res.set('Cache-Control', 'no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Type', 'application/json; charset=utf-8');
  res.status(status).send(JSON.stringify(body, null, 1));
}
function fail(res, e) {
  if (!(e instanceof ApiError)) {
    console.error('Ralat dalaman:', e);
    e = new ApiError(500, 'INTERNAL_ERROR', 'Ralat dalaman pelayan. Cuba lagi; jika berulang, laporkan kepada pemilik. Tiada perubahan separuh jalan dibuat jika ralat berlaku sebelum tulisan.');
  }
  send(res, e.status, { ok: false, error: Object.assign({ code: e.code, message: e.message }, e.extra, { docs: `GET ${SITE}${BASE}` }) });
}
const need = (cond, status, code, msg, extra) => { if (!cond) throw new ApiError(status, code, msg, extra); };

function bearer(req) {
  const h = req.get('authorization') || '';
  const m = h.match(/^Bearer\s+(\S+)\s*$/i);
  return m ? m[1] : '';
}
function clientIp(req) {
  return String(req.get('x-forwarded-for') || req.ip || '').split(',')[0].trim() || 'unknown';
}

async function authAgent(req) {
  const tok = bearer(req);
  if (!tok) {
    await store.rateLimit('ip_' + sha256(clientIp(req)).slice(0, 16), 20, 500);
    throw new ApiError(401, 'NO_API_KEY', 'API key diperlukan. Hantar header: Authorization: Bearer <API_KEY>.');
  }
  if (!/^dpc_live_[A-Za-z0-9_-]{43}$/.test(tok)) {
    await store.rateLimit('ip_' + sha256(clientIp(req)).slice(0, 16), 20, 500);
    throw new ApiError(401, 'INVALID_API_KEY', 'API key tidak sah. Format: dpc_live_ diikuti 43 aksara.');
  }
  const key = await store.findKey(tok);
  if (!key) {
    await store.rateLimit('ip_' + sha256(clientIp(req)).slice(0, 16), 20, 500);
    throw new ApiError(401, 'INVALID_API_KEY', 'API key tidak dikenali atau telah dibatalkan. Minta pemilik jana key baharu di Panel Admin > API Agent.');
  }
  if (key.revokedAt) throw new ApiError(401, 'API_KEY_REVOKED', 'API key ini telah dibatalkan oleh pemilik.');
  const rl = await store.rateLimit(key.id, LIMIT_MIN, LIMIT_DAY);
  if (!key.lastUsedAt || Date.now() - key.lastUsedAt > 60000) store.touchKey(key.id);
  return { kind: 'agent', id: key.id, label: key.label, by: 'agent:' + key.id, rl };
}

async function authOwner(req) {
  const tok = bearer(req);
  if (tok.startsWith('dpc_')) throw new ApiError(403, 'OWNER_LOGIN_REQUIRED', 'Laluan /admin hanya untuk pemilik yang log masuk di Panel Admin. API key tidak boleh menjana/membatalkan key atau meluluskan cadangan rules.');
  need(tok, 401, 'OWNER_LOGIN_REQUIRED', 'Log masuk Panel Admin diperlukan.');
  let t;
  try { t = await admin.auth().verifyIdToken(tok, true); } catch (e) { throw new ApiError(401, 'OWNER_LOGIN_REQUIRED', 'Sesi log masuk tidak sah atau tamat. Log masuk semula di Panel Admin.'); }
  need(t.firebase && t.firebase.sign_in_provider === 'password', 403, 'OWNER_ONLY', 'Hanya akaun e-mel/kata laluan admin dibenarkan.');
  need(OWNERS.includes(String(t.email || '').toLowerCase()), 403, 'OWNER_ONLY', 'Hanya akaun pemilik boleh mengurus API key dan meluluskan cadangan rules.');
  await store.rateLimit('owner_' + t.uid, 60, 2000);
  return { kind: 'owner', uid: t.uid, email: t.email, by: 'owner:' + t.email };
}

function instructionOf(req) {
  const b = isObj(req.body) ? req.body : {};
  return String(b.instruction || req.get('x-agent-instruction') || req.query.instruction || '').trim();
}
function needInstruction(req) {
  const s = instructionOf(req);
  need(s.length >= 5, 400, 'MISSING_INSTRUCTION', 'Setiap perubahan wajib ada medan "instruction": arahan pemilik yang sedang dilaksanakan (5-500 aksara). Agent hanya boleh membuat perubahan yang diarahkan pemilik.', { field: 'instruction' });
  need(s.length <= 500, 400, 'INVALID_FIELD', 'Medan instruction maksimum 500 aksara.', { field: 'instruction' });
  return s;
}
const body = req => (isObj(req.body) ? req.body : {});
const isDry = req => body(req).dryRun === true || req.query.dryRun === 'true';
function needConfirm(req) {
  need(body(req).confirm === true || req.query.confirm === 'true', 400, 'CONFIRM_REQUIRED', 'Padam perlu pengesahan: hantar "confirm": true dalam body (atau ?confirm=true).', { field: 'confirm' });
}

/* ---------------- Kandungan (settings/*) ---------------- */
async function readSettings(key) { const s = await db.ref('settings/' + key).get(); return s.exists() ? s.val() : null; }
function needKey(key) {
  need(CONTENT[key], 404, 'UNKNOWN_CONTENT_KEY', `Kandungan "${key}" tidak wujud.`, { allowed: Object.keys(CONTENT) });
  return CONTENT[key];
}
const ctx = { resolveBlob: async (ref, field) => { const b = await store.getBlob(ref); if (!b) throw new ApiError(422, 'BLOB_MISSING', `Medan ${field}: ${ref} tidak dijumpai. Guna nilai "blob:..." tepat seperti dipulangkan GET.`, { field }); return b.data; } };

/* Data yang akan ditulis ke database untuk kunci tertentu (bentuk sama seperti Panel Admin). */
async function prepare(key, value) {
  const c = CONTENT[key];
  let v = await validate(c.spec, value, key, ctx);
  if (c.type === 'list' && c.idPrefix) v = v.map((it, i) => (it.id ? it : Object.assign({ id: c.idPrefix + (Date.now() + i) }, it)));
  if (c.type === 'list' && key === 'packages') {
    const used = new Set();
    let next = Math.max(0, ...v.map(p => (typeof p.id === 'number' ? p.id : 0))) + 1;
    v = v.map(p => { let id = p.id; if (id == null || used.has(id)) id = next++; used.add(id); return Object.assign({}, p, { id }); });
  }
  if (c.type === 'value' && v === '') v = null;
  if (key === 'theme') {
    const eff = effective('theme', v);
    if (!v.allowLowContrast) {
      const fails = checkThemeContrast(eff.colors);
      if (fails.length) throw new ApiError(422, 'LOW_CONTRAST', 'Warna ditolak kerana kontras teks di bawah 4.5:1 (peraturan laman): ' + fails.join('; ') + '. Pilih warna lain, atau hantar "allowLowContrast": true jika pemilik memang mahu.', { field: 'theme.colors' });
    }
    delete v.allowLowContrast;
  }
  if (c.type === 'map') Object.keys(v).forEach(k => { if (v[k] === null) delete v[k]; });
  return v;
}

async function contentView(key, { full = false } = {}) {
  const c = CONTENT[key];
  const dbVal = await readSettings(key);
  const eff = effective(key, dbVal);
  const out = {
    key, label: c.label, type: c.type, isNew: !!c.isNew,
    source: dbVal == null || (Array.isArray(dbVal) && !dbVal.length) ? 'default' : 'database',
    value: await store.dehydrate(eff)
  };
  if (full) {
    out.schema = describe(c.spec);
    out.endpoints = endpointsFor(key);
    if (key === 'texts') out.catalog = D.texts.map(t => ({ key: t.key, group: t.group, label: t.label, default: t.default }));
    if (key === 'features') out.icons = D.icons;
  }
  return out;
}
function endpointsFor(key) {
  const c = CONTENT[key], p = `${BASE}/content/${key}`;
  const e = { read: `GET ${p}`, replace: `PUT ${p}  { "value": ..., "instruction": "..." }`, resetToDefault: `DELETE ${p}  { "confirm": true, "instruction": "..." }` };
  if (c.type === 'object' || c.type === 'map') e.update = `PATCH ${p}  { "value": { ...medan yang diubah sahaja }, "instruction": "..." }`;
  if (c.type === 'value') e.update = `PATCH ${p}  { "value": ..., "instruction": "..." }`;
  if (c.type === 'list') Object.assign(e, {
    addItem: `POST ${p}/items  { "item": {...}, "position": <indeks, pilihan>, "instruction": "..." }`,
    updateItem: `PATCH ${p}/items/{index}  { "item": { ...medan yang diubah }, "instruction": "..." }`,
    deleteItem: `DELETE ${p}/items/{index}  { "confirm": true, "instruction": "..." }`,
    reorder: `POST ${p}/reorder  { "order": [2,0,1,...], "instruction": "..." }`
  });
  return e;
}

const canon = v => (Array.isArray(v) ? v.map(canon) : isObj(v) ? Object.keys(v).sort().reduce((o, k) => ((o[k] = canon(v[k])), o), {}) : v);
const sameAs = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
async function writeContent(req, who, key, newVal, action, summary) {
  const instruction = needInstruction(req);
  /* Jika hasil sama dengan kandungan lalai laman, buang salinan dari database supaya laman kembali guna lalai asal. */
  if (newVal != null && CONTENT[key].def !== undefined && sameAs(newVal, CONTENT[key].def)) newVal = null;
  if (isDry(req)) return { ok: true, dryRun: true, action, key, wouldWrite: await store.dehydrate(newVal), note: 'dryRun: tiada perubahan dibuat.' };
  const r = await store.writePath('settings/' + key, newVal, { by: who.by, action, method: req.method, route: req.path, instruction, summary });
  return { ok: true, action, key, versionId: r.versionId, logId: r.logId, live: true, message: `Disimpan. Laman awam (${SITE}) dan Panel Admin dikemas kini serta-merta.`, value: await store.dehydrate(effective(key, newVal)) };
}

/* Indeks item dalam senarai. Terima nombor atau id item (cth "gal-1787876783489"). */
function itemIndex(list, ref) {
  const n = Number(ref);
  if (/^\d+$/.test(String(ref)) && n >= 0 && n < list.length) return n;
  const i = list.findIndex(x => isObj(x) && x.id != null && String(x.id) === String(ref));
  need(i >= 0, 404, 'ITEM_NOT_FOUND', `Item "${ref}" tidak dijumpai. Guna indeks 0..${list.length - 1} atau id item.`, { count: list.length });
  return i;
}

async function handleContent(req, who, parts) {
  const m = req.method;
  if (parts.length === 1) {
    need(m === 'GET', 405, 'METHOD_NOT_ALLOWED', 'Guna GET /content untuk senarai. Tulis melalui /content/{key}.');
    const items = [];
    for (const k of Object.keys(CONTENT)) items.push(await contentView(k));
    return { ok: true, count: items.length, note: 'Gambar dipulangkan sebagai "blob:<hash>". Hantar semula nilai itu untuk mengekalkan gambar; muat turun di GET /api/agent/images/<hash>.', content: items };
  }
  const key = parts[1];
  const c = needKey(key);
  const cur = await readSettings(key);
  const eff = effective(key, cur);

  if (parts.length === 2) {
    if (m === 'GET') return Object.assign({ ok: true }, await contentView(key, { full: true }));
    if (m === 'PUT') {
      need('value' in body(req), 400, 'MISSING_FIELD', 'Body perlu "value".', { field: 'value', expected: describe(c.spec) });
      if (c.type === 'list') {
        const nv = body(req).value;
        need(Array.isArray(nv), 422, 'INVALID_FIELD', `Medan value mesti array untuk ${key}.`, { field: 'value' });
        const removed = arr(eff).length - nv.length;
        need(removed <= 0 || body(req).confirmRemoval === true, 400, 'CONFIRM_REQUIRED', `PUT ini akan membuang ${removed} item daripada ${key}. Jika pemilik memang mengarahkan, hantar "confirmRemoval": true. Untuk satu item, guna DELETE /content/${key}/items/{index}.`);
      }
      const v = await prepare(key, body(req).value);
      return writeContent(req, who, key, c.type === 'map' ? Object.assign({}, v) : v, 'replace', `Ganti ${key}`);
    }
    if (m === 'PATCH') {
      need(c.type !== 'list', 405, 'USE_ITEM_ENDPOINTS', `${key} ialah senarai. Guna POST/PATCH/DELETE /content/${key}/items atau /reorder.`, { endpoints: endpointsFor(key) });
      need('value' in body(req), 400, 'MISSING_FIELD', 'Body perlu "value".', { field: 'value', expected: describe(c.spec) });
      const pv = body(req).value;
      let merged;
      if (c.type === 'value') merged = pv;
      else {
        need(isObj(pv), 422, 'INVALID_FIELD', 'value mesti objek dengan medan yang hendak diubah sahaja.', { field: 'value' });
        if (c.type === 'map') merged = Object.assign({}, isObj(cur) ? cur : {}, pv);
        else if (key === 'services') { merged = clone(eff); Object.keys(pv).forEach(s => { need(SVC_KEYS.includes(s), 422, 'UNKNOWN_FIELD', `Perkhidmatan "${s}" tidak wujud.`, { allowed: SVC_KEYS }); merged[s] = Object.assign({}, merged[s], pv[s]); }); }
        else if (key === 'theme') { const base = isObj(cur) ? clone(cur) : {}; merged = Object.assign(base, pv); if (isObj(pv.colors)) merged.colors = Object.assign({}, isObj(cur && cur.colors) ? cur.colors : {}, pv.colors); }
        else merged = Object.assign({}, eff, pv);
      }
      const v = await prepare(key, merged);
      return writeContent(req, who, key, v, 'update', `Ubah ${key}: ${Object.keys(isObj(pv) ? pv : { value: 1 }).join(', ')}`);
    }
    if (m === 'DELETE') {
      needConfirm(req);
      return writeContent(req, who, key, null, 'reset', `Kembalikan ${key} ke lalai laman`);
    }
    throw new ApiError(405, 'METHOD_NOT_ALLOWED', `Kaedah ${m} tidak disokong untuk /content/${key}.`, { endpoints: endpointsFor(key) });
  }

  need(c.type === 'list', 404, 'NOT_A_LIST', `${key} bukan senarai.`, { endpoints: endpointsFor(key) });
  const list = await store.rehydrate(arr(eff));
  if (parts[2] === 'reorder') {
    need(m === 'POST', 405, 'METHOD_NOT_ALLOWED', 'Guna POST untuk reorder.');
    const order = body(req).order;
    need(Array.isArray(order) && order.length === list.length && order.every(n => Number.isInteger(n) && n >= 0 && n < list.length) && new Set(order).size === list.length, 422, 'INVALID_FIELD',
      `"order" mesti senarai semua indeks lama 0..${list.length - 1} dalam susunan baharu, setiap satu sekali.`, { field: 'order', count: list.length });
    const v = await prepare(key, order.map(i => list[i]));
    return writeContent(req, who, key, v, 'reorder', `Susun semula ${key}`);
  }
  need(parts[2] === 'items', 404, 'NOT_FOUND', 'Laluan tidak wujud.', { endpoints: endpointsFor(key) });
  if (parts.length === 3) {
    if (m === 'GET') return { ok: true, key, count: list.length, items: await store.dehydrate(list.map((x, i) => ({ index: i, item: x }))) };
    need(m === 'POST', 405, 'METHOD_NOT_ALLOWED', 'Guna POST /items untuk tambah.');
    const it = body(req).item;
    need(isObj(it), 400, 'MISSING_FIELD', 'Body perlu "item" (objek).', { field: 'item', expected: describe(c.spec.of) });
    const pos = body(req).position == null ? list.length : Number(body(req).position);
    need(Number.isInteger(pos) && pos >= 0 && pos <= list.length, 422, 'INVALID_FIELD', `position mesti 0..${list.length}.`, { field: 'position' });
    const nl = list.slice(); nl.splice(pos, 0, it);
    const v = await prepare(key, nl);
    const r = await writeContent(req, who, key, v, 'add-item', `Tambah item ke ${key} (kedudukan ${pos})`);
    r.index = pos; r.item = await store.dehydrate(v[pos]);
    return r;
  }
  const i = itemIndex(list, decodeURIComponent(parts[3]));
  if (m === 'GET') return { ok: true, key, index: i, item: await store.dehydrate(list[i]) };
  if (m === 'PATCH') {
    const it = body(req).item;
    need(isObj(it), 400, 'MISSING_FIELD', 'Body perlu "item" dengan medan yang hendak diubah.', { field: 'item', expected: describe(c.spec.of) });
    const nl = list.slice(); nl[i] = Object.assign({}, list[i], it);
    Object.keys(nl[i]).forEach(k => { if (nl[i][k] === null) delete nl[i][k]; });
    const v = await prepare(key, nl);
    const r = await writeContent(req, who, key, v, 'update-item', `Ubah item ${i} dalam ${key}`);
    r.index = i; r.item = await store.dehydrate(v[i]);
    return r;
  }
  if (m === 'DELETE') {
    needConfirm(req);
    const nl = list.slice(); const [gone] = nl.splice(i, 1);
    need(nl.length || !arr(c.def).length, 409, 'LAST_ITEM', `Tidak boleh padam item terakhir ${key}: laman akan kembali memaparkan senarai lalai asal. Tambah item baharu dahulu, atau guna PATCH untuk ubah item ini.`);
    const v = nl.length ? await prepare(key, nl) : null;
    const r = await writeContent(req, who, key, v, 'delete-item', `Padam item ${i} dalam ${key}`);
    r.deleted = await store.dehydrate(gone);
    r.restoreHint = `Boleh dipulihkan: POST ${BASE}/versions/${r.versionId}/restore`;
    return r;
  }
  throw new ApiError(405, 'METHOD_NOT_ALLOWED', `Kaedah ${m} tidak disokong.`, { endpoints: endpointsFor(key) });
}

/* ---------------- Ulasan, tempahan, kalendar, statistik ---------------- */
const REVIEW_SPEC = { name: [1, 60], text: [1, 600], time: [0, 40] };
async function cleanReview(it, partial) {
  const out = {};
  for (const [k, [mn, mx]] of Object.entries(REVIEW_SPEC)) {
    if (!(k in it)) { if (!partial && mn > 0) throw new ApiError(422, 'MISSING_FIELD', `Medan ${k} wajib.`, { field: k }); continue; }
    const v = String(it[k] == null ? '' : it[k]).trim();
    need(v.length >= mn && v.length <= mx, 422, 'INVALID_FIELD', `Medan ${k}: ${mn}-${mx} aksara.`, { field: k });
    out[k] = v;
  }
  if ('stars' in it || !partial) { const s = Number(it.stars); need(Number.isInteger(s) && s >= 1 && s <= 5, 422, 'INVALID_FIELD', 'Medan stars: nombor bulat 1-5.', { field: 'stars' }); out.stars = s; }
  if ('img' in it) {
    if (!it.img) out.img = '';
    else {
      let v = await validate({ kind: 'image', max: 900 }, it.img, 'img', ctx);
      if (v.startsWith('data:') && v.length > 480000) v = await compress(decodeBase64(v, 'img'), { max: 640, field: 'img' });
      need(v.length <= 480000, 422, 'IMAGE_TOO_LARGE', 'Medan img: gambar ulasan maksimum 480000 aksara (had rules).', { field: 'img' });
      out.img = v;
    }
  }
  const bad = Object.keys(it).filter(k => !['name', 'text', 'stars', 'img', 'time', 'createdAt'].includes(k));
  need(!bad.length, 422, 'UNKNOWN_FIELD', `Medan tidak dibenarkan: ${bad.join(', ')}.`, { allowed: ['name', 'text', 'stars', 'img', 'time'] });
  return out;
}
const BOOKING_FIELDS = {
  source: v => typeof v === 'string' && v.length <= 80,
  name: v => typeof v === 'string' && v.length >= 2 && v.length <= 80,
  phone: v => typeof v === 'string' && /^[0-9+\-\s()]{7,20}$/.test(v),
  category: v => ['perkahwinan', 'badminton', 'seminar', 'graduasi'].includes(v),
  date: v => typeof v === 'string' && v.length <= 40,
  dateKey: v => typeof v === 'string' && /^20[0-9]{2}-([0-9]|1[01])-([1-9]|[12][0-9]|3[01])$/.test(v),
  slot: v => typeof v === 'string' && v.length <= 120,
  package: v => typeof v === 'string' && v.length <= 120,
  amount: v => typeof v === 'number' && v >= 0 && v <= 1000000,
  status: v => typeof v === 'string' && v.length <= 120,
  submittedAt: v => typeof v === 'string' && v.length <= 40
};
const BOOKING_STATUS = ['Permohonan baharu - menunggu pengesahan admin', 'Disahkan', 'Selesai', 'Dibatalkan'];
const toDateKey = iso => { const [y, mo, d] = iso.split('-').map(Number); return `${y}-${mo - 1}-${d}`; };
const fromDateKey = k => { const [y, m, d] = k.split('-').map(Number); return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };

async function handleData(req, who, parts) {
  const m = req.method, [area, id, sub] = parts;
  if (area === 'stats') {
    need(m === 'GET', 403, 'READ_ONLY', 'Statistik pelawat dibaca sahaja melalui API.');
    const s = await db.ref('stats/visitors').get();
    return { ok: true, visitors: s.val() || {} };
  }
  if (area === 'reviews') {
    const ref = id ? db.ref('reviews/' + id) : db.ref('reviews');
    if (!id) {
      if (m === 'GET') { const s = await ref.get(); const v = s.val() || {}; return { ok: true, count: Object.keys(v).length, reviews: await store.dehydrate(Object.keys(v).map(k => Object.assign({ id: k }, v[k]))) }; }
      need(m === 'POST', 405, 'METHOD_NOT_ALLOWED', 'Guna GET atau POST /reviews.');
      const instruction = needInstruction(req);
      const it = await cleanReview(isObj(body(req).review) ? body(req).review : {}, false);
      it.createdAt = Date.now(); if (!it.time) it.time = 'Baru sahaja';
      const nid = db.ref('reviews').push().key;
      if (isDry(req)) return { ok: true, dryRun: true, wouldWrite: await store.dehydrate(it) };
      const r = await store.writePath('reviews/' + nid, it, { by: who.by, action: 'add-review', method: m, route: req.path, instruction });
      return { ok: true, id: nid, versionId: r.versionId, live: true };
    }
    need(/^[A-Za-z0-9_-]{1,40}$/.test(id), 400, 'INVALID_ID', 'ID ulasan tidak sah.');
    const s = await ref.get();
    need(s.exists(), 404, 'NOT_FOUND', `Ulasan ${id} tidak dijumpai.`);
    if (m === 'GET') return { ok: true, review: await store.dehydrate(Object.assign({ id }, s.val())) };
    const instruction = needInstruction(req);
    if (m === 'PATCH') {
      const patch = await cleanReview(isObj(body(req).review) ? body(req).review : {}, true);
      const nv = Object.assign({}, s.val(), patch);
      if (isDry(req)) return { ok: true, dryRun: true, wouldWrite: await store.dehydrate(nv) };
      const r = await store.writePath('reviews/' + id, nv, { by: who.by, action: 'update-review', method: m, route: req.path, instruction });
      return { ok: true, id, versionId: r.versionId, live: true };
    }
    if (m === 'DELETE') {
      needConfirm(req);
      if (isDry(req)) return { ok: true, dryRun: true, wouldDelete: id };
      const r = await store.writePath('reviews/' + id, null, { by: who.by, action: 'delete-review', method: m, route: req.path, instruction });
      return { ok: true, id, deleted: true, versionId: r.versionId, restoreHint: `POST ${BASE}/versions/${r.versionId}/restore` };
    }
    throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Guna GET, PATCH atau DELETE.');
  }
  if (area === 'bookings') {
    if (!id) {
      need(m === 'GET', 405, 'METHOD_NOT_ALLOWED', 'Tempahan baharu dihantar oleh pelanggan di laman awam. API boleh GET, PATCH dan DELETE.');
      const s = await db.ref('bookings').get(); const v = s.val() || {};
      let list = Object.keys(v).map(k => Object.assign({ id: k }, v[k]));
      if (req.query.status) list = list.filter(b => b.status === req.query.status);
      list.sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')));
      return { ok: true, count: list.length, statuses: BOOKING_STATUS, bookings: list };
    }
    need(/^[A-Za-z0-9_-]{1,40}$/.test(id), 400, 'INVALID_ID', 'ID tempahan tidak sah.');
    const s = await db.ref('bookings/' + id).get();
    need(s.exists(), 404, 'NOT_FOUND', `Tempahan ${id} tidak dijumpai.`);
    if (m === 'GET') return { ok: true, booking: Object.assign({ id }, s.val()) };
    const instruction = needInstruction(req);
    if (m === 'PATCH') {
      const p = isObj(body(req).booking) ? body(req).booking : {};
      need(Object.keys(p).length, 400, 'MISSING_FIELD', 'Body perlu "booking": { medan yang diubah }.', { allowed: Object.keys(BOOKING_FIELDS), statuses: BOOKING_STATUS });
      Object.keys(p).forEach(k => { need(BOOKING_FIELDS[k], 422, 'UNKNOWN_FIELD', `Medan ${k} tidak dibenarkan.`, { allowed: Object.keys(BOOKING_FIELDS) }); need(BOOKING_FIELDS[k](p[k]), 422, 'INVALID_FIELD', `Medan ${k} tidak sah (ikut syarat rules tempahan).`, { field: k }); });
      const nv = Object.assign({}, s.val(), p);
      if (isDry(req)) return { ok: true, dryRun: true, wouldWrite: nv };
      const r = await store.writePath('bookings/' + id, nv, { by: who.by, action: 'update-booking', method: m, route: req.path, instruction, summary: Object.keys(p).join(', ') });
      return { ok: true, id, versionId: r.versionId, live: true };
    }
    if (m === 'DELETE') {
      needConfirm(req);
      if (isDry(req)) return { ok: true, dryRun: true, wouldDelete: id };
      const r = await store.writePath('bookings/' + id, null, { by: who.by, action: 'delete-booking', method: m, route: req.path, instruction });
      return { ok: true, id, deleted: true, versionId: r.versionId, restoreHint: `POST ${BASE}/versions/${r.versionId}/restore` };
    }
    throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Guna GET, PATCH atau DELETE.');
  }
  if (area === 'calendar') {
    need(id === 'locks', 404, 'NOT_FOUND', 'Guna /calendar/locks.');
    if (!sub) {
      need(m === 'GET', 405, 'METHOD_NOT_ALLOWED', 'Guna PUT/DELETE /calendar/locks/{kategori}/{YYYY-MM-DD}.');
      const s = await db.ref('lockedSlots').get(); const v = s.val() || {}; const out = [];
      Object.keys(v).forEach(cat => Object.keys(v[cat] || {}).forEach(k => { const x = v[cat][k]; out.push({ category: cat, date: fromDateKey(k), dateKey: k, fullDay: !!(x && x.fullDay === true), slots: x && x.fullDay === true ? [] : arr(x) }); }));
      return { ok: true, count: out.length, categories: Object.fromEntries(Object.entries(D.CATS).map(([k, c]) => [k, { label: c.label, slots: c.slots }])), locks: out.sort((a, b) => a.date.localeCompare(b.date)) };
    }
    const cat = sub, date = parts[3];
    need(D.CATS[cat], 422, 'INVALID_FIELD', `Kategori mesti salah satu: ${Object.keys(D.CATS).join(', ')}.`, { field: 'category' });
    need(/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date || ''), 422, 'INVALID_FIELD', 'Tarikh mesti YYYY-MM-DD.', { field: 'date' });
    const path = `lockedSlots/${cat}/${toDateKey(date)}`;
    const instruction = needInstruction(req);
    if (m === 'PUT') {
      const b = body(req); let val;
      if (b.fullDay === true) val = { fullDay: true };
      else {
        need(Array.isArray(b.slots) && b.slots.length, 400, 'MISSING_FIELD', 'Hantar "fullDay": true atau "slots": [...] (label slot tepat).', { slots: D.CATS[cat].slots });
        const badSlot = b.slots.filter(x => !D.CATS[cat].slots.includes(x));
        need(!badSlot.length, 422, 'INVALID_FIELD', `Slot tidak dikenali: ${badSlot.join(' | ')}.`, { slots: D.CATS[cat].slots });
        val = [...new Set(b.slots)];
      }
      if (isDry(req)) return { ok: true, dryRun: true, path, wouldWrite: val };
      const r = await store.writePath(path, val, { by: who.by, action: 'lock', method: m, route: req.path, instruction });
      return { ok: true, category: cat, date, locked: val, versionId: r.versionId, live: true };
    }
    if (m === 'DELETE') {
      needConfirm(req);
      if (isDry(req)) return { ok: true, dryRun: true, path, wouldDelete: true };
      const r = await store.writePath(path, null, { by: who.by, action: 'unlock', method: m, route: req.path, instruction });
      return { ok: true, category: cat, date, unlocked: true, versionId: r.versionId };
    }
    throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Guna PUT atau DELETE.');
  }
  throw new ApiError(404, 'NOT_FOUND', 'Laluan tidak wujud.');
}

/* ---------------- Gambar & fail ---------------- */
async function handleImages(req, res, parts) {
  need(req.method === 'GET', 405, 'METHOD_NOT_ALLOWED', 'Guna GET /images/{hash}.');
  const b = await store.getBlob(parts[1] || '');
  need(b, 404, 'NOT_FOUND', 'Gambar tidak dijumpai.');
  if (req.query.format === 'dataurl') return send(res, 200, { ok: true, hash: parts[1], mime: b.mime, size: b.size, dataUrl: b.data });
  const m = b.data.match(/^data:([^;,]+);base64,(.*)$/s);
  need(m, 415, 'NOT_BASE64', 'Data bukan base64.');
  res.set('Cache-Control', 'no-store');
  res.set('Content-Type', m[1]);
  return res.status(200).send(Buffer.from(m[2], 'base64'));
}

const FILE_TYPES = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime)|application\/pdf|application\/(msword|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet|presentationml\.presentation)|vnd\.ms-excel|vnd\.ms-powerpoint))$/;
async function bucket() {
  const b = admin.storage().bucket(BUCKET);
  const [exists] = await b.exists().catch(() => [false]);
  need(exists, 501, 'STORAGE_NOT_ENABLED', 'Storan fail (Cloud Storage) belum diaktifkan untuk projek ini. Gambar boleh terus dimuat naik melalui /content (disimpan dalam database). Untuk video/dokumen, pemilik perlu aktifkan Storage di Firebase Console.');
  return b;
}
async function handleFiles(req, who, parts) {
  const m = req.method;
  if (!parts[1]) {
    if (m === 'GET') { const s = await db.ref(`${ROOT}/files`).get(); const v = s.val() || {}; return { ok: true, files: Object.keys(v).map(k => Object.assign({ id: k }, v[k], { path: undefined })).filter(f => !f.deletedAt) }; }
    need(m === 'POST', 405, 'METHOD_NOT_ALLOWED', 'Guna GET atau POST /files.');
    const instruction = needInstruction(req);
    const b = body(req);
    const name = String(b.fileName || '').trim();
    need(/^[A-Za-z0-9 ._()-]{1,120}\.[A-Za-z0-9]{2,5}$/.test(name), 422, 'INVALID_FIELD', 'fileName perlu nama fail dengan sambungan, cth "brosur-2027.pdf".', { field: 'fileName' });
    let buf, type = String(b.mimeType || '').toLowerCase();
    if (b.fromUrl) { const f = await fetchPublic(b.fromUrl, { maxBytes: 20 * 1048576, accept: FILE_TYPES, field: 'fromUrl' }); buf = f.buf; type = f.type; }
    else { need(b.base64, 400, 'MISSING_FIELD', 'Hantar "base64" (dengan "mimeType") atau "fromUrl".', { field: 'base64' }); buf = decodeBase64(b.base64, 'base64'); }
    need(FILE_TYPES.test(type), 422, 'WRONG_FILE_TYPE', `mimeType "${type}" tidak dibenarkan. Dibenarkan: gambar, video MP4/WebM/MOV, PDF, Word, Excel, PowerPoint.`, { field: 'mimeType' });
    need(buf.length <= 20 * 1048576, 413, 'FILE_TOO_LARGE', 'Fail maksimum 20 MB.');
    if (isDry(req)) return { ok: true, dryRun: true, fileName: name, mimeType: type, bytes: buf.length };
    const bk = await bucket();
    const token = require('node:crypto').randomUUID();
    const id = db.ref(`${ROOT}/files`).push().key;
    const path = `agent-uploads/${id}-${name.replace(/\s+/g, '-')}`;
    await bk.file(path).save(buf, { contentType: type, resumable: false, metadata: { cacheControl: 'public, max-age=31536000', metadata: { firebaseStorageDownloadTokens: token } } });
    const url = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
    const rec = { fileName: name, mimeType: type, bytes: buf.length, url, path, title: String(b.title || name).slice(0, 120), createdAt: Date.now(), by: who.by };
    await db.ref(`${ROOT}/files/${id}`).set(rec);
    await store.log({ by: who.by, action: 'upload-file', method: m, route: req.path, path, instruction, summary: `${name} (${type}, ${buf.length} bait)` });
    return { ok: true, id, url, mimeType: type, bytes: buf.length, next: 'Guna URL ini dalam /content/documents, /content/videos, atau sebagai gambar (url/img).' };
  }
  const id = parts[1];
  const s = await db.ref(`${ROOT}/files/${id}`).get();
  need(s.exists() && !s.val().deletedAt, 404, 'NOT_FOUND', `Fail ${id} tidak dijumpai.`);
  if (m === 'GET') return { ok: true, file: Object.assign({ id }, s.val(), { path: undefined }) };
  need(m === 'DELETE', 405, 'METHOD_NOT_ALLOWED', 'Guna GET atau DELETE.');
  const instruction = needInstruction(req); needConfirm(req);
  if (isDry(req)) return { ok: true, dryRun: true, wouldDelete: id };
  /* Fail dipindah ke folder "deleted/" (boleh dipulihkan), bukan dipadam kekal. */
  const bk = await bucket(); const src = s.val().path; const dst = 'deleted/' + src;
  await bk.file(src).move(dst).catch(e => { throw new ApiError(500, 'STORAGE_ERROR', 'Gagal memindah fail: ' + e.message); });
  await db.ref(`${ROOT}/files/${id}`).update({ deletedAt: Date.now(), deletedBy: who.by, path: dst });
  await store.log({ by: who.by, action: 'delete-file', method: m, route: req.path, path: src, instruction });
  return { ok: true, id, deleted: true, note: 'URL lama tidak lagi berfungsi. Fail disimpan dalam folder deleted/ dan boleh dipulihkan oleh pemilik.' };
}

/* ---------------- Rules (baca sahaja) & cadangan ---------------- */
async function liveRules() {
  const out = {};
  try { out.realtimeDatabase = JSON.parse(await db.getRules()); } catch (e) { out.realtimeDatabase = { error: 'Tidak dapat dibaca: ' + e.message }; }
  try { const rs = await admin.securityRules().getFirestoreRuleset(); out.firestore = rs.source.map(f => f.content).join('\n'); } catch (e) { out.firestore = { error: 'Tidak dapat dibaca: ' + e.message }; }
  return out;
}
async function handleRules(req, who, parts) {
  if (parts[0] === 'rules') {
    if (req.method !== 'GET') {
      await store.log({ by: who.by, action: 'rules-change-denied', method: req.method, route: req.path, instruction: instructionOf(req).slice(0, 200) });
      throw new ApiError(403, 'RULES_LOCKED', 'API key ini TIDAK boleh mengubah atau memadam rules. Hantar cadangan melalui POST /api/agent/rule-proposals; hanya pemilik boleh meluluskannya di Panel Admin.', { proposeWith: `POST ${BASE}/rule-proposals` });
    }
    return { ok: true, readOnly: true, rules: await liveRules(), review: REVIEW };
  }
  const id = parts[1];
  if (!id) {
    if (req.method === 'GET') { const s = await db.ref(`${ROOT}/proposals`).get(); const v = s.val() || {}; return { ok: true, proposals: Object.keys(v).map(k => Object.assign({ id: k }, v[k])).sort((a, b) => b.createdAt - a.createdAt) }; }
    need(req.method === 'POST', 405, 'METHOD_NOT_ALLOWED', 'Guna GET atau POST /rule-proposals.');
    const instruction = needInstruction(req);
    const b = body(req);
    need(['realtimeDatabase', 'firestore', 'storage'].includes(b.target), 422, 'INVALID_FIELD', 'target mesti "realtimeDatabase", "firestore" atau "storage".', { field: 'target' });
    const title = String(b.title || '').trim(), reason = String(b.reason || '').trim(), change = String(b.change || '').trim(), proposed = String(b.proposedRules || '').trim();
    need(title.length >= 5 && title.length <= 120, 422, 'INVALID_FIELD', 'title 5-120 aksara.', { field: 'title' });
    need(reason.length >= 10 && reason.length <= 3000, 422, 'INVALID_FIELD', 'reason 10-3000 aksara: kenapa perubahan perlu.', { field: 'reason' });
    need(change.length >= 10 && change.length <= 5000, 422, 'INVALID_FIELD', 'change 10-5000 aksara: apa yang ditambah/diubah (dalam bahasa mudah).', { field: 'change' });
    need(proposed.length <= 60000, 422, 'INVALID_FIELD', 'proposedRules maksimum 60000 aksara.', { field: 'proposedRules' });
    if (isDry(req)) return { ok: true, dryRun: true };
    const r = db.ref(`${ROOT}/proposals`).push();
    await r.set({ target: b.target, title, reason, change, proposedRules: proposed, status: 'pending', createdAt: Date.now(), by: who.by, instruction });
    await store.log({ by: who.by, action: 'propose-rules', method: 'POST', route: req.path, instruction, summary: title });
    return { ok: true, id: r.key, status: 'pending', message: 'Cadangan masuk senarai menunggu di Panel Admin > API Agent. Hanya pemilik boleh meluluskannya. Rules belum berubah.' };
  }
  const s = await db.ref(`${ROOT}/proposals/${id}`).get();
  need(s.exists(), 404, 'NOT_FOUND', `Cadangan ${id} tidak dijumpai.`);
  if (req.method === 'GET') return { ok: true, proposal: Object.assign({ id }, s.val()) };
  throw new ApiError(403, 'OWNER_ONLY', 'API key tidak boleh meluluskan, menolak atau mengubah cadangan. Pemilik buat di Panel Admin.');
}

/* ---------------- Log & versi ---------------- */
async function handleHistory(req, who, parts) {
  if (parts[0] === 'log') {
    need(req.method === 'GET', 405, 'METHOD_NOT_ALLOWED', 'Log dibaca sahaja.');
    const lim = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    let q = db.ref(`${ROOT}/log`).orderByKey();
    if (req.query.before) q = q.endBefore(String(req.query.before));
    const s = await q.limitToLast(lim).get(); const v = s.val() || {};
    const items = Object.keys(v).map(k => Object.assign({ id: k }, v[k])).reverse();
    return { ok: true, count: items.length, nextBefore: items.length === lim ? items[items.length - 1].id : null, log: items };
  }
  const id = parts[1];
  if (!id) {
    need(req.method === 'GET', 405, 'METHOD_NOT_ALLOWED', 'Guna GET /versions.');
    const lim = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const s = await db.ref(`${ROOT}/versions`).orderByKey().limitToLast(lim * (req.query.path ? 4 : 1)).get(); const v = s.val() || {};
    let items = Object.keys(v).map(k => ({ id: k, ts: v[k].ts, path: v[k].path, action: v[k].action, by: v[k].by, instruction: v[k].instruction, restoredFrom: v[k].restoredFrom || null })).reverse();
    if (req.query.path) items = items.filter(x => x.path === req.query.path);
    return { ok: true, count: Math.min(items.length, lim), versions: items.slice(0, lim) };
  }
  const s = await db.ref(`${ROOT}/versions/${id}`).get();
  need(s.exists(), 404, 'NOT_FOUND', `Versi ${id} tidak dijumpai.`);
  const v = s.val();
  if (!parts[2]) {
    need(req.method === 'GET', 405, 'METHOD_NOT_ALLOWED', 'Guna GET /versions/{id} atau POST /versions/{id}/restore.');
    return { ok: true, version: { id, ts: v.ts, path: v.path, action: v.action, by: v.by, instruction: v.instruction, before: v.before ? JSON.parse(v.before) : null, after: v.after ? JSON.parse(v.after) : null } };
  }
  need(parts[2] === 'restore' && req.method === 'POST', 404, 'NOT_FOUND', 'Guna POST /versions/{id}/restore.');
  const instruction = needInstruction(req);
  const which = body(req).state === 'after' ? 'after' : 'before';
  const val = v[which] ? await store.rehydrate(JSON.parse(v[which])) : null;
  if (isDry(req)) return { ok: true, dryRun: true, path: v.path, wouldWrite: v[which] ? JSON.parse(v[which]) : null };
  const r = await store.writePath(v.path, val, { by: who.by, action: 'restore', method: 'POST', route: req.path, instruction, summary: `Pulihkan ${v.path} ke keadaan ${which === 'before' ? 'sebelum' : 'selepas'} versi ${id}` });
  await db.ref(`${ROOT}/versions/${r.versionId}/restoredFrom`).set(id);
  return { ok: true, restored: v.path, from: id, state: which, versionId: r.versionId, live: true };
}

/* ---------------- Pemilik (Panel Admin) ---------------- */
async function handleOwner(req, parts) {
  const who = await authOwner(req);
  const [, area, id, act] = parts;
  if (area === 'keys') {
    if (!id && req.method === 'GET') return { ok: true, keys: await store.listKeys() };
    if (!id && req.method === 'POST') {
      const token = randomKey();
      const k = await store.createKey(token, body(req).label || 'Agent AI', who.by);
      await store.log({ by: who.by, action: 'create-key', method: 'POST', route: req.path, summary: `${k.id} (${k.label})` });
      return { ok: true, key: { id: k.id, label: k.label, prefix: k.prefix, createdAt: k.createdAt }, apiKey: token, apiUrl: SITE + BASE, warning: 'Salin key ini sekarang. Ia tidak akan dipaparkan lagi; yang disimpan hanya hash.' };
    }
    if (id && act === 'revoke' && req.method === 'POST') {
      const k = await store.revokeKey(id, who.by);
      await store.log({ by: who.by, action: 'revoke-key', method: 'POST', route: req.path, summary: id });
      return { ok: true, revoked: id, key: { id: k.id, label: k.label, prefix: k.prefix, revokedAt: k.revokedAt } };
    }
  }
  if (area === 'proposals') {
    if (!id && req.method === 'GET') { const s = await db.ref(`${ROOT}/proposals`).get(); const v = s.val() || {}; return { ok: true, proposals: Object.keys(v).map(k => Object.assign({ id: k }, v[k])).sort((a, b) => b.createdAt - a.createdAt) }; }
    if (id && act === 'decision' && req.method === 'POST') {
      const d = body(req).decision;
      need(['approve', 'reject'].includes(d), 422, 'INVALID_FIELD', 'decision mesti "approve" atau "reject".');
      const r = db.ref(`${ROOT}/proposals/${id}`); const s = await r.get();
      need(s.exists(), 404, 'NOT_FOUND', 'Cadangan tidak dijumpai.');
      need(s.val().status === 'pending', 409, 'ALREADY_DECIDED', `Cadangan ini sudah ${s.val().status}.`);
      const upd = { status: d === 'approve' ? 'approved' : 'rejected', decidedAt: Date.now(), decidedBy: who.email, note: String(body(req).note || '').slice(0, 500) };
      await r.update(upd);
      await store.log({ by: who.by, action: d === 'approve' ? 'approve-proposal' : 'reject-proposal', method: 'POST', route: req.path, summary: s.val().title });
      return { ok: true, id, status: upd.status, nextStep: d === 'approve' ? 'Diluluskan. Rules TIDAK diubah secara automatik: salin rules cadangan, semak, kemudian Publish sendiri di Firebase Console (Realtime Database/Firestore > Rules).' : 'Ditolak.' };
    }
  }
  if (area === 'log' && req.method === 'GET') return handleHistory(req, who, ['log']);
  if (area === 'whoami' && req.method === 'GET') return { ok: true, owner: who.email };
  throw new ApiError(404, 'NOT_FOUND', 'Laluan pemilik tidak wujud.');
}

/* ---------------- Panduan ---------------- */
function guide(who) {
  const guideContent = Object.fromEntries(Object.entries(CONTENT).map(([k, c]) => [k, { label: c.label, type: c.type, isNew: !!c.isNew, schema: describe(c.spec), endpoints: endpointsFor(k) }]));
  return {
    ok: true,
    name: 'API Agent: Dewan Permata Camar',
    website: { public: SITE + '/', admin: SITE + '/admin.html' },
    baseUrl: SITE + BASE,
    youAre: { keyId: who.id, label: who.label },
    authentication: 'Setiap permintaan: header "Authorization: Bearer <API_KEY>". Body JSON: header "Content-Type: application/json".',
    limits: {
      rules: [
        'Agent HANYA membuat perubahan yang diarahkan pemilik. Jangan ubah, tambah atau padam apa-apa atas kehendak sendiri.',
        'Setiap permintaan yang mengubah data WAJIB ada medan "instruction": tulis arahan pemilik yang sedang dilaksanakan. Ia dilog bersama perubahan.',
        'Padam (DELETE) wajib "confirm": true. PUT senarai yang membuang item wajib "confirmRemoval": true.',
        'Guna "dryRun": true untuk melihat hasil dahulu tanpa menulis.',
        'API key ini boleh MEMBACA rules dan memberitahu mana okey/tidak okey, tetapi TIDAK boleh mengubah atau memadam rules (semua cubaan ditolak 403 RULES_LOCKED dan dilog).',
        'Cadangan perubahan rules dihantar melalui POST /rule-proposals. Ia masuk senarai menunggu di Panel Admin; hanya pemilik (log masuk admin) boleh meluluskannya. API key tidak boleh meluluskan cadangan.',
        'API key tidak boleh menjana atau membatalkan key. Itu hanya di Panel Admin > API Agent.',
        'API tidak sekali-kali memulangkan kata laluan, hash key, key servis lain atau maklumat pembayaran.'
      ],
      rateLimit: `${LIMIT_MIN} permintaan seminit dan ${LIMIT_DAY} sehari bagi setiap key. Lebih had: HTTP 429 dengan retryAfterSeconds.`,
      bodySize: 'Maksimum ~20 MB setiap permintaan (gambar base64 termasuk).'
    },
    liveUpdates: 'Setiap perubahan ditulis terus ke Realtime Database. Laman awam dan Panel Admin membaca secara masa nyata, jadi perubahan muncul serta-merta tanpa deploy.',
    history: 'Setiap perubahan disimpan sebagai versi (keadaan sebelum & selepas), termasuk item yang dipadam. Pulihkan dengan POST /versions/{id}/restore.',
    images: {
      accepted: describe({ kind: 'image', max: 1200 }),
      inResponses: 'Gambar dalam database dipulangkan sebagai "blob:<sha256>". Hantar semula "blob:..." untuk kekalkan gambar. Muat turun: GET /images/<sha256> (binari) atau ?format=dataurl.',
      examples: [{ url: { fromUrl: 'https://contoh.com/gambar.jpg' } }, { url: { base64: '<base64>', mimeType: 'image/jpeg' } }, { url: 'https://contoh.com/gambar.jpg' }]
    },
    errors: {
      format: '{ "ok": false, "error": { "code": "KOD", "message": "apa yang salah & cara betulkan", "field": "medan (jika ada)", "expected": "bentuk yang dijangka (jika ada)" } }',
      codes: {
        NO_API_KEY: '401: tiada header Authorization.', INVALID_API_KEY: '401: key salah/dibatalkan.', API_KEY_REVOKED: '401: key dibatalkan pemilik.',
        MISSING_INSTRUCTION: '400: tiada medan instruction.', CONFIRM_REQUIRED: '400: padam/buang perlu confirm.', MISSING_FIELD: '400/422: medan wajib tiada.',
        INVALID_FIELD: '422: nilai tidak ikut format.', UNKNOWN_FIELD: '422: medan tidak dikenali.', UNKNOWN_CONTENT_KEY: '404: kunci kandungan tidak wujud.',
        ITEM_NOT_FOUND: '404: indeks/id item salah.', LOW_CONTRAST: '422: warna gagal kontras 4.5:1.', INVALID_IMAGE: '422: gambar tidak sah.',
        URL_BLOCKED: '422: URL dalaman ditolak.', FILE_TOO_LARGE: '413: fail terlalu besar.', RULES_LOCKED: '403: rules tidak boleh diubah dengan API key.',
        OWNER_ONLY: '403: hanya pemilik (Panel Admin).', RATE_LIMITED: '429: terlalu banyak permintaan.', STORAGE_NOT_ENABLED: '501: storan fail belum aktif.'
      }
    },
    endpoints: [
      { method: 'GET', path: BASE, does: 'Panduan ini.' },
      { method: 'GET', path: `${BASE}/content`, does: 'Semua kandungan laman (nilai yang sedang dipaparkan) dalam satu respons.' },
      { method: 'GET', path: `${BASE}/content/{key}`, does: 'Satu kandungan dengan skema medan & endpoint. key: ' + Object.keys(CONTENT).join(', ') },
      { method: 'PUT', path: `${BASE}/content/{key}`, body: '{ "value": <nilai penuh>, "instruction": "..." }', does: 'Ganti keseluruhan kandungan.' },
      { method: 'PATCH', path: `${BASE}/content/{key}`, body: '{ "value": { medan yang diubah }, "instruction": "..." }', does: 'Ubah sebahagian (objek/teks/nilai tunggal). Medan bernilai null = kembali ke lalai.' },
      { method: 'DELETE', path: `${BASE}/content/{key}`, body: '{ "confirm": true, "instruction": "..." }', does: 'Buang nilai dari database; laman kembali ke kandungan lalai asal.' },
      { method: 'GET', path: `${BASE}/content/{key}/items`, does: 'Senarai item dengan indeks (features, packages, faq, banners, gallery, holidays, documents, videos).' },
      { method: 'POST', path: `${BASE}/content/{key}/items`, body: '{ "item": {...}, "position": 0, "instruction": "..." }', does: 'Tambah item (position pilihan; lalai di hujung).' },
      { method: 'PATCH', path: `${BASE}/content/{key}/items/{index|id}`, body: '{ "item": { medan diubah }, "instruction": "..." }', does: 'Ubah satu item.' },
      { method: 'DELETE', path: `${BASE}/content/{key}/items/{index|id}`, body: '{ "confirm": true, "instruction": "..." }', does: 'Padam satu item (boleh dipulihkan).' },
      { method: 'POST', path: `${BASE}/content/{key}/reorder`, body: '{ "order": [2,0,1], "instruction": "..." }', does: 'Susun semula item ikut indeks lama.' },
      { method: 'GET', path: `${BASE}/images/{hash}`, does: 'Muat turun gambar "blob:<hash>".' },
      { method: 'POST', path: `${BASE}/files`, body: '{ "fileName": "brosur.pdf", "mimeType": "application/pdf", "base64": "...", "title": "...", "instruction": "..." } atau { "fileName": ..., "fromUrl": "https://..." }', does: 'Muat naik video/dokumen/gambar ke storan dan dapat URL awam (perlu Cloud Storage aktif).' },
      { method: 'GET', path: `${BASE}/files`, does: 'Senarai fail dimuat naik.' },
      { method: 'DELETE', path: `${BASE}/files/{id}`, body: '{ "confirm": true, "instruction": "..." }', does: 'Padam fail (dipindah ke folder deleted/, boleh dipulihkan pemilik).' },
      { method: 'GET', path: `${BASE}/reviews`, does: 'Senarai ulasan pelanggan.' },
      { method: 'POST', path: `${BASE}/reviews`, body: '{ "review": { "name": "...", "text": "...", "stars": 5, "img": <gambar pilihan> }, "instruction": "..." }', does: 'Tambah ulasan.' },
      { method: 'PATCH', path: `${BASE}/reviews/{id}`, body: '{ "review": { medan diubah }, "instruction": "..." }', does: 'Ubah ulasan.' },
      { method: 'DELETE', path: `${BASE}/reviews/{id}`, body: '{ "confirm": true, "instruction": "..." }', does: 'Padam ulasan.' },
      { method: 'GET', path: `${BASE}/bookings`, query: '?status=Disahkan', does: 'Senarai tempahan pelanggan.' },
      { method: 'PATCH', path: `${BASE}/bookings/{id}`, body: '{ "booking": { "status": "Disahkan" }, "instruction": "..." }', does: 'Ubah tempahan. status: ' + BOOKING_STATUS.join(' | ') },
      { method: 'DELETE', path: `${BASE}/bookings/{id}`, body: '{ "confirm": true, "instruction": "..." }', does: 'Padam tempahan.' },
      { method: 'GET', path: `${BASE}/calendar/locks`, does: 'Tarikh & slot yang dikunci, serta senarai slot setiap kategori.' },
      { method: 'PUT', path: `${BASE}/calendar/locks/{kategori}/{YYYY-MM-DD}`, body: '{ "fullDay": true, "instruction": "..." } atau { "slots": ["label slot"], "instruction": "..." }', does: 'Kunci satu hari atau slot tertentu.' },
      { method: 'DELETE', path: `${BASE}/calendar/locks/{kategori}/{YYYY-MM-DD}`, body: '{ "confirm": true, "instruction": "..." }', does: 'Buka kunci.' },
      { method: 'GET', path: `${BASE}/stats`, does: 'Statistik pelawat (baca sahaja).' },
      { method: 'GET', path: `${BASE}/rules`, does: 'Rules live (Realtime Database & Firestore) + semakan okey/tidak okey. Baca sahaja.' },
      { method: 'POST', path: `${BASE}/rule-proposals`, body: '{ "target": "realtimeDatabase|firestore|storage", "title": "...", "reason": "...", "change": "...", "proposedRules": "<rules penuh dicadangkan>", "instruction": "..." }', does: 'Hantar cadangan rules ke senarai menunggu pemilik.' },
      { method: 'GET', path: `${BASE}/rule-proposals`, does: 'Senarai cadangan & statusnya (pending/approved/rejected).' },
      { method: 'GET', path: `${BASE}/log`, query: '?limit=50&before=<id>', does: 'Log semua perubahan.' },
      { method: 'GET', path: `${BASE}/versions`, query: '?path=settings/faq&limit=50', does: 'Senarai versi lama.' },
      { method: 'GET', path: `${BASE}/versions/{id}`, does: 'Isi versi (sebelum & selepas).' },
      { method: 'POST', path: `${BASE}/versions/{id}/restore`, body: '{ "instruction": "...", "state": "before" }', does: 'Pulihkan ke keadaan sebelum (lalai) atau selepas perubahan itu.' }
    ],
    content: guideContent,
    examples: [
      { title: 'Tukar tajuk utama', request: `PATCH ${BASE}/content/hero`, body: { value: { title: 'Dewan Permata Camar' }, instruction: 'Pemilik minta tukar tajuk utama' } },
      { title: 'Ubah satu teks butang', request: `PATCH ${BASE}/content/texts`, body: { value: { nav_book_full: 'Tempah Sekarang' }, instruction: 'Pemilik minta tukar label butang header' } },
      { title: 'Tambah FAQ', request: `POST ${BASE}/content/faq/items`, body: { item: { q: 'Soalan?', a: 'Jawapan.' }, instruction: 'Pemilik minta tambah soalan lazim' } },
      { title: 'Tambah foto galeri dari URL', request: `POST ${BASE}/content/gallery/items`, body: { item: { title: 'Majlis', category: 'Perkahwinan', url: { fromUrl: 'https://contoh.com/foto.jpg' } }, instruction: 'Pemilik minta tambah foto' } },
      { title: 'Sembunyikan seksyen komen', request: `PATCH ${BASE}/content/sections`, body: { value: { 'komen-pelanggan': false }, instruction: 'Pemilik minta sembunyi komen' } },
      { title: 'Tukar warna utama', request: `PATCH ${BASE}/content/theme`, body: { value: { colors: { primary: '#2d1a6b' } }, instruction: 'Pemilik minta warna lebih gelap' } },
      { title: 'Kunci tarikh perkahwinan', request: `PUT ${BASE}/calendar/locks/perkahwinan/2027-01-15`, body: { fullDay: true, instruction: 'Pemilik minta kunci 15 Jan 2027' } }
    ],
    notControllable: [
      'Mengubah atau memadam rules (sengaja disekat).',
      'Menambah halaman atau item menu baharu, atau menukar susunan/sasaran pautan menu: struktur menu tetap dalam kod. Label menu boleh diubah melalui texts.',
      'Tag kongsi (og:title/og:image) yang dibaca WhatsApp/Facebook kekal dalam fail HTML; seo hanya mengubah tajuk & penerangan yang dilihat pelayar dan Google.',
      'Akaun admin (Authentication), kata laluan dan API key: di Firebase Console / Panel Admin sahaja.',
      'Statistik pelawat: baca sahaja.'
    ]
  };
}

/* ---------------- Penghala ---------------- */
async function handle(req, res) {
  try {
    let p = req.path || '/';
    if (p.startsWith(BASE)) p = p.slice(BASE.length);
    const parts = p.split('/').filter(Boolean);
    if (req.method === 'OPTIONS') { res.set('Allow', 'GET, POST, PUT, PATCH, DELETE'); return res.status(204).send(''); }
    if (parts[0] === 'admin') return send(res, 200, await handleOwner(req, parts));
    const who = await authAgent(req);
    if (!parts.length) { need(req.method === 'GET', 405, 'METHOD_NOT_ALLOWED', 'Guna GET untuk panduan.'); return send(res, 200, guide(who)); }
    let out;
    switch (parts[0]) {
      case 'content': out = await handleContent(req, who, parts); break;
      case 'images': return await handleImages(req, res, parts);
      case 'files': out = await handleFiles(req, who, parts); break;
      case 'reviews': case 'bookings': case 'calendar': case 'stats': out = await handleData(req, who, parts); break;
      case 'rules': case 'rule-proposals': out = await handleRules(req, who, parts); break;
      case 'log': case 'versions': out = await handleHistory(req, who, parts); break;
      default: throw new ApiError(404, 'NOT_FOUND', `Laluan ${BASE}/${parts.join('/')} tidak wujud. Buka GET ${BASE} untuk senarai endpoint.`);
    }
    return send(res, 200, out);
  } catch (e) {
    return fail(res, e);
  }
}

module.exports = { handle, guide, _internal: { prepare, effective } };
