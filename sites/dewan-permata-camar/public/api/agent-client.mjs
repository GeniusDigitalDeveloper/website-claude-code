#!/usr/bin/env node
// Klien API Agent: Dewan Permata Camar (mod Firebase percuma). Node 18+ tanpa pakej tambahan.
// Panduan penuh: https://dewancamar.com/api/agent.json
//
// API key dibaca dari env (JANGAN tulis dalam fail ini):  DPC_AGENT_KEY=dpc_live_...
// Key dijana oleh pemilik di Panel Admin > API Agent > Jana API Key Baharu.
//
// Setiap perubahan melalui klien ini automatik: (1) baca nilai lama, (2) simpan versi di _agentApi/versions,
// (3) tulis, (4) rekod di _agentApi/log bersama arahan pemilik. Arahan (instruction) wajib, 5-500 aksara.
//
// CLI (semua output JSON):
//   node agent-client.mjs get <laluan> [--shallow]
//   node agent-client.mjs patch <laluan> '<json>' "<arahan>"
//   node agent-client.mjs put <laluan> '<json>' "<arahan>"
//   node agent-client.mjs delete <laluan> "<arahan>"
//   node agent-client.mjs list-add <kunci> '<item json>' "<arahan>" [kedudukan]
//   node agent-client.mjs list-update <kunci> <index> '<json medan>' "<arahan>"
//   node agent-client.mjs list-remove <kunci> <index> "<arahan>"
//   node agent-client.mjs list-move <kunci> <dari> <ke> "<arahan>"
//   node agent-client.mjs lock <kategori> <YYYY-MM-DD> full|'["slot",...]' "<arahan>"
//   node agent-client.mjs unlock <kategori> <YYYY-MM-DD> "<arahan>"
//   node agent-client.mjs locks
//   node agent-client.mjs booking-status <id> "<status>" "<arahan>"
//   node agent-client.mjs propose-rules '<json cadangan>' "<arahan>"
//   node agent-client.mjs log [bilangan]
//   node agent-client.mjs versions [bilangan]
//   node agent-client.mjs restore <versionId> "<arahan>"
//   node agent-client.mjs rules

export const DB = 'https://dewan-camar-default-rtdb.asia-southeast1.firebasedatabase.app';
const GUIDE_URL = 'https://dewancamar.com/api/agent.json';
const AGENT_EMAIL = 'agent-ai@dewancamar.com'; // bukan rahsia; API key sahaja yang rahsia
const WEB_KEY = 'AIzaSyAFLnoZCJ1VbjuPRLy0c4TvUMQHr4JsNaQ'; // kunci web awam Firebase (sudah ada dalam laman)
const CATS = ['perkahwinan', 'badminton', 'seminar', 'graduasi'];
const BOOKING_STATUS = ['Permohonan baharu - menunggu pengesahan admin', 'Disahkan', 'Selesai', 'Dibatalkan'];
const ID_PREFIX = { banners: 'ban-', gallery: 'gal-', documents: 'doc-', videos: 'vid-' };
const WRITABLE = /^(settings\/[A-Za-z]+(\/.*)?|lockedSlots\/[a-z]+\/20\d{2}-\d{1,2}-\d{1,2}|reviews\/[A-Za-z0-9_-]+(\/[a-z]+)?|bookings\/[A-Za-z0-9_-]+(\/[a-z]+)?)$/;

export class AgentError extends Error { constructor(code, message, extra = {}) { super(message); this.code = code; Object.assign(this, extra); } }

