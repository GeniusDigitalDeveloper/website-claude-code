'use strict';
/* Terima gambar dalam pelbagai bentuk dan tukar ke format yang laman sedia ada guna:
   data URL JPEG/PNG yang dimampatkan (sama seperti Panel Admin), atau pautan https terus. */
const dns = require('node:dns').promises;
const net = require('node:net');
const sharp = require('sharp');
const { ApiError, isObj } = require('./util');

const MAX_INPUT = 15 * 1024 * 1024;      // 15 MB fail asal
const MAX_OUTPUT = 900 * 1024;           // ~900 KB selepas mampat (selamat untuk RTDB & salinan Firestore)

function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number);
    return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || p[0] >= 224;
  }
  const s = ip.toLowerCase();
  return s === '::1' || s === '::' || s.startsWith('fc') || s.startsWith('fd') || s.startsWith('fe80') || s.startsWith('::ffff:127.') || s.startsWith('::ffff:10.') || s.startsWith('::ffff:192.168.');
}

/* Muat turun dari URL awam sahaja (https), tolak alamat dalaman, had saiz & masa. */
async function fetchPublic(url, { maxBytes = MAX_INPUT, accept = /.*/ , field = 'fromUrl' } = {}) {
  let current = String(url || '');
  for (let hop = 0; hop < 4; hop++) {
    let u;
    try { u = new URL(current); } catch (e) { throw new ApiError(422, 'INVALID_URL', `Medan ${field}: URL tidak sah.`, { field }); }
    if (u.protocol !== 'https:') throw new ApiError(422, 'INVALID_URL', `Medan ${field}: hanya URL https:// diterima.`, { field });
    if (!/^[a-z0-9.-]+$/i.test(u.hostname)) throw new ApiError(422, 'INVALID_URL', `Medan ${field}: nama hos tidak sah.`, { field });
    const addrs = await dns.lookup(u.hostname, { all: true }).catch(() => []);
    if (!addrs.length) throw new ApiError(422, 'URL_UNREACHABLE', `Medan ${field}: hos ${u.hostname} tidak dijumpai.`, { field });
    if (addrs.some(a => privateIp(a.address))) throw new ApiError(422, 'URL_BLOCKED', `Medan ${field}: alamat dalaman/peribadi tidak dibenarkan.`, { field });
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 20000);
    let res;
    try {
      res = await fetch(u, { redirect: 'manual', signal: ctl.signal, headers: { 'User-Agent': 'DewanPermataCamar-AgentAPI/1.0' } });
    } catch (e) {
      clearTimeout(t);
      throw new ApiError(422, 'URL_UNREACHABLE', `Medan ${field}: gagal memuat turun (${e.name === 'AbortError' ? 'tamat masa 20s' : e.message}).`, { field });
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) { clearTimeout(t); current = new URL(res.headers.get('location'), u).toString(); continue; }
    if (!res.ok) { clearTimeout(t); throw new ApiError(422, 'URL_UNREACHABLE', `Medan ${field}: pelayan membalas HTTP ${res.status}.`, { field }); }
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!accept.test(type)) { clearTimeout(t); throw new ApiError(422, 'WRONG_FILE_TYPE', `Medan ${field}: jenis fail "${type || 'tidak diketahui'}" tidak diterima di sini.`, { field }); }
    const len = Number(res.headers.get('content-length') || 0);
    if (len > maxBytes) { clearTimeout(t); throw new ApiError(413, 'FILE_TOO_LARGE', `Medan ${field}: fail ${Math.round(len / 1048576)} MB melebihi had ${Math.round(maxBytes / 1048576)} MB.`, { field }); }
    const chunks = []; let size = 0;
    try {
      for await (const c of res.body) {
        size += c.length;
        if (size > maxBytes) throw new ApiError(413, 'FILE_TOO_LARGE', `Medan ${field}: fail melebihi had ${Math.round(maxBytes / 1048576)} MB.`, { field });
        chunks.push(c);
      }
    } finally { clearTimeout(t); }
    return { buf: Buffer.concat(chunks), type };
  }
  throw new ApiError(422, 'URL_UNREACHABLE', `Medan ${field}: terlalu banyak redirect.`, { field });
}

