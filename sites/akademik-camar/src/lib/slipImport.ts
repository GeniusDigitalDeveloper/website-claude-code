/* ══════════════════════════════════════════════════════════════
   IMPORT SLIP SEORANG PELAJAR (satu baris = satu subjek)
   Untuk: Slip Peperiksaan (markah + gred) dan Pelaporan PBD (TP, penyataan, ulasan, usaha murid)
   daripada gambar / PDF imbasan / PDF / Word / Excel.
   ══════════════════════════════════════════════════════════════ */
import type { FormatPerkiraan, Pelajar, Peringkat, Usaha } from "./types";
import { gredUntuk, nomborTahap, normalNama, parseMarkah } from "./grading";
import { PENANDA_HALAMAN, type Jadual } from "./import";

export interface BarisSlip {
  kod: string;
  markah: string;
  tp: string;
  usaha: string;
  penyataan: string;
  ulasan: string;
  /** Gred yang tertulis pada slip (untuk semakan silang dengan format). */
  gredSlip?: string;
  /** Markah dikira semula daripada JUMLAH MARKAH / tidak sepadan gred slip — perlu semak. */
  nota?: string;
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
  /** 0-1: bahagian subjek yang berjaya dibaca (markah bagi slip peperiksaan, TP bagi PBD). */
  skor?: number;
  /** Semua markah slip peperiksaan (atau semua TP slip PBD) dibaca & sepadan gred — selamat disimpan terus. */
  lengkap?: boolean;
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
  const isi = lines.filter((l) => !l.includes(PENANDA_HALAMAN));
  const semua = isi.join("\n");
  const U = semua.toUpperCase();

