'use strict';
/* Simpanan dalaman API di Realtime Database, di bawah nod baharu "_agentApi".
   Rules sedia ada menutup akar (".read": false, ".write": false) dan tiada blok untuk "_agentApi",
   jadi nod ini tertutup kepada orang awam & pelayar; hanya pelayan (Admin SDK) boleh baca/tulis.
   Tiada rules diubah. */
const admin = require('firebase-admin');
const { ApiError, sha256, isObj, clone, arr, myNow } = require('./util');

if (!admin.apps.length) admin.initializeApp({ databaseURL: process.env.AGENT_DB_URL || 'https://dewan-camar-default-rtdb.asia-southeast1.firebasedatabase.app', projectId: process.env.GCLOUD_PROJECT || 'dewan-camar' });
const db = admin.database();
let fsdb = null;
try { fsdb = admin.firestore(); } catch (e) { fsdb = null; }

const ROOT = '_agentApi';

/* ---------- Blob: gambar besar (data URL) disimpan sekali, dirujuk dengan "blob:<sha256>" ---------- */
async function putBlob(dataUrl) {
  const h = sha256(dataUrl);
  /* Sentiasa semak dalam database (tiada cache memori) supaya rujukan blob tidak pernah tergantung. */
  const r = db.ref(`${ROOT}/blobs/${h}`);
  const s = await r.child('size').get();
  if (!s.exists()) await r.set({ data: dataUrl, size: dataUrl.length, mime: (dataUrl.match(/^data:([^;,]+)/) || [])[1] || '', createdAt: Date.now() });
  return 'blob:' + h;
}
async function getBlob(ref) {
  const h = String(ref).replace(/^blob:/, '');
  if (!/^[a-f0-9]{64}$/.test(h)) return null;
  const s = await db.ref(`${ROOT}/blobs/${h}`).get();
  return s.exists() ? s.val() : null;
}
/* Tukar semua data URL besar dalam nilai kepada "blob:<hash>" (untuk respons API & sejarah versi). */
async function dehydrate(v) {
  if (typeof v === 'string') return v.startsWith('data:') && v.length > 1500 ? putBlob(v) : v;
  if (Array.isArray(v)) return Promise.all(v.map(dehydrate));
  if (isObj(v)) { const o = {}; for (const k of Object.keys(v)) o[k] = await dehydrate(v[k]); return o; }
  return v;
}
async function rehydrate(v) {
  if (typeof v === 'string' && /^blob:[a-f0-9]{64}$/.test(v)) { const b = await getBlob(v); if (!b) throw new ApiError(409, 'BLOB_MISSING', `Gambar ${v} tiada dalam simpanan.`); return b.data; }
  if (Array.isArray(v)) return Promise.all(v.map(rehydrate));
  if (isObj(v)) { const o = {}; for (const k of Object.keys(v)) o[k] = await rehydrate(v[k]); return o; }
  return v;
}

/* ---------- Salinan Firestore: sama seperti fungsi mirror() dalam admin.html ---------- */
async function mirror(path, kind, val) {
  if (!fsdb) return;
  const seg = path.split('/').filter(Boolean);
  const jc = x => clone(x);
  try {
    if (seg[0] === 'settings' && seg.length === 2) {
      const key = seg[1];
      if (key === 'services') {
        const o = kind === 'remove' ? {} : jc(val) || {};
        await Promise.all(Object.keys(o).map(k => fsdb.collection('services').doc(k).set(o[k])));
        return;
      }
      if (key === 'banners' || key === 'gallery') {
        const raw = kind === 'remove' ? [] : jc(val) || [];
        const list = arr(raw), keep = new Set();
        await Promise.all(list.map((it, i) => { const id = String(it.id || 'i' + i); keep.add(id); return fsdb.collection(key).doc(id).set(Object.assign({}, it, { id, order: i })); }));
        const snap = await fsdb.collection(key).get();
        await Promise.all(snap.docs.filter(d => !keep.has(d.id)).map(d => d.ref.delete()));
        return;
      }
      if (kind === 'remove') return await fsdb.collection('settings').doc(key).delete();
      return await fsdb.collection('settings').doc(key).set({ v: jc(val), updatedAt: Date.now() });
    }
    if (seg[0] === 'lockedSlots' && seg.length === 3) {
      const id = seg[1] + '__' + seg[2];
      if (kind === 'remove') return await fsdb.collection('lockedSlots').doc(id).delete();
      const full = !!(val && val.fullDay === true);
      const slots = Array.isArray(val) ? val : val && !full ? Object.values(val) : [];
      return await fsdb.collection('lockedSlots').doc(id).set({ category: seg[1], dateKey: seg[2], fullDay: full, slots: jc(slots) });
    }
    if ((seg[0] === 'reviews' || seg[0] === 'bookings') && seg.length === 2) {
      const d = fsdb.collection(seg[0]).doc(seg[1]);
      if (kind === 'remove') return await d.delete();
      const snap = await db.ref(path).get();
      return await d.set(jc(snap.val()));
    }
  } catch (e) {
    console.warn('Salinan Firestore gagal (' + path + '):', e && e.message);
  }
}