function decodeBase64(b64, field) {
  const s = String(b64 || '').replace(/^data:[^;,]+;base64,/, '').replace(/\s+/g, '');
  if (!s || !/^[A-Za-z0-9+/=_-]+$/.test(s)) throw new ApiError(422, 'INVALID_BASE64', `Medan ${field}: base64 tidak sah.`, { field });
  const buf = Buffer.from(s, 'base64');
  if (buf.length > MAX_INPUT) throw new ApiError(413, 'FILE_TOO_LARGE', `Medan ${field}: gambar melebihi 15 MB.`, { field });
  return buf;
}

/* Mampat gambar ikut cara Panel Admin: lebar/tinggi maks, JPEG (atau PNG untuk logo). */
async function compress(buf, { max = 1200, png = false, field = 'image' } = {}) {
  let img;
  try { img = sharp(buf, { failOn: 'error', limitInputPixels: 60e6 }).rotate(); await img.metadata(); } catch (e) {
    throw new ApiError(422, 'INVALID_IMAGE', `Medan ${field}: fail bukan gambar yang sah (${e.message}).`, { field });
  }
  const resized = () => sharp(buf).rotate().resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true });
  if (png) {
    let out = await resized().png({ compressionLevel: 9, palette: false }).toBuffer();
    if (out.length > MAX_OUTPUT) out = await resized().png({ compressionLevel: 9, palette: true, quality: 85 }).toBuffer();
    if (out.length > MAX_OUTPUT) throw new ApiError(413, 'IMAGE_TOO_LARGE', `Medan ${field}: logo masih besar selepas dimampat. Guna gambar lebih kecil.`, { field });
    return 'data:image/png;base64,' + out.toString('base64');
  }
  let q = 80, out;
  do { out = await resized().flatten({ background: '#ffffff' }).jpeg({ quality: q, mozjpeg: true }).toBuffer(); q -= 8; } while (out.length > MAX_OUTPUT && q > 40);
  if (out.length > MAX_OUTPUT) throw new ApiError(413, 'IMAGE_TOO_LARGE', `Medan ${field}: gambar masih besar selepas dimampat.`, { field });
  return 'data:image/jpeg;base64,' + out.toString('base64');
}

/* Bentuk input gambar yang diterima:
   - "https://..."                      -> disimpan sebagai pautan (seperti "letak pautan" dalam Panel Admin)
   - "/assets/nama.png"                 -> fail sedia ada di hosting laman
   - "data:image/...;base64,..."        -> dimampat & disimpan dalam database
   - { "fromUrl": "https://..." }       -> dimuat turun, dimampat & disimpan dalam database
   - { "base64": "...", "mimeType": "image/png" } -> dimampat & disimpan dalam database
   - "blob:<hash>"                      -> kekalkan gambar sedia ada (seperti yang dipulangkan GET)
   - "" atau null                       -> tiada gambar */
async function normalizeImage(input, spec, field, ctx) {
  const opts = { max: spec.max || 1200, png: !!spec.png, field };
  if (input == null || input === '') return '';
  if (typeof input === 'string') {
    const s = input.trim();
    if (s.startsWith('blob:')) return ctx.resolveBlob(s, field);
    if (s.startsWith('data:image/')) {
      /* Gambar yang sudah dimampat (cth sedia ada dalam database) dikekalkan tanpa mampat semula. */
      if (s.length <= 3000000 && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
      return compress(decodeBase64(s, field), opts);
    }
    if (/^https:\/\/[^\s"'<>]+$/i.test(s) && s.length <= 2000) return s;
    if (/^\/assets\/[A-Za-z0-9._-]+$/.test(s)) return s;
    throw new ApiError(422, 'INVALID_IMAGE', `Medan ${field}: gambar mesti URL https://, data URL, "blob:<hash>", { "fromUrl": ... } atau { "base64": ... }.`, { field });
  }
  if (isObj(input)) {
    if (input.fromUrl) { const { buf } = await fetchPublic(input.fromUrl, { accept: /^image\//, field: field + '.fromUrl' }); return compress(buf, opts); }
    if (input.base64) {
      if (input.mimeType && !/^image\//.test(input.mimeType)) throw new ApiError(422, 'WRONG_FILE_TYPE', `Medan ${field}.mimeType mesti image/*.`, { field });
      return compress(decodeBase64(input.base64, field + '.base64'), opts);
    }
  }
  throw new ApiError(422, 'INVALID_IMAGE', `Medan ${field}: bentuk gambar tidak dikenali.`, { field });
}

module.exports = { normalizeImage, fetchPublic, decodeBase64, compress };
