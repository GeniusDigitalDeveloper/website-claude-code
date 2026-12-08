/* Kenal pasti lajur (Nama / Kelas / markah subjek / TP subjek) daripada jadual import. */
import type { FormatPerkiraan, Pelajar, Peringkat } from "./types";
import { normalNama, parseMarkah, parseTP } from "./grading";
import type { Jadual } from "./import";

export type Peranan =
  | { jenis: "abai" }
  | { jenis: "nama" }
  | { jenis: "kelas" }
  | { jenis: "tahap" }
  | { jenis: "markah"; kod: string }
  | { jenis: "tp"; kod: string };

const ALIAS: [RegExp, string][] = [
  [/^(B\.?\s*M|BAHASA\s*MELAYU|B\.?\s*MELAYU|BM\s*(PEMAHAMAN|PENULISAN)?)$/, "BM"],
  [/^(B\.?\s*I|BAHASA\s*INGGERIS|B\.?\s*INGGERIS|ENGLISH|BI)$/, "BI"],
  [/^(MT|MATE?|MATEMATIK|MATHEMATICS|MATH|MM)$/, "MT"],
  [/^(SN|SAINS|SCIENCE|SC)$/, "SN"],
  [/^(PI|P\.?\s*ISLAM|PEND(IDIKAN|\.)?\s*ISLAM|PAI)$/, "PI"],
  [/^(BA|B\.?\s*ARAB|BAHASA\s*ARAB)$/, "BA"],
  [/^(SJ|SEJ|SEJARAH|HISTORY)$/, "SJ"],
  [/^(GEO|GEOGRAFI)$/, "GEO"],
  [/^(MOR|P\.?\s*MORAL|PEND(IDIKAN|\.)?\s*MORAL)$/, "MOR"],
  [/^(MUZ|MZ|P\.?\s*MUZIK|PEND(IDIKAN|\.)?\s*MUZIK|MUZIK)$/, "MUZ"],
  [/^(TSI|TASAWWUR(\s*ISLAM)?|TASAWUR(\s*ISLAM)?)$/, "TSI"],
  [/^(RBT|REKA\s*BENTUK(\s*DAN)?\s*TEKNOLOGI)$/, "RBT"],
  [/^(PJK|PJPK|PEND(IDIKAN|\.)?\s*JASMANI.*)$/, "PJK"],
  [/^(PSV|PSENI|SENI|PEND(IDIKAN|\.)?\s*SENI.*)$/, "PSV"],
  [/^(ASK|TMK|TEKNOLOGI\s*MAKLUMAT.*)$/, "TMK"],
  [/^(TAHFIZ|HAFAZAN|HIFZ|TASMIK)$/, "THF"],
  [/^(JAWI|J-QAF|JQAF)$/, "JWI"],
];

