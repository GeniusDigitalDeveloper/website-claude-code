import * as XLSX from "xlsx";
import { parseNilai, parseTP, type NilaiKertas } from "../grading/kira";
import type { KertasDef, Pelajar } from "../types";
import { H_ID, H_NAMA, L_PENUH, PENANDA } from "./template";
import { normalNama } from "../nama";

export type Grid = unknown[][];

export interface FailDibaca {
  grid: Grid; // helaian utama
  meta: Record<string, string> | null; // null = bukan template sistem
  namaHelaian: string;
}

/** Baca .xlsx / .xls / .csv / .ods */
export function bacaFail(buf: ArrayBuffer): FailDibaca {
  const wb = XLSX.read(buf, { type: "array", cellDates: false });
  let meta: Record<string, string> | null = null;
  const m = wb.Sheets["_meta"];
  if (m) {
    const g = XLSX.utils.sheet_to_json<unknown[]>(m, { header: 1, raw: true, defval: null });
    if (String(g[0]?.[0] ?? "") === PENANDA) {
      meta = {};
      for (const row of g.slice(1)) if (row?.[0] != null) meta[String(row[0])] = String(row[1] ?? "");
    }
  }
  const nama = wb.SheetNames.find((n) => n !== "_meta" && wb.Sheets[n]) ?? wb.SheetNames[0];
  const grid = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[nama], { header: 1, raw: true, defval: null, blankrows: true });
  return { grid, meta, namaHelaian: nama };
}

export { normalNama };

const normalId = (s: unknown) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

const teks = (v: unknown) => String(v ?? "").trim();

function cariHeader(grid: Grid): number {
  for (let r = 0; r < Math.min(grid.length, 30); r++) {
    const row = grid[r] ?? [];
    if (row.some((c) => /^nama(\s|$)/i.test(teks(c)) || teks(c) === H_NAMA)) return r;
  }
  return -1;
}

/* ---------------- Padanan murid ---------------- */

export type CaraPadan = "ID" | "NO_ID" | "NAMA" | "MANUAL" | null;

export class Pemadan {
  private byId = new Map<string, Pelajar>();
  private byNoId = new Map<string, Pelajar>();
  private byNama = new Map<string, Pelajar[]>();
  constructor(pelajar: Pelajar[]) {
    for (const p of pelajar) {
      this.byId.set(p.id, p);
      if (normalId(p.noId)) this.byNoId.set(normalId(p.noId), p);
      const n = normalNama(p.nama);
      this.byNama.set(n, [...(this.byNama.get(n) ?? []), p]);
    }
  }
  padan(idSistem: unknown, noId: unknown, nama: unknown): { pelajar: Pelajar | null; cara: CaraPadan; nota?: string } {
    const id = teks(idSistem);
    if (id && this.byId.has(id)) return { pelajar: this.byId.get(id)!, cara: "ID" };
    const ni = normalId(noId);
    if (ni && this.byNoId.has(ni)) return { pelajar: this.byNoId.get(ni)!, cara: "NO_ID" };
    const calon = this.byNama.get(normalNama(nama)) ?? [];
    if (calon.length === 1) return { pelajar: calon[0], cara: "NAMA" };
    if (calon.length > 1) return { pelajar: null, cara: null, nota: "Nama sama untuk lebih seorang murid — pilih secara manual" };
    return { pelajar: null, cara: null, nota: "Tiada murid sepadan dalam kelas ini" };
  }
}

/* ---------------- Import markah ---------------- */

export interface BarisImport {
  baris: number; // nombor baris Excel (1-based)
  nama: string;
  noId: string;
  pelajarId: string | null;
  cara: CaraPadan;
  kertas: NilaiKertas[];
  tp: number | null;
  ralat: string[];
  nota?: string;
}

export interface HasilImportMarkah {
  baris: BarisImport[];
  markahPenuh: number[];
  amaran: string[];
  ralatFail: string | null;
  templateSistem: boolean;
}

