#!/usr/bin/env node
/**
 * Deploy blok rules akademik ke Firestore LIVE projek permata-camar — rules apps lain TIDAK diusik.
 *   node scripts/deploy-rules.cjs
 * 1. Ambil rules live semasa (sandaran disimpan dalam .deploy/).
 * 2. Gabung blok "=== AKADEMIK MULA/TAMAT ===" daripada firestore.akademik.rules.
 * 3. Semak: semua baris DI LUAR blok akademik mesti sama dengan live. Jika tidak → batal.
 * 4. Jika tiada perubahan → langkau. Jika ada → cipta ruleset baharu & aktifkan.
 * Guna log masuk Firebase CLI (firebase login). Tiada kunci/rahsia disimpan.
 */
const fs = require("node:fs");
const path = require("node:path");

const PROJEK = "permata-camar";
const akar = path.join(__dirname, "..");
const lib = path.join(akar, "node_modules/firebase-tools/lib/");
const { requireAuth } = require(lib + "requireAuth");
const { Client } = require(lib + "apiv2");
const auth = require(lib + "auth");

const luarBlok = (s) => s.replace(/[^\n]*\/\/ === AKADEMIK MULA ===[\s\S]*?\/\/ === AKADEMIK TAMAT ===/, "");

(async () => {
  const akaun = auth.getGlobalDefaultAccount();
  await requireAuth({ project: PROJEK, projectRoot: akar, nonInteractive: true, user: akaun && akaun.user, tokens: akaun && akaun.tokens });
  const api = new Client({ urlPrefix: "https://firebaserules.googleapis.com", auth: true });
  const rel = await api.get(`/v1/projects/${PROJEK}/releases/cloud.firestore`);
  const rs = await api.get(`/v1/${rel.body.rulesetName}`);
  const fail = rs.body.source.files;
  if (fail.length !== 1) throw new Error(`Rules live ada ${fail.length} fail — semak manual.`);
  const live = fail[0].content;

  const dir = path.join(akar, ".deploy");
  fs.mkdirSync(dir, { recursive: true });
  const cap = new Date().toISOString().replace(/[:.]/g, "-");
  fs.writeFileSync(path.join(dir, `live-${cap}.rules`), live);

  const { gabung } = await import(path.join(akar, "scripts/gabung-rules.mjs"));
  const baru = gabung(live, fs.readFileSync(path.join(akar, "firestore.akademik.rules"), "utf8"));
  if (luarBlok(baru) !== luarBlok(live)) throw new Error("BATAL: rules di luar blok akademik berubah. Tiada apa dideploy.");
  if (baru === live) return console.log("Rules: tiada perubahan pada blok akademik — langkau.");

  fs.writeFileSync(path.join(dir, `gabung-${cap}.rules`), baru);
  const cipta = await api.post(`/v1/projects/${PROJEK}/rulesets`, { source: { files: [{ name: fail[0].name, content: baru }] } });
  await api.patch(`/v1/projects/${PROJEK}/releases/cloud.firestore`, {
    release: { name: `projects/${PROJEK}/releases/cloud.firestore`, rulesetName: cipta.body.name },
  });
  console.log(`Rules: blok akademik dikemas kini (${cipta.body.name}). Rules apps lain tidak berubah.`);
})().catch((e) => {
  console.error("Deploy rules GAGAL:", e.message);
  process.exit(1);
});