const ABAI = /^(BIL|NO|NO\.?|BILANGAN|#|GRED|GRADE|G|JUMLAH|JUM|PURATA|%|PERATUS|KEDUDUKAN|KDK|POS|GPS|GPMP|GP|CATATAN|STATUS|KEPUTUSAN|ANGKA\s*GILIRAN|NO\.?\s*KP|MYKID|IC|JANTINA|J)$/;

export function kenalSubjek(h: string, f: FormatPerkiraan): string | null {
  const s = h.toUpperCase().replace(/[()]/g, "").replace(/\s+/g, " ").trim();
  if (!s) return null;
  const tepat = f.subjek.find((x) => x.kod.toUpperCase() === s || x.nama.toUpperCase() === s);
  if (tepat) return tepat.kod;
  for (const [re, kod] of ALIAS) if (re.test(s)) return kod;
  return null;
}

export function kenalPeranan(h: string, f: FormatPerkiraan, contoh: string[]): Peranan {
  const s = h.toUpperCase().replace(/\s+/g, " ").trim();
  if (/NAMA|NAME|MURID|PELAJAR|STUDENT/.test(s)) return { jenis: "nama" };
  if (/^KELAS|CLASS/.test(s)) return { jenis: "kelas" };
  if (/^(TAHUN|TINGKATAN|TAHAP|FORM|DARJAH)$/.test(s)) return { jenis: "tahap" };
  if (ABAI.test(s)) return { jenis: "abai" };
  const tp = s.match(/^(TP|T\.P\.?|TAHAP\s*PENGUASAAN)\s*[-_:]?\s*(.+)$/) || s.match(/^(.+?)\s*[-_(]?\s*(TP)\)?$/);
  if (tp) {
    const sub = tp[1].startsWith("T") && tp[2] !== "TP" ? tp[2] : tp[1];
    const kod = kenalSubjek(sub, f) ?? sub.replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (kod) return { jenis: "tp", kod };
  }
  const kod = kenalSubjek(s, f);
  if (kod) return { jenis: "markah", kod };
  // Pengepala tidak dikenali tetapi data berangka → subjek baharu
  const angka = contoh.filter((c) => parseMarkah(c) !== null).length;
  if (s && angka >= Math.max(1, contoh.length * 0.5)) return { jenis: "markah", kod: s.replace(/[^A-Z0-9]/g, "").slice(0, 8) || "SUBJ" };
  return { jenis: "abai" };
}

/** Cari baris pengepala dalam 15 baris pertama (paling banyak pengepala dikenali). */
export function cariPengepala(j: Jadual, f: FormatPerkiraan): number {
  let terbaik = -1;
  let skor = 1;
  for (let i = 0; i < Math.min(15, j.length); i++) {
    const sk = j[i].reduce((n, c) => {
      const s = c.toUpperCase();
      if (/NAMA|NAME/.test(s)) return n + 3;
      if (kenalSubjek(c, f) || /^TP\b/.test(s) || /^KELAS/.test(s)) return n + 1;
      return n;
    }, 0);
    if (sk > skor) {
      skor = sk;
      terbaik = i;
    }
  }
  return terbaik;
}

export interface Pemetaan {
  pengepala: string[];
  peranan: Peranan[];
  baris: string[][];
}

export function petaAuto(j: Jadual, f: FormatPerkiraan): Pemetaan {
  const lebar = Math.max(...j.map((r) => r.length));
  const pad = (r: string[]) => [...r, ...Array(lebar - r.length).fill("")];
  const h = cariPengepala(j, f);
  if (h >= 0) {
    const pengepala = pad(j[h]);
    const baris = j.slice(h + 1).map(pad);
    const peranan = pengepala.map((p, c) => kenalPeranan(p, f, baris.slice(0, 8).map((r) => r[c])));
    if (!peranan.some((x) => x.jenis === "nama")) {
      const c = peranan.findIndex((x, i) => x.jenis === "abai" && baris.some((r) => /[A-Za-z]{3,}/.test(r[i])));
      if (c >= 0) peranan[c] = { jenis: "nama" };
    }
    return { pengepala, peranan, baris };
  }
  // Tiada pengepala (cth OCR): lajur teks pertama = nama, nombor seterusnya = subjek ikut susunan format
  const baris = j.map(pad);
  const pengepala = Array(lebar).fill("");
  const peranan: Peranan[] = [];
  let s = 0;
  for (let c = 0; c < lebar; c++) {
    const teks = baris.filter((r) => /[A-Za-z]{3,}/.test(r[c])).length;
    if (!peranan.some((x) => x.jenis === "nama") && teks >= baris.length * 0.5) peranan.push({ jenis: "nama" });
    else if (baris.some((r) => parseMarkah(r[c]) !== null)) {
      const kod = f.subjek[s++]?.kod ?? `S${s}`;
      peranan.push({ jenis: "markah", kod });
      pengepala[c] = kod;
    } else peranan.push({ jenis: "abai" });
  }
  return { pengepala, peranan, baris };
}

export interface PilihanImport {
  peringkat: Peringkat;
  tahap: string;
  kelas: string;
  tahun: string;
  penilaianId: string;
  markahPenuh?: number; // jika bukan 100: peratus = markah ÷ penuh × 100
  bulan?: number; // 1-12
}

/** Gabungkan baris import ke dalam senarai pelajar sedia ada (padan ikut nama + peringkat). */
export function gabungImport(peta: Pemetaan, pilih: PilihanImport, sedia: Pelajar[]) {
  const iNama = peta.peranan.findIndex((p) => p.jenis === "nama");
  const iKelas = peta.peranan.findIndex((p) => p.jenis === "kelas");
  const iTahap = peta.peranan.findIndex((p) => p.jenis === "tahap");
  const indeks = new Map(sedia.filter((p) => p.peringkat === pilih.peringkat).map((p) => [normalNama(p.nama), p]));
  const hasil: { pelajar: Pelajar; baru: boolean; bilMarkah: number; bilTP: number }[] = [];
  const dilihat = new Set<string>();
  for (const r of peta.baris) {
    const nama = (iNama >= 0 ? r[iNama] : "").replace(/\s+/g, " ").trim();
    if (!nama || !/[A-Za-z]{2,}/.test(nama)) continue;
    const kunci = normalNama(nama);
    if (dilihat.has(kunci)) continue;
    dilihat.add(kunci);
    const lama = indeks.get(kunci);
    const p: Pelajar = lama
      ? (JSON.parse(JSON.stringify(lama)) as Pelajar)
      : { id: "", nama: nama.toUpperCase(), peringkat: pilih.peringkat, tahap: pilih.tahap, kelas: pilih.kelas, keputusan: {} };
    const kelas = (iKelas >= 0 && r[iKelas]) || pilih.kelas || p.kelas;
    const tahapRaw = iTahap >= 0 ? r[iTahap] : "";
    const tahap = tahapRaw ? (/^\d$/.test(tahapRaw) ? `${pilih.peringkat === "menengah" ? "Tingkatan" : "Tahun"} ${tahapRaw}` : tahapRaw) : pilih.tahap;
    const rt = (p.keputusan[pilih.tahun] ??= { penilaian: {} });
    rt.tahap = tahap;
    rt.kelas = kelas;
    rt.penilaian ??= {};
    const rp = (rt.penilaian[pilih.penilaianId] ??= { markah: {}, tp: {} });
    if (pilih.bulan) rp.bulan = pilih.bulan;
    rp.disimpan = Date.now();
    rp.markah ??= {};
    rp.tp ??= {};
    let bilMarkah = 0;
    let bilTP = 0;
    peta.peranan.forEach((per, c) => {
      if (per.jenis === "markah") {
        const penuh = pilih.markahPenuh && pilih.markahPenuh !== 100 ? pilih.markahPenuh : 0;
        const v = r[c]?.trim() ?? "";
        const m = parseMarkah(penuh && /^\d+(\.\d+)?$/.test(v) ? `${v}/${penuh}` : v);
        if (m !== null) {
          rp.markah[per.kod] = m;
          bilMarkah++;
        }
      } else if (per.jenis === "tp") {
        const t = parseTP(r[c]);
        if (t !== null) {
          rp.tp[per.kod] = t;
          bilTP++;
        }
      }
    });
    const tahunTerkini = Object.keys(p.keputusan).sort().at(-1);
    if (!lama || pilih.tahun === tahunTerkini) {
      p.tahap = tahap;
      p.kelas = kelas;
    }
    hasil.push({ pelajar: p, baru: !lama, bilMarkah, bilTP });
  }
  return hasil;
}
