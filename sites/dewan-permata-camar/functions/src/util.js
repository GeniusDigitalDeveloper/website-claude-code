'use strict';
const crypto = require('node:crypto');

class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
const randomKey = () => 'dpc_live_' + crypto.randomBytes(32).toString('base64url');
const randomId = (n = 10) => crypto.randomBytes(n).toString('base64url').replace(/[-_]/g, '').slice(0, n + 4);

const isObj = v => v != null && typeof v === 'object' && !Array.isArray(v);
const clone = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

/* Senarai RTDB disimpan sebagai tatasusunan, tetapi boleh pulang sebagai objek ({0:..,2:..}) jika ada lompang. */
const arr = v => (Array.isArray(v) ? v.filter(x => x != null) : isObj(v) ? Object.keys(v).sort((a, b) => Number(a) - Number(b)).map(k => v[k]).filter(x => x != null) : []);

/* Tarikh Malaysia (UTC+8) */
function myNow() {
  const d = new Date(Date.now() + 8 * 3600e3);
  return { iso: new Date().toISOString(), date: d.toISOString().slice(0, 10), minute: Math.floor(Date.now() / 60000) };
}

module.exports = { ApiError, sha256, randomKey, randomId, isObj, clone, arr, myNow };
