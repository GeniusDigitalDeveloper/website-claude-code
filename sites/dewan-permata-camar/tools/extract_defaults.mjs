// Salin kandungan lalai (DEF, TEXTS, CATS, HOL_TYPES, ikon) dari public/index.html ke functions/defaults.json.
// API Agent guna fail ini supaya nilai yang dibaca sama dengan apa yang laman awam paparkan
// bila sesuatu kunci belum ada dalam database. Jalankan semula setiap kali kandungan lalai dalam index.html diubah.
// Guna: node tools/extract_defaults.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'public', 'index.html'), 'utf8');

function slice(start, end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error(`Tidak jumpa blok ${start} .. ${end}`);
  return html.slice(a, b);
}

const code = [
  slice('const DEF = {', 'const MONTHS_SHORT'),
  slice('const HOL_TYPES', '\n'),
  slice('const TEXTS = [', 'const TEXT_DEF'),
  'out = { DEF, FALLBACK_BANNERS, CATS, HOL_TYPES, TEXTS };'
].join('\n');

const ctx = { out: null };
vm.runInNewContext(code, ctx);
const { DEF, CATS, HOL_TYPES, TEXTS } = ctx.out;

const icons = [...html.matchAll(/<symbol id="i-([a-z0-9-]+)"/g)].map(m => m[1]);
const sections = [...html.matchAll(/<section[^>]*\sid="([a-z0-9-]+)"/g)].map(m => m[1]);

const texts = [];
TEXTS.forEach(([group, list]) => list.forEach(([key, value, label]) => texts.push({ key, group, label, default: value })));

const out = {
  generatedFrom: 'public/index.html',
  generatedAt: new Date().toISOString(),
  DEF: JSON.parse(JSON.stringify(DEF)),
  CATS: JSON.parse(JSON.stringify(CATS)),
  HOL_TYPES: JSON.parse(JSON.stringify(HOL_TYPES)),
  texts,
  icons,
  sections: [...new Set(['hero', 'intro', ...sections, 'cta-band', 'hubungi'])]
};
writeFileSync(join(root, 'functions', 'defaults.json'), JSON.stringify(out, null, 1) + '\n');
console.log('defaults.json:', Object.keys(out.DEF).length, 'kunci DEF,', texts.length, 'teks,', icons.length, 'ikon,', out.sections.length, 'bahagian');
