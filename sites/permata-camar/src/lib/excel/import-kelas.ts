import * as XLSX from "xlsx";
import { parseNilai, parseTP, type NilaiKertas } from "../grading/kira";
import { normalNama } from "../nama";
import type { KertasDef, Markah, Pelajar } from "../types";
import type { HasilImportMarkah, MuridImport } from "./import";
import { H_TP, PENANDA } from "./template";
import { TK } from "./template-kelas";

type Grid = unknown[][];
const teks = (v: unknown) => String(v ?? "").trim();

export interface BukuDibaca {
  helaian: Record<string, Grid>;
  nama: string[];
  meta: Record<string, string> | null;
}

/** Baca semua helaian (xlsx/xls/csv/ods). */
export function bacaBuku(buf: ArrayBuffer): BukuDibaca {
  const wb = XLSX.read(buf, { type: "array" });
  const helaian: Record<string, Grid> = {};
  for (const n of wb.SheetNames) helaian[n] = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[n], { header: 1, raw: true, defval: null, blankrows: true });
  let meta: Record<string, string> | null = null;
  const m = helaian["_meta"];
  if (m && teks(m[0]?.[0]) === PENANDA) {
    meta = {};
    for (const r of m.slice(1)) if (r?.[0] != null) meta[teks(r[0])] = teks(r[1]);
  }
  return { helaian, nama: wb.SheetNames.filter((n) => n !== "_meta"), meta };
}

export interface MuridFail {
  baris: number; // nombor baris Excel
  indeks: number; // 0-based, sejajar dengan baris subjek
  idSistem: string;
  nama: string;
  noId: string;
  pelajarId: string | null; // sedia ada
  baru: boolean;
}

export interface BarisSubjek {
  indeks: number;
  barisExcel: number;
  kertas: NilaiKertas[];
  tp: number | null;
  ralat: string[];
}

export interface SubjekFail {
  subjekId: string;
  helaian: string;
  kertas: KertasDef[];
  baris: BarisSubjek[];
  ralat: string[];
}

export interface HasilKelas {
  kelasId: string;
  jenisId: string;
  murid: MuridFail[];
  subjek: SubjekFail[];
  ralatFail: string | null;
  amaran: string[];
}