export interface KonteksImport {
  kelasId: string;
  jenisId: string;
  subjekId: string;
  kertas: KertasDef[];
  tpManual: boolean;
  kategori?: "PEPERIKSAAN" | "PBD";
  pelajar: Pelajar[];
}

export function importMarkah(fail: FailDibaca, k: KonteksImport): HasilImportMarkah {
  const amaran: string[] = [];
  const kosong = (ralatFail: string): HasilImportMarkah => ({ baris: [], markahPenuh: [], amaran, ralatFail, templateSistem: !!fail.meta });

  if (fail.meta) {
    if (fail.meta.jenisTemplate !== "markah") return kosong("Fail ini bukan template markah (mungkin template senarai murid).");
    const salah: string[] = [];
    if (fail.meta.kelasId !== k.kelasId) salah.push("kelas");
    if (fail.meta.subjekId !== k.subjekId) salah.push("subjek");
    if (fail.meta.jenisId !== k.jenisId) salah.push("jenis penilaian");
    if (fail.meta.kategori && k.kategori && fail.meta.kategori !== k.kategori) salah.push("kategori (Peperiksaan/PBD)");
    if (salah.length) return kosong(`Template ini untuk ${salah.join(", ")} yang lain. Muat turun template yang betul untuk halaman ini.`);
  }

  const g = fail.grid;
  const hr = cariHeader(g);
  if (hr < 0) return kosong(`Tiada lajur "${H_NAMA}" dijumpai. Guna template daripada sistem atau pastikan ada lajur bertajuk "Nama".`);
  const H = (g[hr] ?? []).map(teks);

  const cNama = H.findIndex((h) => h === H_NAMA || /^nama(\s|$)/i.test(h));
  const cId = H.findIndex((h) => h === H_ID);
  const cNoId = H.findIndex((h) => h !== H_ID && /(no\.?\s*)?(id|ic|kp|mykid|daftar)/i.test(h) && !/nama/i.test(h));
  const cTP = H.findIndex((h) => /^tp(\s|\(|$)/i.test(h) && !/semakan/i.test(h));

  // Lajur kertas
  let cKertas: number[] = [];
  if (k.kertas.length === 0) {
    // PBD Menengah: TP sahaja
    if (cTP < 0) return kosong('Tiada lajur "TP" dalam fail. Untuk PBD Sekolah Menengah, fail mesti ada lajur TP (TP1–TP6).');
  } else if (fail.meta) {
    const nama = (fail.meta.namaKertas ?? "").split("|");
    cKertas = nama.map((n) => H.indexOf(n));
    if (cKertas.some((c) => c < 0)) return kosong("Tajuk lajur kertas telah diubah. Muat turun template baharu.");
  } else {
    cKertas = H.map((h, i) => ({ h, i }))
      .filter(({ h, i }) => i !== cNama && i !== cTP && /(kertas|markah|^k\s?\d|paper)/i.test(h) && !/(penuh|jumlah|peratus|gred|semakan)/i.test(h))
      .map(({ i }) => i);
    if (cKertas.length === 0) return kosong('Tiada lajur markah dijumpai. Tajuk lajur markah mesti mengandungi "Kertas" atau "Markah".');
  }
  if (cKertas.length !== k.kertas.length) {
    return kosong(`Fail ada ${cKertas.length} lajur kertas, tetapi subjek ini ditetapkan ${k.kertas.length} kertas. Ubah bilangan kertas di halaman markah atau guna template sistem.`);
  }
  if (k.tpManual && cTP < 0) amaran.push("Tiada lajur TP dalam fail — TP sedia ada tidak diubah.");

  // Markah penuh
  let mula = hr + 1;
  let markahPenuh = k.kertas.map((x) => x.markahPenuh);
  const rowP = g[hr + 1] ?? [];
  if (k.kertas.length === 0) {
    // tiada markah penuh untuk PBD Menengah
  } else if (rowP.some((c) => teks(c).toUpperCase().includes("PENUH") || teks(c) === L_PENUH)) {
    const mp = cKertas.map((c) => Number(rowP[c]));
    if (mp.some((n) => !(n > 0))) return kosong("Baris MARKAH PENUH mengandungi nilai tidak sah (mesti nombor > 0).");
    markahPenuh = mp;
    mula = hr + 2;
  } else {
    amaran.push(`Tiada baris "${L_PENUH}" — guna markah penuh sistem: ${markahPenuh.join(", ")}.`);
  }

  const pemadan = new Pemadan(k.pelajar);
  const baris: BarisImport[] = [];
  const digunakan = new Map<string, number>();
  for (let r = mula; r < g.length; r++) {
    const row = g[r] ?? [];
    const nama = teks(row[cNama]);
    const id = cId >= 0 ? row[cId] : null;
    const noId = cNoId >= 0 ? teks(row[cNoId]) : "";
    if (!nama && !teks(id) && !noId) continue;
    const ralat: string[] = [];
    const kertas: NilaiKertas[] = cKertas.map((c, i) => {
      const v = parseNilai(row[c]);
      if (v && typeof v === "object") {
        ralat.push(`${k.kertas[i].nama}: ${v.ralat}`);
        return null;
      }
      if (typeof v === "number" && (v < 0 || v > markahPenuh[i])) {
        ralat.push(`${k.kertas[i].nama}: ${v} di luar julat 0–${markahPenuh[i]}`);
        return null;
      }
      return v;
    });
    let tp: number | null = null;
    if (cTP >= 0) {
      const t = parseTP(row[cTP]);
      if (t && typeof t === "object") ralat.push(t.ralat);
      else tp = t;
    }
    const { pelajar, cara, nota } = pemadan.padan(id, noId, nama);
    if (pelajar) {
      if (digunakan.has(pelajar.id)) ralat.push(`Murid ini sudah ada di baris ${digunakan.get(pelajar.id)}`);
      else digunakan.set(pelajar.id, r + 1);
    }
    baris.push({ baris: r + 1, nama, noId, pelajarId: pelajar?.id ?? null, cara, kertas, tp, ralat, nota });
  }
  if (baris.length === 0) return kosong("Tiada baris murid dijumpai dalam fail.");
  const tiadaFail = k.pelajar.filter((p) => !digunakan.has(p.id));
  if (tiadaFail.length) amaran.push(`${tiadaFail.length} murid dalam kelas tiada dalam fail (markah mereka tidak diubah).`);
  return { baris, markahPenuh, amaran, ralatFail: null, templateSistem: !!fail.meta };
}

/* ---------------- Import senarai murid ---------------- */

export interface MuridImport {
  baris: number;
  nama: string;
  noId: string;
  ralat?: string;
}

export function importMurid(fail: FailDibaca): { murid: MuridImport[]; ralatFail: string | null } {
  if (fail.meta && fail.meta.jenisTemplate !== "murid") return { murid: [], ralatFail: "Fail ini bukan template senarai murid." };
  const g = fail.grid;
  const hr = cariHeader(g);
  if (hr < 0) return { murid: [], ralatFail: 'Tiada lajur "Nama" dijumpai.' };
  const H = (g[hr] ?? []).map(teks);
  const cNama = H.findIndex((h) => h === H_NAMA || /^nama(\s|$)/i.test(h));
  const cNoId = H.findIndex((h) => /(no\.?\s*)?(id|ic|kp|mykid|daftar)/i.test(h) && !/nama/i.test(h));
  const murid: MuridImport[] = [];
  const seen = new Set<string>();
  for (let r = hr + 1; r < g.length; r++) {
    const row = g[r] ?? [];
    const nama = teks(row[cNama]).replace(/\s+/g, " ").toUpperCase();
    if (!nama) continue;
    const noId = cNoId >= 0 ? teks(row[cNoId]) : "";
    const key = normalNama(nama) + "|" + normalId(noId);
    murid.push({ baris: r + 1, nama, noId, ralat: seen.has(key) ? "Berulang dalam fail" : undefined });
    seen.add(key);
  }
  return { murid, ralatFail: murid.length ? null : "Tiada nama murid dalam fail." };
}