  const ambil = (re: RegExp) => U.match(re)?.[1]?.trim() ?? "";
  // Beberapa bacaan OCR digabung: pilih nilai yang paling kerap (bacaan rosak biasanya berbeza-beza)
  const undiTeks = (re: RegExp, bersih: (x: string) => string = (x) => x.trim()) => {
    const c = new Map<string, number>();
    for (const m of U.matchAll(re)) {
      const v = bersih(m[1] ?? "");
      if (v) c.set(v, (c.get(v) ?? 0) + 1);
    }
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  };
  const nama = undiTeks(/NAMA(?:\s+MURID|\s+PELAJAR)?\s*[:\-]?\s*([A-Z@'./\- ]{6,}?)(?:\s{2,}|\n|ID PENGENALAN|NO\.?\s*K|KELAS|$)/g, (x) => x.replace(/\s+(ID|NO|KELAS)$/, "").replace(/\s+/g, " ").trim());
  const tahapRaw = ambil(/(?:TINGKATAN\s*\/\s*TAHUN|TAHUN\s*\/\s*TINGKATAN)\s*[:\-]?\s*([^\n]+)/);
  const kelasRaw =
    undiTeks(/(?:^|\n)\s*KELAS\s*[:\-]?\s*([^\n]+)/g, (k) => (/[A-Z]{3,}/.test(k) && !/^\d+\s*\/\s*\d+/.test(k) ? k.replace(/\s+/g, " ").trim() : "")) ||
    ([...U.matchAll(/\bKELAS\s*[:\-]?\s*([^\n]+)/g)].map((m) => m[1].trim()).find((k) => /[A-Z]{3,}/.test(k) && !/^\d+\s*\/\s*\d+/.test(k)) ?? "");
  const sekolahRaw = ambil(/\bSEKOLAH\s*[:\-]?\s*((?:SEKOLAH\s+)?(?:KEBANGSAAN|MENENGAH|AGAMA|JENIS|SK|SMK)[^\n]*)/) || ambil(/\n(S(?:M)?K\s+[A-Z ]{4,})/);
  const jantina = /\bPEREMPUAN\b/.test(U) ? "Perempuan" : /\bLELAKI\b/.test(U) ? "Lelaki" : "";
  const tahun = ambil(/(?:AKHIR\s+TAHUN|AKADEMIK|SESI|TAHUN)\s+(20\d\d)/) || ambil(/\b(20\d\d)\b/);
  const ulasanGuruKelas = (() => {
    // Ulasan boleh berbilang baris; ambil calon daripada setiap bacaan dan pilih yang paling "bersih"
    const calon: string[] = [];
    isi.forEach((l, i) => {
      const m = l.match(/ULASAN\s+GURU\s+KELAS\s*[:\-]?\s*(.*)$/i);
      if (!m) return;
      const bahagian = [m[1]];
      for (let j = i + 1; j < Math.min(isi.length, i + 4); j++) {
        const t = isi[j].trim();
        // sambungan ayat: kebanyakan huruf kecil, tiada label/nama pegawai
        if (!/[a-z]{3,}/.test(t) || /[A-Z]{4,}/.test(t) || t.includes(PENANDA_HALAMAN)) break;
        bahagian.push(t);
      }
      calon.push(bahagian.join(" ").replace(/\s+/g, " ").trim());
    });
    const bersih = (t: string) => {
      const w = t.split(" ").filter(Boolean);
      return w.filter((x) => /^[A-Za-z]{2,}[.,]?$/.test(x)).length - 2 * w.filter((x) => !/^[A-Za-z]+[.,]?$/.test(x)).length;
    };
    return calon.sort((a, b) => bersih(b) - bersih(a))[0] ?? "";
  })();

  const menengah = /TINGKATAN|\bSMK\b|MENENGAH|FORM\s*\d/.test(U) || /^\d\s+[A-Z]/.test(kelasRaw);
  const n = nomborTahap(tahapRaw) ?? nomborTahap(kelasRaw);
  const tahap = n ? `${menengah ? "Tingkatan" : "Tahun"} ${n}` : "";
  // Kelas: "TAHUN LIMA (ASAH)" → ASAH ; "4 IBNU KHALDUN" → IBNU KHALDUN
  const kelas = (tahapRaw.match(/\(([^)]+)\)/)?.[1] ?? kelasRaw.replace(/^\d\s+/, "").replace(/^(TAHUN|TINGKATAN)\s+\S+\s*/, "")).trim();

  const baris: BarisSlip[] = [];
  // Undian daripada beberapa bacaan OCR (mod/putaran berbeza) bagi markah & gred slip peperiksaan
  const undi = new Map<BarisSlip, { m: number[]; g: string[] }>();
  const tambahUndi = (b: BarisSlip, m?: number, g?: string) => {
    const u = undi.get(b) ?? { m: [], g: [] };
    if (m !== undefined) u.m.push(m);
    if (g) u.g.push(g);
    undi.set(b, u);
  };
  // Gred hanya diambil jika mengikut nombor ("75 A-") atau selepas satu token rosak ("n A-")
  const bacaGred = (t: string) => {
    const u = t.toUpperCase().replace(/[–—~]/g, "-").trim();
    return u.match(/(?:^|\s)\d{1,3}(?:\.\d+)?\s+([A-G][+-]?)(?=\s|$)/)?.[1] ?? u.match(/^\S{1,3}\s+([A-G][+-]?)(?=\s|$)/)?.[1] ?? "";
  };
  const subjekPeperiksaan = new Set<string>(); // subjek yang muncul dalam slip peperiksaan (sebelum RUMUSAN/JUMLAH)
  let lepasRumusan = false;
  let semasa: BarisSlip | null = null;
  for (const line of lines) {
    if (line.includes(PENANDA_HALAMAN)) {
      // bacaan / halaman baharu: slip peperiksaan bermula semula
      lepasRumusan = false;
      semasa = null;
      continue;
    }
    if (/JUMLAH\s+MARKAH|\bRUMUSAN\b|PELAPORAN|TAHAP\s+PENGUASAAN/i.test(line)) lepasRumusan = true;
    const s = cariSubjek(line, f);
    if (s && !lepasRumusan) subjekPeperiksaan.add(s.kod);
    const selepas = s ? line.slice(s.idx + s.len) : line;
    // TP: terima bacaan OCR lazim yang tersalah ("TPS"→TP5, "1P5"/"IP5"→TP5, "TPG"/"TPb"→TP6)
    const tpRaw = selepas.match(/\b[T1I][PF]\s?([1-6SsGb])\b/)?.[1] ?? "";
    const tp = ({ S: "5", s: "5", G: "6", b: "6" } as Record<string, string>)[tpRaw] ?? tpRaw;
    // markah: nombor 0-100 yang berdiri sendiri (bukan sebahagian TP / tarikh / ID)
    const tanpaTP = selepas.replace(/\b[T1I][PF]\s?[1-6SsGb]\b/g, " ").replace(/\d{5,}|\d+\/\d+\/\d+/g, " ");
    const semuaNombor = [...tanpaTP.matchAll(/(?:^|\s)(\d{1,3}(?:\.\d+)?)(?=\s|$|[A-G][+-]?\b)/g)].map((m) => Number(m[1])).filter((x) => x <= 100);
    // Selepas RUMUSAN / dalam laporan PBD: hanya nombor yang diikuti gred dikira markah (elak serpihan teks)
    const nombor = lepasRumusan ? [...tanpaTP.matchAll(/(?:^|\s)(\d{1,3}(?:\.\d+)?)\s+[A-G][+-]?(?=\s|$)/g)].map((m) => Number(m[1])).filter((x) => x <= 100) : semuaNombor;
    const usaha = usahaLabel(selepas);
    if (s) {
      const teks = selepas.replace(/\b[T1I][PF]\s?[1-6SsGb]\b/, "").replace(USAHA_RE, "").replace(/(?:^|\s)\d{1,3}(?:\.\d+)?\s+[A-G][+-]?(?=\s|$)/, " ").trim();
      const ada = baris.find((b) => b.kod === s.kod);
      if (ada) {
        // Subjek sama muncul lagi (cth halaman PBD selepas slip peperiksaan): lengkapkan medan kosong
        semasa = ada;
        if (!lepasRumusan) tambahUndi(ada, nombor[0], bacaGred(selepas));
        else if (!ada.markah && nombor.length) ada.markah = String(nombor[0]);
        if (!ada.tp && tp) ada.tp = tp;
        if (!ada.usaha && usaha) ada.usaha = usaha;
        if (!ada.penyataan && teks.length > 25) ada.penyataan = teks;
        continue;
      }
      semasa = { kod: s.kod, markah: lepasRumusan && nombor.length ? String(nombor[0]) : "", tp, usaha, penyataan: teks.length > 25 ? teks : "", ulasan: "" };
      baris.push(semasa);
      if (!lepasRumusan) tambahUndi(semasa, nombor[0], bacaGred(selepas));
    } else if (semasa) {
      // baris sambungan (sel berbilang baris): isi medan yang belum ada
      if (!semasa.tp && tp) semasa.tp = tp;
      // markah pada baris sendiri hanya jika baris itu nombor (± gred) sahaja — elak serpihan baris subjek lain
      if (nombor.length && /^\s*\d{1,3}(?:\.\d+)?(?:\s+[A-G][+-]?)?\s*$/i.test(line)) {
        if (!lepasRumusan) tambahUndi(semasa, nombor[0], bacaGred(line));
        else if (!semasa.markah) semasa.markah = String(nombor[0]);
      }
      if (!semasa.usaha && usaha) semasa.usaha = usaha;
    }
  }
  if (baris.length < 3) return null;
  // Keputusan undian: gred paling kerap (utamakan yang bertanda +/-), kemudian markah paling kerap yang sepadan gred
  const kerap = <T,>(x: T[]) => {
    const c = new Map<T, number>();
    for (const v of x) c.set(v, (c.get(v) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  for (const [b, u] of undi) {
    const g = kerap(u.g.filter((x) => /[+-]/.test(x))) ?? kerap(u.g);
    if (g) b.gredSlip = g;
    const sesuai = u.m.filter((m) => cocokGred(m, b.gredSlip, f) && gredUntuk(m, f));
    const m = kerap(sesuai) ?? kerap(u.m);
    if (m !== undefined && !b.markah) b.markah = String(m);
  }
  const semakJumlah = lengkapkanDenganFormat(baris, subjekPeperiksaan, U, f);
  const exam = baris.filter((b) => subjekPeperiksaan.has(b.kod));
  const ukur = exam.length ? exam : baris;
  const ok = ukur.filter((b) => (exam.length ? b.markah.trim() && !b.nota?.includes("tidak sepadan") : b.tp)).length;
  const skor = ok / ukur.length;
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
    skor,
    lengkap: !!nama && ukur.length >= 3 && ok === ukur.length && !ukur.some((b) => b.nota?.includes("tidak sepadan")) && semakJumlah !== "beza",
  };
}

/** Markah sepadan dengan gred tertulis pada slip? (huruf asas sahaja; gred tak dikenali → dianggap sepadan) */
function cocokGred(m: number, gred: string | undefined, f: FormatPerkiraan) {
  if (!gred) return true;
  const asas = (x: string) => x.replace(/[+-]/g, "");
  if (!f.gred.some((x) => asas(x.gred) === asas(gred))) return true;
  const g = gredUntuk(m, f)?.gred ?? "";
  // Tanda +/- yang dibaca dipercayai (OCR jarang menambah tanda, tetapi kerap tertinggal)
  if (/[+-]/.test(gred) && f.gred.some((x) => x.gred === gred)) return g === gred;
  return asas(g) === asas(gred);
}

/**
 * Guna format untuk lengkapkan / semak markah yang dibaca OCR:
 *  1. Markah yang tidak sepadan dengan gred tertulis pada slip (ikut jadual gred format) dianggap ragu.
 *  2. Jika tepat satu markah subjek peperiksaan hilang/ragu dan JUMLAH MARKAH (atau PURATA) dapat dibaca,
 *     markah itu = jumlah − markah subjek lain (mesti 0-100 dan sepadan gred slip jika ada).
 */
/** Kekeliruan digit lazim OCR (fon slip). */
const KELIRU: Record<string, string[]> = { "1": ["7", "4"], "7": ["1"], "3": ["8"], "8": ["3", "6", "0"], "5": ["6", "3"], "6": ["5", "8", "0"], "0": ["8", "6", "9"], "9": ["0", "8"], "4": ["1"] };

function lengkapkanDenganFormat(baris: BarisSlip[], peperiksaan: Set<string>, U: string, f: FormatPerkiraan): "sama" | "beza" | "tiada" {
  const exam = baris.filter((b) => peperiksaan.has(b.kod));
  if (!exam.length) return "tiada";
  const nilai = (b: BarisSlip) => {
    const m = parseMarkah(b.markah);
    return typeof m === "number" ? m : null;
  };
  const sepadan = (m: number, gred?: string) => cocokGred(m, gred, f);
  const jumlahBaca = Number(U.match(/JUMLAH\s+MARKAH\s*[:\-]?\s*(\d{2,4})\b/)?.[1] ?? NaN);
  const purata = Number(U.match(/\bPURATA\s*[:\-]?\s*(\d{1,3}[.,]\d{1,2})\b/)?.[1]?.replace(",", ".") ?? NaN);
  const jumlahSlip = [jumlahBaca, Math.round(purata * exam.length)].filter((j) => Number.isFinite(j) && j > 0);

  const ragu = () => exam.filter((b) => nilai(b) === null || !sepadan(nilai(b)!, b.gredSlip));
  /** Tepat satu markah hilang/ragu → kira daripada JUMLAH MARKAH / PURATA slip */
  const isiDariJumlah = () => {
    const r = ragu();
    if (r.length !== 1 || r[0].markah.trim().toUpperCase() === "TH") return false;
    const lain = exam.filter((b) => b !== r[0]).reduce((s, b) => s + (nilai(b) ?? 0), 0);
    const sah = jumlahSlip.map((j) => j - lain).find((x) => x >= 0 && x <= 100 && sepadan(x, r[0].gredSlip));
    if (sah === undefined) return false;
    r[0].nota = r[0].markah ? `Dibaca ${r[0].markah}, dikira semula ${sah} daripada jumlah markah slip — sila semak.` : `Markah ${sah} dikira daripada jumlah markah slip — sila semak.`;
    r[0].markah = String(sah);
    return true;
  };

  // 1) Jika hanya satu yang ragu, jumlah slip paling tepat
  if (!isiDariJumlah()) {
    // 2) Betulkan kekeliruan digit (75↔15, 81↔87 …) jika calon sepadan gred adalah unik
    for (const b of exam) {
      const m = nilai(b);
      if (m === null || sepadan(m, b.gredSlip)) continue;
      const t = String(m);
      const calon = new Set<number>();
      for (let i = 0; i < t.length; i++) for (const g of KELIRU[t[i]] ?? []) calon.add(Number(t.slice(0, i) + g + t.slice(i + 1)));
      const sah = [...calon].filter((x) => x <= 100 && sepadan(x, b.gredSlip) && gredUntuk(x, f));
      if (sah.length === 1 && t.length >= 2) {
        b.markah = String(sah[0]);
        b.nota = `Dibaca ${m}, dibetulkan ke ${sah[0]} ikut gred ${b.gredSlip} pada slip — sila semak.`;
      }
    }
    // 3) Selepas pembetulan, jika tinggal satu yang hilang → jumlah slip
    isiDariJumlah();
  }
  for (const b of ragu()) if (nilai(b) !== null) b.nota = `Markah ${b.markah} tidak sepadan gred ${b.gredSlip} pada slip — sila semak.`;

  // 3) Semak jumlah keseluruhan dengan JUMLAH MARKAH slip
  if (!jumlahSlip.length || exam.some((b) => nilai(b) === null)) return "tiada";
  const jum = exam.reduce((s, b) => s + (nilai(b) ?? 0), 0);
  if (jumlahSlip.some((j) => Math.abs(j - jum) < 0.6)) return "sama";
  for (const b of exam) if (b.nota && !b.nota.includes("jumlah")) b.nota += ` Jumlah ${jum} ≠ ${jumlahSlip[0]} pada slip.`;
  return "beza";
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