export function importKelas(buku: BukuDibaca, pelajar: Pelajar[]): HasilKelas {
  const meta = buku.meta;
  const kosong = (ralatFail: string): HasilKelas => ({ kelasId: "", jenisId: "", murid: [], subjek: [], ralatFail, amaran: [] });
  if (!meta || meta.jenisTemplate !== "kelas") return kosong("Bukan Template Kelas.");
  const N = Number(meta.bilBaris) || 0;
  const gm = buku.helaian[TK.helaianMurid];
  if (!gm) return kosong(`Helaian "${TK.helaianMurid}" tiada dalam fail.`);

  const byId = new Map(pelajar.map((p) => [p.id, p]));
  const byNama = new Map<string, Pelajar[]>();
  for (const p of pelajar) byNama.set(normalNama(p.nama), [...(byNama.get(normalNama(p.nama)) ?? []), p]);
  const amaran: string[] = [];

  const murid: MuridFail[] = [];
  const dilihat = new Set<string>();
  for (let i = 0; i < N; i++) {
    const r = TK.muridMula - 1 + i;
    const row = gm[r] ?? [];
    const idSistem = teks(row[1]);
    const nama = teks(row[2]).replace(/\s+/g, " ").toUpperCase();
    const noId = teks(row[3]);
    if (!nama && !idSistem) continue;
    let p = idSistem ? byId.get(idSistem) ?? null : null;
    if (!p && nama) {
      const c = byNama.get(normalNama(nama)) ?? [];
      if (c.length === 1) p = c[0];
    }
    if (p && dilihat.has(p.id)) {
      amaran.push(`Murid ${p.nama} berulang (baris ${r + 1}) — baris kedua diabaikan.`);
      continue;
    }
    if (!p && !nama) continue;
    if (p) dilihat.add(p.id);
    else if (dilihat.has("BARU:" + normalNama(nama))) {
      amaran.push(`Nama ${nama} berulang (baris ${r + 1}) — baris kedua diabaikan.`);
      continue;
    } else dilihat.add("BARU:" + normalNama(nama));
    murid.push({ baris: r + 1, indeks: i, idSistem, nama: p?.nama ?? nama, noId, pelajarId: p?.id ?? null, baru: !p });
  }
  const muridIdx = new Map(murid.map((m) => [m.indeks, m]));

  const subjek: SubjekFail[] = [];
  const bil = Number(meta.bilSubjek) || 0;
  for (let s = 1; s <= bil; s++) {
    const def = meta[`subjek_${s}`];
    if (!def) continue;
    const [subjekId, helaian, kertasNama] = def.split("|");
    const g = buku.helaian[helaian];
    const ralat: string[] = [];
    if (!g) {
      subjek.push({ subjekId, helaian, kertas: [], baris: [], ralat: [`Helaian "${helaian}" telah dipadam atau dinamakan semula.`] });
      continue;
    }
    const H = (g[TK.subjekHeader - 1] ?? []).map(teks);
    const namaK = kertasNama ? kertasNama.split("~") : [];
    const cK = namaK.map((n) => H.indexOf(n));
    if (cK.some((c) => c < 0)) {
      subjek.push({ subjekId, helaian, kertas: [], baris: [], ralat: ["Tajuk lajur kertas telah diubah. Muat turun template baharu."] });
      continue;
    }
    const cTP = H.indexOf(H_TP);
    if (namaK.length === 0 && cTP < 0) {
      subjek.push({ subjekId, helaian, kertas: [], baris: [], ralat: ["Lajur TP tiada dalam helaian ini."] });
      continue;
    }
    const rp = g[TK.subjekPenuh - 1] ?? [];
    const penuh = cK.map((c) => Number(rp[c]));
    if (penuh.some((n) => !(n > 0))) ralat.push("Baris MARKAH PENUH ada nilai tidak sah (mesti nombor > 0).");
    const kertas = namaK.map((n, i) => ({ nama: n, markahPenuh: penuh[i] }));
    const baris: BarisSubjek[] = [];
    for (let i = 0; i < N; i++) {
      const r = TK.subjekMula - 1 + i;
      const row = g[r] ?? [];
      const ral: string[] = [];
      const k: NilaiKertas[] = cK.map((c, ki) => {
        const v = parseNilai(row[c]);
        if (v && typeof v === "object") {
          ral.push(`${namaK[ki]}: ${v.ralat}`);
          return null;
        }
        if (typeof v === "number" && penuh[ki] > 0 && (v < 0 || v > penuh[ki])) {
          ral.push(`${namaK[ki]}: ${v} di luar julat 0–${penuh[ki]}`);
          return null;
        }
        return v;
      });
      let tp: number | null = null;
      if (cTP >= 0) {
        const t = parseTP(row[cTP]);
        if (t && typeof t === "object") ral.push(t.ralat);
        else tp = t;
      }
      if (k.every((v) => v === null) && tp === null && ral.length === 0) continue;
      if (!muridIdx.has(i)) ral.push("Ada markah tetapi tiada nama murid dalam helaian Murid");
      baris.push({ indeks: i, barisExcel: r + 1, kertas: k, tp, ralat: ral });
    }
    subjek.push({ subjekId, helaian, kertas, baris, ralat });
  }
  return { kelasId: meta.kelasId, jenisId: meta.jenisId, murid, subjek, ralatFail: null, amaran };
}

/**
 * Semak sama ada markah penuh berubah sedangkan ada murid lain (tiada dalam kemas kini) yang sudah
 * mempunyai markah atas markah penuh lama. Pulangkan senarai nama yang bercanggah.
 */
export function konflikPenuh(doc: Markah | null | undefined, kertasBaru: KertasDef[], dikemas: Set<string>, pelajar: Pelajar[]): string[] {
  if (!doc) return [];
  const sama = doc.kertas.length === kertasBaru.length && doc.kertas.every((k, i) => k.markahPenuh === kertasBaru[i].markahPenuh);
  if (sama) return [];
  return Object.entries(doc.data)
    .filter(([pid, e]) => !dikemas.has(pid) && e.k.some((v) => v !== null))
    .map(([pid]) => pelajar.find((p) => p.id === pid)?.nama ?? pid);
}

export interface RingkasSubjek {
  subjekId: string;
  dikemas: number;
  ralat: number;
  disekat: string | null;
}

export interface RancanganSimpan {
  muridBaru: Pelajar[];
  markah: Markah[];
  ringkasan: RingkasSubjek[];
}

