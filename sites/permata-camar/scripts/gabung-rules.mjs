#!/usr/bin/env node
/**
 * Gabung blok rules akademik ke dalam rules Firestore SEDIA ADA (apps lain tidak diusik).
 *   node scripts/gabung-rules.mjs <rules-sedia-ada.rules> > firestore.gabung.rules
 * - Jika blok "=== AKADEMIK MULA/TAMAT ===" sudah ada → diganti dengan versi terkini.
 * - Jika belum → disisip sebelum penutup blok `match /databases/{database}/documents`.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const MULA = "// === AKADEMIK MULA ===";
const TAMAT = "// === AKADEMIK TAMAT ===";
const sini = fileURLToPath(new URL("..", import.meta.url));

function blok(src) {
  const i = src.indexOf(MULA), j = src.indexOf(TAMAT);
  if (i < 0 || j < i) throw new Error("Penanda blok akademik tidak dijumpai");
  const awal = src.lastIndexOf("\n", i) + 1;
  return src.slice(awal, j + TAMAT.length);
}

function cariPenutup(src, mulaBlok) {
  let d = 0;
  for (let k = mulaBlok; k < src.length; k++) {
    // langkau komen & rentetan
    if (src.startsWith("//", k)) { k = src.indexOf("\n", k); if (k < 0) break; continue; }
    if (src.startsWith("/*", k)) { k = src.indexOf("*/", k + 2) + 1; continue; }
    const ch = src[k];
    if (ch === "'" || ch === '"') { const q = ch; k++; while (k < src.length && src[k] !== q) { if (src[k] === "\\") k++; k++; } continue; }
    if (ch === "{") d++;
    if (ch === "}") { d--; if (d === 0) return k; }
  }
  throw new Error("Penutup blok documents tidak dijumpai");
}

export function gabung(live, akademik) {
  const m = live.match(/match\s+\/databases\/\{[^}]+\}\/documents\s*\{/);
  if (!m) throw new Error("Blok `match /databases/{database}/documents` tidak dijumpai dalam rules sedia ada");
  const db = m[0].match(/\{([^}]+)\}/)[1];
  const b = blok(akademik);
  const bb = db === "database" ? b : b.replaceAll("$(database)", `$(${db})`);
  const i = live.indexOf(MULA), j = live.indexOf(TAMAT);
  if (i >= 0 && j > i) {
    const awal = live.lastIndexOf("\n", i) + 1;
    return live.slice(0, awal) + bb + live.slice(j + TAMAT.length);
  }
  const tutup = cariPenutup(live, m.index + m[0].length - 1);
  return live.slice(0, tutup).replace(/\s*$/, "\n\n") + bb + "\n  " + live.slice(tutup);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const live = readFileSync(process.argv[2], "utf8");
  const akademik = readFileSync(`${sini}/firestore.akademik.rules`, "utf8");
  process.stdout.write(gabung(live, akademik));
}
