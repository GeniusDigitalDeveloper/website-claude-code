/* ══════════════════════════════════════════════════════════════
   IMPORT SLIP SEORANG PELAJAR (satu baris = satu subjek)
   Untuk: Slip Peperiksaan (markah + gred) dan Pelaporan PBD (TP, penyataan, ulasan, usaha murid)
   daripada gambar / PDF imbasan / PDF / Word / Excel.
   ══════════════════════════════════════════════════════════════ */
import type { FormatPerkiraan, Pelajar, Peringkat, Usaha } from "./types";
import { nomborTahap, normalNama, parseMarkah } from "./grading";
import type { Jadual } from "./import";

export interface BarisSlip {
  kod: string;
  markah: string;
  tp: string;
  usaha: string;
  penyataan: string;
  ulasan: string;
}

export interface DataSlip {
  nama: string;
  jantina: string;
  sekolah: string;
  tahap: string;
  kelas: string;
  tahun: string;
  ulasanGuruKelas: string;
  peringkat: Peringkat;
  baris: BarisSlip[];
}

/** Nama subjek yang mungkin muncul dalam slip → kod (paling spesifik dahulu). */
const KAMUS: [RegExp, string][] = [
  [/PENDIDIKAN\s+JASMANI|JASMANI\s+DAN|PEND\.?\s*KESIHATAN/, "PJK"],
  [/PENDIDIKAN\s+SENI(\s+VISUAL)?|SENI\s+VISUAL/, "PSV"],
  [/PENDIDIKAN\s+MUZIK|\bMUZIK\b/, "MUZ"],
  [/PENDIDIKAN\s+MORAL/, "MOR"],
  [/TASAW+UR\s+ISLAM/, "TSI"],
  [/PENDIDIKAN\s+ISLAM/, "PI"],
  [/BAHASA\s+MELAYU/, "BM"],
  [/BAHASA\s+INGGERIS/, "BI"],
  [/BAHASA\s+ARAB/, "BA"],
  [/REKA\s+BENTUK/, "RBT"],
  [/\bMATEMATIK(\s+TAMBAHAN)?\b/, "MT"],
  [/\bSEJARAH\b/, "SJ"],
  [/\bGEOGRAFI\b/, "GEO"],
  [/\bSAINS\b/, "SN"],
  [/\bTAHFIZ|HAFAZAN/, "THF"],
];

const USAHA_RE = /\b(SANGAT\s+TINGGI|TINGGI|SEDERHANA|RENDAH)\b/;
const usahaLabel = (s: string): Usaha | "" => {
  const m = s.toUpperCase().match(USAHA_RE)?.[1]?.replace(/\s+/g, " ");
  return m === "SANGAT TINGGI" ? "Sangat Tinggi" : m === "TINGGI" ? "Tinggi" : m === "SEDERHANA" ? "Sederhana" : m === "RENDAH" ? "Rendah" : "";
};

const tajukKes = (s: string) => s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase()).replace(/\bBin\b/g, "bin").replace(/\bBinti\b/g, "binti");

function cariSubjek(line: string, f: FormatPerkiraan): { kod: string; idx: number; len: number } | null {
  // Nama subjek dalam slip ditulis HURUF BESAR; ayat penyataan/ulasan (huruf kecil) diabaikan.
  // Hamparan (Excel) biasanya satu subjek setiap baris, jadi huruf kecil dibenarkan jika ia di awal baris.
  const u = line.toUpperCase();
  const sah = (idx: number, len: number) => {
    const asal = line.slice(idx, idx + len);
    return asal === asal.toUpperCase() || idx < 3;
  };
  for (const [re, kod] of KAMUS) {
    const m = u.match(re);
    if (m && m.index !== undefined && sah(m.index, m[0].length)) return { kod, idx: m.index, len: m[0].length };
  }
  for (const s of f.subjek) {
    const i = u.indexOf(s.nama.toUpperCase());
    if (i >= 0 && sah(i, s.nama.length)) return { kod: s.kod, idx: i, len: s.nama.length };
  }
  return null;
}