/* ---------- Tulis + versi + log ---------- */
/* Semua tulisan API melalui fungsi ini: simpan versi lama (boleh dipulihkan), tulis, salin ke Firestore, log. */
async function writePath(path, value, meta) {
  if (!/^(settings\/[A-Za-z]+|lockedSlots\/[a-z]+\/[0-9-]+|reviews\/[A-Za-z0-9_-]+|bookings\/[A-Za-z0-9_-]+)$/.test(path)) {
    throw new ApiError(403, 'PATH_NOT_ALLOWED', `Laluan ${path} tidak boleh ditulis melalui API.`);
  }
  const ref = db.ref(path);
  const beforeSnap = await ref.get();
  const before = beforeSnap.exists() ? beforeSnap.val() : null;
  const vref = db.ref(`${ROOT}/versions`).push();
  const lref = db.ref(`${ROOT}/log`).push();
  const now = Date.now();
  await vref.set({
    ts: now, path, action: meta.action, before: before == null ? null : JSON.stringify(await dehydrate(before)),
    after: value == null ? null : JSON.stringify(await dehydrate(value)), by: meta.by, instruction: meta.instruction || '', logId: lref.key
  });
  if (value == null) await ref.remove(); else await ref.set(value);
  await mirror(path, value == null ? 'remove' : 'set', value);
  await lref.set({ ts: now, by: meta.by, action: meta.action, method: meta.method || '', route: meta.route || '', path, instruction: meta.instruction || '', versionId: vref.key, summary: meta.summary || '' });
  return { versionId: vref.key, logId: lref.key };
}

async function log(entry) {
  const r = db.ref(`${ROOT}/log`).push();
  await r.set(Object.assign({ ts: Date.now() }, entry));
  return r.key;
}

/* ---------- Kunci API ---------- */
async function findKey(token) {
  const hash = sha256(token);
  const idx = await db.ref(`${ROOT}/keyIndex/${hash}`).get();
  if (!idx.exists()) return null;
  const k = await db.ref(`${ROOT}/keys/${idx.val()}`).get();
  return k.exists() ? Object.assign({ id: idx.val() }, k.val()) : null;
}
async function createKey(token, label, by) {
  const hash = sha256(token);
  const id = 'k_' + hash.slice(0, 12);
  const rec = { label: String(label || 'Agent AI').slice(0, 60), hash, prefix: token.slice(0, 13), createdAt: Date.now(), createdBy: by, revokedAt: null, lastUsedAt: null };
  await db.ref().update({ [`${ROOT}/keys/${id}`]: rec, [`${ROOT}/keyIndex/${hash}`]: id });
  return Object.assign({ id }, rec);
}
async function listKeys() {
  const s = await db.ref(`${ROOT}/keys`).get();
  const v = s.val() || {};
  return Object.keys(v).map(id => ({ id, label: v[id].label, prefix: v[id].prefix, createdAt: v[id].createdAt, createdBy: v[id].createdBy, revokedAt: v[id].revokedAt || null, lastUsedAt: v[id].lastUsedAt || null })).sort((a, b) => b.createdAt - a.createdAt);
}
async function revokeKey(id, by) {
  const r = db.ref(`${ROOT}/keys/${id}`);
  const s = await r.get();
  if (!s.exists()) throw new ApiError(404, 'KEY_NOT_FOUND', `Kunci ${id} tidak dijumpai.`);
  if (s.val().revokedAt) return Object.assign({ id }, s.val());
  await r.update({ revokedAt: Date.now(), revokedBy: by });
  await db.ref(`${ROOT}/keyIndex/${s.val().hash}`).remove();
  return Object.assign({ id }, s.val(), { revokedAt: Date.now() });
}
function touchKey(id) { return db.ref(`${ROOT}/keys/${id}/lastUsedAt`).set(Date.now()).catch(() => {}); }

/* ---------- Had permintaan (per minit & per hari) ---------- */
async function rateLimit(bucket, perMinute, perDay) {
  const { minute, date } = myNow();
  const r = db.ref(`${ROOT}/rate/${bucket}`);
  let blocked = null;
  const res = await r.transaction(cur => {
    const c = cur || {};
    if (c.m !== minute) { c.m = minute; c.n = 0; }
    if (c.d !== date) { c.d = date; c.dn = 0; }
    if (c.n >= perMinute) { blocked = 'minute'; return; }
    if (c.dn >= perDay) { blocked = 'day'; return; }
    c.n++; c.dn++;
    return c;
  });
  if (!res.committed) {
    if (blocked === 'day') throw new ApiError(429, 'RATE_LIMITED', `Had harian ${perDay} permintaan dicapai. Cuba esok (ikut waktu Malaysia).`, { retryAfterSeconds: 3600 });
    throw new ApiError(429, 'RATE_LIMITED', `Terlalu banyak permintaan: had ${perMinute} seminit. Tunggu sebentar.`, { retryAfterSeconds: 60 - new Date().getSeconds() });
  }
  return res.snapshot.val();
}

module.exports = { admin, db, fsdb, ROOT, dehydrate, rehydrate, getBlob, putBlob, mirror, writePath, log, findKey, createKey, listKeys, revokeKey, touchKey, rateLimit };