export class Agent {
  constructor({ email = process.env.DPC_AGENT_EMAIL || AGENT_EMAIL, key = process.env.DPC_AGENT_KEY, by = 'agent' } = {}) {
    if (!key) throw new AgentError('NO_CREDENTIALS', 'Tetapkan DPC_AGENT_KEY (API key dari Panel Admin > API Agent) dalam env.');
    this.email = email; this.key = key; this.by = by; this.tok = null; this.refresh = null; this.exp = 0;
  }
  async login() {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${WEB_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: this.email, password: this.key, returnSecureToken: true }) });
    const j = await r.json();
    if (!j.idToken) throw new AgentError('INVALID_API_KEY', 'Log masuk agent gagal: ' + (j.error && j.error.message || r.status) + '. API key salah, dibatalkan, atau akaun agent disable.');
    this.tok = j.idToken; this.refresh = j.refreshToken; this.exp = Date.now() + (Number(j.expiresIn) - 120) * 1000;
  }
  async token() {
    if (this.tok && Date.now() < this.exp) return this.tok;
    if (this.refresh) {
      const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${WEB_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(this.refresh) });
      const j = await r.json();
      if (j.id_token) { this.tok = j.id_token; this.refresh = j.refresh_token; this.exp = Date.now() + (Number(j.expires_in) - 120) * 1000; return this.tok; }
    }
    await this.login(); return this.tok;
  }
  async raw(method, path, body, query = '') {
    const url = `${DB}/${path}.json?auth=${await this.token()}${query}`;
    const r = await fetch(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { j = t; }
    if (!r.ok) throw new AgentError(r.status === 401 ? 'PERMISSION_DENIED' : 'HTTP_' + r.status, `${method} ${path}: ${(j && j.error) || t}`, { status: r.status });
    return j;
  }
  get(path, { shallow = false } = {}) { return this.raw('GET', path, undefined, shallow ? '&shallow=true' : ''); }

  /* Perubahan dengan versi + log. */
  async change(method, path, body, instruction, action = method.toLowerCase(), meta = {}) {
    need(instruction, path);
    if (!WRITABLE.test(path)) throw new AgentError('PATH_NOT_ALLOWED', `Laluan ${path} tidak dibenarkan untuk diubah.`);
    if (body !== undefined) checkSize(body);
    const before = await this.get(path);
    let after = method === 'DELETE' ? null : method === 'PATCH' ? Object.assign({}, isObj(before) ? before : {}, body) : body;
    const v = await this.raw('POST', '_agentApi/versions', { ts: { '.sv': 'timestamp' }, path, before: before == null ? null : JSON.stringify(before), after: after == null ? null : JSON.stringify(after), instruction, by: this.by, action, ...meta });
    const res = await this.raw(method, path, method === 'DELETE' ? undefined : body);
    const l = await this.raw('POST', '_agentApi/log', { ts: { '.sv': 'timestamp' }, by: this.by, action, path, instruction, versionId: v.name, ...(meta.summary ? { summary: meta.summary } : {}) });
    return { ok: true, action, path, versionId: v.name, logId: l.name, result: res };
  }
  patch(path, body, instruction) { return this.change('PATCH', path, body, instruction, 'update'); }
  put(path, body, instruction) { return this.change('PUT', path, body, instruction, 'set'); }
  del(path, instruction) { return this.change('DELETE', path, undefined, instruction, 'delete'); }

  /* Senarai (faq, features, packages, banners, gallery, holidays, documents, videos).
     Jika senarai belum ada dalam database, laman memaparkan senarai lalai: klien mengambil lalai itu dari panduan
     supaya menambah/mengubah satu item tidak menghilangkan item lalai yang lain. */
  async defaults(key) {
    if (!this._guide) { const r = await fetch(GUIDE_URL); if (!r.ok) throw new AgentError('GUIDE_UNAVAILABLE', 'Tidak dapat membaca panduan ' + GUIDE_URL); this._guide = await r.json(); }
    const c = this._guide.content && this._guide.content[key];
    if (!c) throw new AgentError('UNKNOWN_CONTENT_KEY', `Kandungan "${key}" tidak wujud. Senarai: ${Object.keys(this._guide.content || {}).join(', ')}`);
    return Array.isArray(c.defaultWhenEmpty) ? JSON.parse(JSON.stringify(c.defaultWhenEmpty)) : [];
  }
  async list(key) { const v = await this.get('settings/' + key); return Array.isArray(v) ? v.filter(x => x != null) : isObj(v) ? Object.values(v) : []; }
  async listOrDefault(key) { const cur = await this.list(key); return cur.length ? { list: cur, fromDefault: false } : { list: await this.defaults(key), fromDefault: true }; }
  async listAdd(key, item, instruction, position = null) {
    need(instruction, key);
    const { list: cur, fromDefault } = await this.listOrDefault(key);
    const it = Object.assign({}, item);
    if (ID_PREFIX[key] && !it.id) it.id = ID_PREFIX[key] + Date.now();
    if (key === 'packages' && it.id == null) it.id = Math.max(0, ...cur.map(p => Number(p.id) || 0)) + 1;
    const pos = position == null ? cur.length : Math.max(0, Math.min(cur.length, Number(position)));
    if (fromDefault || pos !== cur.length) { const next = cur.slice(); next.splice(pos, 0, it); const r = await this.change('PUT', 'settings/' + key, next, instruction, 'add-item', { summary: `tambah item ke ${key} (kedudukan ${pos})` }); return Object.assign(r, { index: pos }); }
    const r = await this.change('PUT', `settings/${key}/${cur.length}`, it, instruction, 'add-item', { summary: `tambah item ke ${key}` });
    return Object.assign(r, { index: cur.length });
  }
  async listUpdate(key, index, patch, instruction) {
    need(instruction, key);
    const { list: cur, fromDefault } = await this.listOrDefault(key);
    if (index < 0 || index >= cur.length) throw new AgentError('ITEM_NOT_FOUND', `Item ${index} tiada dalam settings/${key} (jumlah ${cur.length}).`);
    if (fromDefault) { const next = cur.slice(); next[index] = Object.assign({}, next[index], patch); return this.change('PUT', 'settings/' + key, next, instruction, 'update-item', { summary: `ubah item ${index} ${key}` }); }
    return this.change('PATCH', `settings/${key}/${index}`, patch, instruction, 'update-item');
  }
  async listRemove(key, index, instruction) {
    need(instruction, key);
    const { list: cur } = await this.listOrDefault(key);
    if (index < 0 || index >= cur.length) throw new AgentError('ITEM_NOT_FOUND', `Item ${index} tiada dalam settings/${key}.`);
    const next = cur.filter((_, i) => i !== index);
    if (!next.length && (await this.defaults(key)).length) throw new AgentError('LAST_ITEM', `Tidak boleh padam item terakhir ${key}: laman akan kembali memaparkan senarai lalai. Tambah item lain dahulu.`);
    // Versi menyimpan item yang dipadam sahaja (bukan seluruh senarai) supaya kuota percuma tidak cepat habis.
    const gone = cur[index];
    const v = await this.raw('POST', '_agentApi/versions', { ts: { '.sv': 'timestamp' }, path: 'settings/' + key, kind: 'list-remove', index, before: JSON.stringify(gone), after: null, instruction, by: this.by, action: 'delete-item' });
    await this.raw(next.length ? 'PUT' : 'DELETE', 'settings/' + key, next.length ? next : undefined);
    const l = await this.raw('POST', '_agentApi/log', { ts: { '.sv': 'timestamp' }, by: this.by, action: 'delete-item', path: `settings/${key}/${index}`, instruction, versionId: v.name });
    return { ok: true, action: 'delete-item', path: 'settings/' + key, index, versionId: v.name, logId: l.name, deleted: summarize(gone) };
  }
  async listMove(key, from, to, instruction) {
    need(instruction, key);
    const { list: cur } = await this.listOrDefault(key);
    if (from < 0 || from >= cur.length || to < 0 || to >= cur.length) throw new AgentError('ITEM_NOT_FOUND', `Indeks tidak sah untuk settings/${key}.`);
    const order = cur.map((_, i) => i); const [m] = order.splice(from, 1); order.splice(to, 0, m);
    const v = await this.raw('POST', '_agentApi/versions', { ts: { '.sv': 'timestamp' }, path: 'settings/' + key, kind: 'list-reorder', order: JSON.stringify(order), before: null, after: null, instruction, by: this.by, action: 'reorder' });
    await this.raw('PUT', 'settings/' + key, order.map(i => cur[i]));
    const l = await this.raw('POST', '_agentApi/log', { ts: { '.sv': 'timestamp' }, by: this.by, action: 'reorder', path: 'settings/' + key, instruction, versionId: v.name, summary: `${from} -> ${to}` });
    return { ok: true, action: 'reorder', versionId: v.name, logId: l.name };
  }

  /* Kalendar: tarikh dalam YYYY-MM-DD biasa; ditukar ke dateKey laman (bulan bermula 0). */
  static dateKey(iso) {
    const m = String(iso).match(/^(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
    if (!m) throw new AgentError('INVALID_DATE', `Tarikh "${iso}" mesti YYYY-MM-DD.`);
    return `${Number(m[1])}-${Number(m[2]) - 1}-${Number(m[3])}`;
  }
  lock(cat, iso, slots, instruction) {
    if (!CATS.includes(cat)) throw new AgentError('INVALID_CATEGORY', `Kategori mesti: ${CATS.join(', ')}.`);
    const val = slots === 'full' || slots === true ? { fullDay: true } : Array.isArray(slots) && slots.length ? [...new Set(slots.map(String))] : null;
    if (!val) throw new AgentError('INVALID_SLOTS', 'Beri "full" atau senarai label slot tepat (lihat panduan: otherData.calendarLocks.categories).');
    return this.change('PUT', `lockedSlots/${cat}/${Agent.dateKey(iso)}`, val, instruction, 'lock', { summary: `${cat} ${iso}` });
  }
  unlock(cat, iso, instruction) {
    if (!CATS.includes(cat)) throw new AgentError('INVALID_CATEGORY', `Kategori mesti: ${CATS.join(', ')}.`);
    return this.change('DELETE', `lockedSlots/${cat}/${Agent.dateKey(iso)}`, undefined, instruction, 'unlock', { summary: `${cat} ${iso}` });
  }
  async locks() {
    const v = await this.get('lockedSlots') || {}; const out = [];
    for (const c of Object.keys(v)) for (const k of Object.keys(v[c] || {})) { const [y, m, d] = k.split('-').map(Number); out.push({ category: c, date: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, dateKey: k, value: v[c][k] }); }
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }

  /* Tempahan */
  bookingStatus(id, status, instruction) {
    if (!BOOKING_STATUS.includes(status)) throw new AgentError('INVALID_STATUS', `Status mesti salah satu: ${BOOKING_STATUS.join(' | ')}.`);
    return this.change('PATCH', `bookings/${id}`, { status }, instruction, 'update-booking', { summary: status });
  }

  /* Cadangan rules (hanya pemilik boleh lulus) */
  async proposeRules(p, instruction) {
    need(instruction, 'proposal');
    for (const f of ['target', 'title', 'reason', 'change']) if (!p[f]) throw new AgentError('MISSING_FIELD', `Cadangan perlu medan ${f}.`);
    const r = await this.raw('POST', '_agentApi/proposals', { target: p.target, title: String(p.title).slice(0, 120), reason: String(p.reason).slice(0, 3000), change: String(p.change).slice(0, 5000), proposedRules: String(p.proposedRules || '').slice(0, 60000), status: 'pending', createdAt: { '.sv': 'timestamp' }, by: this.by, instruction });
    await this.raw('POST', '_agentApi/log', { ts: { '.sv': 'timestamp' }, by: this.by, action: 'propose-rules', path: '_agentApi/proposals/' + r.name, instruction, summary: p.title });
    return { ok: true, id: r.name, status: 'pending', note: 'Menunggu kelulusan pemilik di Panel Admin > API Agent. Rules belum berubah.' };
  }
  rules() { return this.get('_agentApi/rules'); }

  /* Sejarah */
  async last(node, n = 30) { const v = await this.raw('GET', '_agentApi/' + node, undefined, `&orderBy=%22$key%22&limitToLast=${Number(n) || 30}`) || {}; return Object.keys(v).reverse().map(k => Object.assign({ id: k }, v[k])); }
  async restore(versionId, instruction) {
    need(instruction, 'restore');
    const v = await this.get('_agentApi/versions/' + versionId);
    if (!v) throw new AgentError('NOT_FOUND', `Versi ${versionId} tiada.`);
    if (v.kind === 'list-remove') {
      const cur = await this.list(v.path.split('/')[1]); const it = JSON.parse(v.before); cur.splice(Math.min(v.index, cur.length), 0, it);
      return this.change('PUT', v.path, cur, instruction, 'restore', { summary: 'pulih item dipadam dari versi ' + versionId });
    }
    if (v.kind === 'list-reorder') {
      const cur = await this.list(v.path.split('/')[1]); const order = JSON.parse(v.order); const back = new Array(cur.length);
      order.forEach((oldI, newI) => { back[oldI] = cur[newI]; });
      return this.change('PUT', v.path, back, instruction, 'restore', { summary: 'pulih susunan dari versi ' + versionId });
    }
    const val = v.before == null ? null : JSON.parse(v.before);
    return val == null ? this.change('DELETE', v.path, undefined, instruction, 'restore') : this.change('PUT', v.path, val, instruction, 'restore', { summary: 'pulih dari versi ' + versionId });
  }
}

function need(instruction, what) {
  const s = String(instruction || '').trim();
  if (s.length < 5 || s.length > 500) throw new AgentError('MISSING_INSTRUCTION', `Perubahan pada ${what} wajib ada arahan pemilik (5-500 aksara). Agent hanya membuat perubahan yang diarahkan.`);
}
function checkSize(v) { const n = JSON.stringify(v).length; if (n > 2_500_000) throw new AgentError('TOO_LARGE', `Data ${Math.round(n / 1024)} KB terlalu besar. Mampatkan gambar (maks ~900 KB setiap gambar) atau guna pautan https.`); }
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const summarize = v => JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'string' && x.startsWith('data:') ? `[gambar ${Math.round(x.length / 1024)} KB]` : x)));