/** Bina dokumen yang akan disimpan (fungsi tulen — mudah diuji). */
export function rancangSimpan(
  h: HasilKelas,
  kelas: { id: string; sesi: string },
  pelajar: Pelajar[],
  markahSedia: Markah[],
  oleh: string,
  jana: () => string,
): RancanganSimpan {
  const muridBaru: Pelajar[] = [];
  const idIkutIndeks = new Map<number, string>();
  for (const m of h.murid) {
    if (m.pelajarId) idIkutIndeks.set(m.indeks, m.pelajarId);
    else {
      const p: Pelajar = { id: jana(), nama: m.nama, noId: m.noId, kelasId: kelas.id };
      muridBaru.push(p);
      idIkutIndeks.set(m.indeks, p.id);
    }
  }
  const semua = [...pelajar, ...muridBaru];
  const bySub = new Map(markahSedia.map((d) => [d.subjekId, d]));
  const markah: Markah[] = [];
  const ringkasan: RingkasSubjek[] = [];
  for (const s of h.subjek) {
    const sah = s.baris.filter((b) => b.ralat.length === 0 && idIkutIndeks.has(b.indeks));
    const r: RingkasSubjek = { subjekId: s.subjekId, dikemas: 0, ralat: s.baris.length - sah.length, disekat: null };
    if (s.ralat.length) {
      r.disekat = s.ralat.join(" ");
      ringkasan.push(r);
      continue;
    }
    if (sah.length === 0) {
      ringkasan.push(r);
      continue;
    }
    const doc = bySub.get(s.subjekId);
    const dikemas = new Set(sah.map((b) => idIkutIndeks.get(b.indeks)!));
    const konflik = konflikPenuh(doc, s.kertas, dikemas, semua);
    if (konflik.length) {
      r.disekat = `Markah penuh berubah tetapi ${konflik.length} murid lain sudah ada markah atas markah penuh lama (${konflik.slice(0, 3).join(", ")}${konflik.length > 3 ? ", ..." : ""}).`;
      ringkasan.push(r);
      continue;
    }
    const data = { ...(doc?.data ?? {}) };
    for (const b of sah) {
      const pid = idIkutIndeks.get(b.indeks)!;
      const lama = data[pid];
      data[pid] = { k: b.kertas, tp: b.tp ?? lama?.tp ?? null };
    }
    r.dikemas = sah.length;
    markah.push({
      id: `${kelas.id}__${h.jenisId}__${s.subjekId}`,
      kelasId: kelas.id,
      jenisId: h.jenisId,
      subjekId: s.subjekId,
      sesi: kelas.sesi,
      kertas: s.kertas,
      data,
      dikemaskini: new Date().toISOString(),
      oleh,
    });
    ringkasan.push(r);
  }
  return { muridBaru, markah, ringkasan };
}

/* ---------- Penyesuai: fail lain → bentuk HasilKelas (satu aliran simpan) ---------- */


/** Template satu subjek / fail Excel bebas (sudah dipadankan dengan murid sedia ada). */
export function dariMarkah(h: HasilImportMarkah, kelasId: string, jenisId: string, subjekId: string, namaKertas: string[]): HasilKelas {
  const murid: MuridFail[] = [];
  const baris: BarisSubjek[] = [];
  h.baris.forEach((b, i) => {
    if (b.pelajarId) murid.push({ baris: b.baris, indeks: i, idSistem: b.pelajarId, nama: b.nama, noId: b.noId, pelajarId: b.pelajarId, baru: false });
    const ralat = [...b.ralat];
    if (!b.pelajarId) ralat.push(b.nota ?? "Tiada murid sepadan dalam kelas ini");
    baris.push({ indeks: i, barisExcel: b.baris, kertas: b.kertas, tp: b.tp, ralat });
  });
  const kertas = namaKertas.map((n, i) => ({ nama: n, markahPenuh: h.markahPenuh[i] }));
  return { kelasId, jenisId, murid, subjek: [{ subjekId, helaian: "", kertas, baris, ralat: [] }], ralatFail: null, amaran: h.amaran };
}

/** Template senarai murid → murid baharu sahaja. */
export function dariMurid(m: MuridImport[], kelasId: string, pelajar: Pelajar[]): HasilKelas {
  const ada = new Set(pelajar.map((p) => normalNama(p.nama)));
  const amaran: string[] = [];
  const murid: MuridFail[] = [];
  m.forEach((x, i) => {
    if (x.ralat) return amaran.push(`Baris ${x.baris}: ${x.nama} — ${x.ralat}`);
    if (ada.has(normalNama(x.nama))) return amaran.push(`Baris ${x.baris}: ${x.nama} sudah ada dalam kelas (dilangkau)`);
    murid.push({ baris: x.baris, indeks: i, idSistem: "", nama: x.nama, noId: x.noId, pelajarId: null, baru: true });
  });
  return { kelasId, jenisId: "", murid, subjek: [], ralatFail: null, amaran };
}