/** Cuba kenal pasti slip individu. Pulangkan null jika < 3 subjek dikesan. */
export function parseSlip(jadual: Jadual, f: FormatPerkiraan): DataSlip | null {
  const lines = jadual.map((r) => r.join("  ").replace(/\s+/g, " ").trim()).filter(Boolean);
  const semua = lines.join("\n");
  const U = semua.toUpperCase();

  const ambil = (re: RegExp) => U.match(re)?.[1]?.trim() ?? "";
  let nama = ambil(/NAMA(?:\s+MURID|\s+PELAJAR)?\s*[:\-]?\s*([A-Z@'./\- ]{6,}?)(?:\s{2,}|\n|ID PENGENALAN|NO\.?\s*K|KELAS|$)/);
  nama = nama.replace(/\s+(ID|NO|KELAS)$/, "").trim();
  const tahapRaw = ambil(/(?:TINGKATAN\s*\/\s*TAHUN|TAHUN\s*\/\s*TINGKATAN)\s*[:\-]?\s*([^\n]+)/);
  const kelasRaw = ambil(/\bKELAS\s*[:\-]?\s*([^\n]+)/);
  const sekolahRaw = ambil(/\bSEKOLAH\s*[:\-]?\s*((?:SEKOLAH\s+)?(?:KEBANGSAAN|MENENGAH|AGAMA|JENIS|SK|SMK)[^\n]*)/) || ambil(/\n(S(?:M)?K\s+[A-Z ]{4,})/);
  const jantina = /\bPEREMPUAN\b/.test(U) ? "Perempuan" : /\bLELAKI\b/.test(U) ? "Lelaki" : "";
  const tahun = ambil(/(?:AKHIR\s+TAHUN|AKADEMIK|SESI|TAHUN)\s+(20\d\d)/) || ambil(/\b(20\d\d)\b/);
  const ulasanGuruKelas = ambil(/ULASAN\s+GURU\s+KELAS\s*[:\-]?\s*([^\n]+)/);

  const menengah = /TINGKATAN|\bSMK\b|MENENGAH|FORM\s*\d/.test(U) || /^\d\s+[A-Z]/.test(kelasRaw);
  const n = nomborTahap(tahapRaw) ?? nomborTahap(kelasRaw);
  const tahap = n ? `${menengah ? "Tingkatan" : "Tahun"} ${n}` : "";
  // Kelas: "TAHUN LIMA (ASAH)" → ASAH ; "4 IBNU KHALDUN" → IBNU KHALDUN
  const kelas = (tahapRaw.match(/\(([^)]+)\)/)?.[1] ?? kelasRaw.replace(/^\d\s+/, "").replace(/^(TAHUN|TINGKATAN)\s+\S+\s*/, "")).trim();

  const baris: BarisSlip[] = [];
  let semasa: BarisSlip | null = null;
  for (const line of lines) {
    const s = cariSubjek(line, f);
    const selepas = s ? line.slice(s.idx + s.len) : line;
    const tp = selepas.toUpperCase().match(/\bTP\s*([1-6])\b/)?.[1] ?? "";
    // markah: nombor 0-100 yang berdiri sendiri (bukan sebahagian TP / tarikh / ID)
    const tanpaTP = selepas.replace(/\bTP\s*[1-6]\b/gi, " ").replace(/\d{5,}|\d+\/\d+\/\d+/g, " ");
    const nombor = [...tanpaTP.matchAll(/(?:^|\s)(\d{1,3}(?:\.\d+)?)(?=\s|$|[A-G][+-]?\b)/g)].map((m) => Number(m[1])).filter((x) => x <= 100);
    const usaha = usahaLabel(selepas);
    if (s) {
      const teks = selepas.replace(/\bTP\s*[1-6]\b/i, "").replace(USAHA_RE, "").replace(/(?:^|\s)\d{1,3}(?:\.\d+)?\s+[A-G][+-]?(?=\s|$)/, " ").trim();
      const ada = baris.find((b) => b.kod === s.kod);
      if (ada) {
        // Subjek sama muncul lagi (cth halaman PBD selepas slip peperiksaan): lengkapkan medan kosong
        semasa = ada;
        if (!ada.markah && nombor.length) ada.markah = String(nombor[0]);
        if (!ada.tp && tp) ada.tp = tp;
        if (!ada.usaha && usaha) ada.usaha = usaha;
        if (!ada.penyataan && teks.length > 25) ada.penyataan = teks;
        continue;
      }
      semasa = { kod: s.kod, markah: nombor.length ? String(nombor[0]) : "", tp, usaha, penyataan: teks.length > 25 ? teks : "", ulasan: "" };
      baris.push(semasa);
    } else if (semasa) {
      // baris sambungan (sel berbilang baris): isi medan yang belum ada
      if (!semasa.tp && tp) semasa.tp = tp;
      if (!semasa.markah && nombor.length && line.length < 25) semasa.markah = String(nombor[0]);
      if (!semasa.usaha && usaha) semasa.usaha = usaha;
    }
  }
  if (baris.length < 3) return null;
  return {
    nama: nama ? nama.toUpperCase() : "",
    jantina,
    sekolah: sekolahRaw ? tajukKes(sekolahRaw) : "",
    tahap,
    kelas: kelas ? kelas.toUpperCase() : "",
    tahun: tahun || String(new Date().getFullYear()),
    ulasanGuruKelas,
    peringkat: menengah ? "menengah" : "rendah",
    baris,
  };
}

/** Gabungkan data slip ke dalam rekod pelajar (baharu atau sedia ada, padan ikut nama). */
export function gabungSlip(d: DataSlip, penilaianId: string, sedia: Pelajar[], bulan?: number): { pelajar: Pelajar; baru: boolean } {
  const lama = sedia.find((p) => p.peringkat === d.peringkat && normalNama(p.nama) === normalNama(d.nama));
  const p: Pelajar = lama
    ? JSON.parse(JSON.stringify(lama))
    : { id: "", nama: d.nama.trim().toUpperCase(), peringkat: d.peringkat, tahap: d.tahap, kelas: d.kelas, keputusan: {} };
  const rt = (p.keputusan[d.tahun] ??= { penilaian: {} });
  rt.penilaian ??= {};
  if (d.tahap) rt.tahap = d.tahap;
  if (d.kelas) rt.kelas = d.kelas;
  if (d.sekolah) rt.sekolah = d.sekolah;
  if (d.ulasanGuruKelas) rt.ulasanGuruKelas = d.ulasanGuruKelas;
  const rp = (rt.penilaian[penilaianId] ??= { markah: {}, tp: {} });
  if (bulan) rp.bulan = bulan;
  rp.disimpan = Date.now();
  rp.markah ??= {};
  rp.tp ??= {};
  rt.pbd ??= {};
  rt.pbd.penyataan ??= {};
  rt.pbd.ulasan ??= {};
  rt.pbd.usaha ??= {};
  for (const b of d.baris) {
    const k = b.kod.trim().toUpperCase();
    if (!k) continue;
    const m = parseMarkah(b.markah);
    if (m !== null) rp.markah[k] = m;
    const tp = Number(b.tp.replace(/\D/g, ""));
    if (tp >= 1 && tp <= 6) rp.tp[k] = tp;
    if (b.penyataan.trim()) rt.pbd.penyataan[k] = b.penyataan.trim().slice(0, 1500);
    if (b.ulasan.trim()) rt.pbd.ulasan[k] = b.ulasan.trim().slice(0, 600);
    const u = usahaLabel(b.usaha);
    if (u) rt.pbd.usaha[k] = u;
  }
  const tahunTerkini = Object.keys(p.keputusan).sort().at(-1);
  if (!lama || d.tahun === tahunTerkini) {
    if (d.tahap) p.tahap = d.tahap;
    if (d.kelas) p.kelas = d.kelas;
    if (d.sekolah) p.sekolah = d.sekolah;
  }
  if (d.jantina === "Lelaki" || d.jantina === "Perempuan") p.jantina = d.jantina;
  return { pelajar: p, baru: !lama };
}