/* ---------- CLI ---------- */
const isMain = process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href;
if (isMain) {
  const [cmd, ...a] = process.argv.slice(2); const J = s => { try { return JSON.parse(s); } catch { throw new AgentError('INVALID_JSON', 'JSON tidak sah: ' + s); } };
  const ag = (() => { try { return new Agent(); } catch (e) { console.log(JSON.stringify({ ok: false, error: { code: e.code, message: e.message } })); process.exit(1); } })();
  const run = {
    get: () => ag.get(a[0], { shallow: a.includes('--shallow') }), patch: () => ag.patch(a[0], J(a[1]), a[2]), put: () => ag.put(a[0], J(a[1]), a[2]), delete: () => ag.del(a[0], a[1]),
    'list-add': () => ag.listAdd(a[0], J(a[1]), a[2], a[3] == null ? null : Number(a[3])), 'list-update': () => ag.listUpdate(a[0], Number(a[1]), J(a[2]), a[3]), 'list-remove': () => ag.listRemove(a[0], Number(a[1]), a[2]), 'list-move': () => ag.listMove(a[0], Number(a[1]), Number(a[2]), a[3]),
    lock: () => ag.lock(a[0], a[1], a[2] === 'full' ? 'full' : J(a[2]), a[3]), unlock: () => ag.unlock(a[0], a[1], a[2]), locks: () => ag.locks(),
    'booking-status': () => ag.bookingStatus(a[0], a[1], a[2]), 'propose-rules': () => ag.proposeRules(J(a[0]), a[1]),
    log: () => ag.last('log', a[0]), versions: () => ag.last('versions', a[0]), restore: () => ag.restore(a[0], a[1]), rules: () => ag.rules()
  }[cmd];
  if (!run) { console.log(JSON.stringify({ ok: false, error: { code: 'UNKNOWN_COMMAND', message: 'Arahan tidak dikenali. Lihat komen di atas fail atau https://dewancamar.com/api/agent.json' } })); process.exit(1); }
  run().then(r => console.log(JSON.stringify(r, null, 1))).catch(e => { console.log(JSON.stringify({ ok: false, error: { code: e.code || 'ERROR', message: e.message } })); process.exit(1); });
}
