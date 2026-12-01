import { Band, Kategori, Peringkat, SKALA_DEFAULT, Skala, SkalaId, TP_MENENGAH_DESKRIPTOR, peraturan } from "./skala";

/** Nilai satu kertas: nombor, "TH" (tidak hadir) atau null (belum diisi). */
export type NilaiKertas = number | "TH" | null;

export interface InputMarkah {
  kertas: NilaiKertas[];
  markahPenuh: number[];
  /** TP yang dipilih guru (1–6). Menengah: wajib manual. Rendah: menggantikan TP auto. */
  tpGuru?: number | null;
}

export type Status = "KOSONG" | "BELUM_LENGKAP" | "TH" | "OK" | "RALAT";

export interface Keputusan {
  status: Status;
  ralat?: string;
  amaran: string[];
  jumlah?: number;
  penuh?: number;
  /** Peratus sebenar, 2 titik perpuluhan (untuk paparan) */
  peratus?: number;
  /** Peratus selepas dibundarkan (0.5 ke atas naik) — digunakan untuk tentukan gred/TP */
  peratusBulat?: number;
  gred: string | null;
  gredTafsiran: string | null;
  tp: number | null;
  tpTafsiran: string | null;
  tpSumber: "AUTO" | "GURU" | null;
}

export type SkalaMap = Record<SkalaId, Skala>;

const EPS = 1e-9;

/** Bundar ke nombor bulat terdekat, 0.5 ke atas naik (sama seperti ROUND Excel untuk nombor positif). */
export function bundar(n: number): number {
  return Math.floor(n + 0.5 + EPS);
}

export function bundar2(n: number): number {
  return Math.floor(n * 100 + 0.5 + EPS) / 100;
}

/** (Markah diperoleh ÷ Markah penuh) × 100 */
export function kiraPeratus(diperoleh: number, penuh: number): number {
  if (!(penuh > 0)) throw new Error("Markah penuh mesti lebih daripada 0");
  return (diperoleh * 100) / penuh;
}

export function cariBand(bands: Band[], peratusBulat: number): Band | null {
  const p = Math.max(0, Math.min(100, peratusBulat));
  return bands.find((b) => p >= b.min && p <= b.max) ?? null;
}

function tafsiranTP(peringkat: Peringkat, tp: number, skala: SkalaMap): string | null {
  if (peringkat === "MENENGAH") return TP_MENENGAH_DESKRIPTOR[tp]?.tafsiran ?? null;
  return skala.TP_RENDAH.bands.find((b) => b.kod === `TP${tp}`)?.tafsiran ?? null;
}

export function tpSah(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 6;
}

/**
 * Kira keputusan satu subjek bagi seorang murid.
 * - Kertas kosong sebahagian → BELUM_LENGKAP (tiada gred).
 * - Semua kertas "TH" → TH (tidak dikira, tidak masuk purata).
 * - Sebahagian "TH" → kertas TH dikira 0, dengan amaran.
 */
export function kiraSubjek(
  input: InputMarkah,
  peringkat: Peringkat,
  tahun: number,
  kategori: Kategori,
  skala: SkalaMap = SKALA_DEFAULT,
): Keputusan {
  const p = peraturan(peringkat, tahun, kategori);
  const amaran: string[] = [];
  const kosong: Keputusan = { status: "KOSONG", amaran, gred: null, gredTafsiran: null, tp: null, tpTafsiran: null, tpSumber: null };

  // Peperiksaan: TP tidak dikira langsung (bahagian asing)
  if (kategori === "PEPERIKSAAN") input = { ...input, tpGuru: null };
  // PBD Menengah: TP dipilih guru sahaja, tiada markah
  if (!p.adaMarkah) {
    if (input.tpGuru == null) return kosong;
    if (!tpSah(input.tpGuru)) return { ...kosong, status: "RALAT", ralat: `TP mesti 1 hingga 6 (diberi: ${input.tpGuru})` };
    return { ...kosong, status: "OK", tp: input.tpGuru, tpTafsiran: tafsiranTP(peringkat, input.tpGuru, skala), tpSumber: "GURU" };
  }

  // TP guru (manual / ganti auto)
  let tpGuru: number | null = null;
  if (input.tpGuru != null) {
    if (!tpSah(input.tpGuru)) return { ...kosong, status: "RALAT", ralat: `TP mesti 1 hingga 6 (diberi: ${input.tpGuru})` };
    tpGuru = input.tpGuru;
  }
  const isiTPGuru = (k: Keputusan): Keputusan => {
    if (tpGuru != null) {
      k.tp = tpGuru;
      k.tpTafsiran = tafsiranTP(peringkat, tpGuru, skala);
      k.tpSumber = "GURU";
    }
    return k;
  };

  const { kertas, markahPenuh } = input;
  if (kertas.length !== markahPenuh.length) return { ...kosong, status: "RALAT", ralat: "Bilangan kertas tidak sepadan dengan markah penuh" };
  for (let i = 0; i < markahPenuh.length; i++) {
    if (!(typeof markahPenuh[i] === "number" && markahPenuh[i] > 0)) {
      return { ...kosong, status: "RALAT", ralat: `Markah penuh Kertas ${i + 1} tidak sah` };
    }
  }

  const diisi = kertas.filter((k) => k !== null);
  if (diisi.length === 0) return isiTPGuru(kosong);
  if (diisi.length < kertas.length) {
    const belum = kertas.map((k, i) => (k === null ? `Kertas ${i + 1}` : null)).filter(Boolean).join(", ");
    return isiTPGuru({ ...kosong, status: "BELUM_LENGKAP", amaran: [`${belum} belum diisi`] });
  }
  if (kertas.every((k) => k === "TH")) return isiTPGuru({ ...kosong, status: "TH" });

  let jumlah = 0;
  let penuh = 0;
  for (let i = 0; i < kertas.length; i++) {
    const k = kertas[i];
    penuh += markahPenuh[i];
    if (k === "TH") {
      amaran.push(`Kertas ${i + 1} tidak hadir (dikira 0)`);
      continue;
    }
    if (typeof k !== "number" || !Number.isFinite(k)) return { ...kosong, status: "RALAT", ralat: `Markah Kertas ${i + 1} tidak sah` };
    if (k < 0 || k > markahPenuh[i] + EPS) {
      return { ...kosong, status: "RALAT", ralat: `Markah Kertas ${i + 1} (${k}) di luar julat 0–${markahPenuh[i]}` };
    }
    jumlah += k;
  }

  const peratusRaw = kiraPeratus(jumlah, penuh);
  const peratusBulat = Math.min(100, bundar(peratusRaw));
  const hasil: Keputusan = {
    status: "OK",
    amaran,
    jumlah: bundar2(jumlah),
    penuh,
    peratus: bundar2(peratusRaw),
    peratusBulat,
    gred: null,
    gredTafsiran: null,
    tp: null,
    tpTafsiran: null,
    tpSumber: null,
  };

  if (p.skalaGred) {
    const b = cariBand(skala[p.skalaGred].bands, peratusBulat);
    hasil.gred = b?.kod ?? null;
    hasil.gredTafsiran = b?.tafsiran ?? null;
  }
  if (p.skalaTP) {
    const b = cariBand(skala[p.skalaTP].bands, peratusBulat);
    if (b) {
      hasil.tp = Number(b.kod.replace("TP", ""));
      hasil.tpTafsiran = b.tafsiran;
      hasil.tpSumber = "AUTO";
    }
  }
  return isiTPGuru(hasil);
}

/* ---------- Ringkasan murid & kelas ---------- */

export interface RingkasanMurid {
  bilSubjek: number; // subjek berstatus OK
  jumlahPeratus: number;
  purata: number | null; // purata peratus (2 t.p.)
  kiraanGred: Record<string, number>;
  kiraanTP: Record<string, number>;
}

export function ringkasMurid(keputusan: Keputusan[]): RingkasanMurid {
  const ok = keputusan.filter((k) => k.status === "OK" && k.peratus != null);
  const kiraanGred: Record<string, number> = {};
  const kiraanTP: Record<string, number> = {};
  for (const k of keputusan) {
    if (k.status === "OK" && k.gred) kiraanGred[k.gred] = (kiraanGred[k.gred] ?? 0) + 1;
    if (k.tp != null) kiraanTP[`TP${k.tp}`] = (kiraanTP[`TP${k.tp}`] ?? 0) + 1;
  }
  const jumlahPeratus = ok.reduce((s, k) => s + (k.peratus ?? 0), 0);
  return {
    bilSubjek: ok.length,
    jumlahPeratus: bundar2(jumlahPeratus),
    purata: ok.length ? bundar2(jumlahPeratus / ok.length) : null,
    kiraanGred,
    kiraanTP,
  };
}

/** Kedudukan ikut purata (sama purata = kedudukan sama, cth 1,2,2,4). Tiada purata = null. */
export function kedudukan(purata: (number | null)[]): (number | null)[] {
  const ada = purata.map((p, i) => ({ p, i })).filter((x) => x.p != null) as { p: number; i: number }[];
  ada.sort((a, b) => b.p - a.p);
  const out: (number | null)[] = purata.map(() => null);
  ada.forEach((x, idx) => {
    out[x.i] = idx > 0 && Math.abs(ada[idx - 1].p - x.p) < EPS ? out[ada[idx - 1].i] : idx + 1;
  });
  return out;
}

/** Ringkasan gred "5A 2B 1C" ikut susunan skala. */
export function teksKiraanGred(kiraan: Record<string, number>, susunan: string[]): string {
  return susunan.filter((g) => kiraan[g]).map((g) => `${kiraan[g]}${g}`).join(" ");
}

export interface AnalisisSubjek {
  calon: number; // murid berdaftar
  ambil: number; // status OK
  th: number;
  kosong: number;
  purata: number | null;
  tertinggi: number | null;
  terendah: number | null;
  gred: Record<string, number>;
  tp: Record<string, number>;
}

export function analisisSubjek(keputusan: Keputusan[]): AnalisisSubjek {
  const ok = keputusan.filter((k) => k.status === "OK" && k.peratus != null);
  const gred: Record<string, number> = {};
  const tp: Record<string, number> = {};
  for (const k of keputusan) {
    if (k.status === "OK" && k.gred) gred[k.gred] = (gred[k.gred] ?? 0) + 1;
    if (k.tp != null) tp[`TP${k.tp}`] = (tp[`TP${k.tp}`] ?? 0) + 1;
  }
  const ps = ok.map((k) => k.peratus as number);
  return {
    calon: keputusan.length,
    ambil: ok.length,
    th: keputusan.filter((k) => k.status === "TH").length,
    kosong: keputusan.filter((k) => k.status === "KOSONG" || k.status === "BELUM_LENGKAP").length,
    purata: ps.length ? bundar2(ps.reduce((a, b) => a + b, 0) / ps.length) : null,
    tertinggi: ps.length ? Math.max(...ps) : null,
    terendah: ps.length ? Math.min(...ps) : null,
    gred,
    tp,
  };
}

/** Tukar input teks (dari borang / Excel) kepada NilaiKertas. */
export function parseNilai(v: unknown): NilaiKertas | { ralat: string } {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : { ralat: "Nombor tidak sah" };
  const s = String(v).trim().toUpperCase();
  if (s === "") return null;
  if (s === "TH" || s === "T/H" || s === "TIDAK HADIR") return "TH";
  const n = Number(s.replace(",", "."));
  if (Number.isFinite(n)) return n;
  return { ralat: `"${String(v)}" bukan markah atau TH` };
}

export function parseTP(v: unknown): number | null | { ralat: string } {
  if (v === null || v === undefined) return null;
  const s = String(v).trim().toUpperCase().replace(/\s/g, "");
  if (s === "") return null;
  const m = s.match(/^(?:TP)?([1-6])$/);
  if (m) return Number(m[1]);
  return { ralat: `"${String(v)}" bukan TP (1–6)` };
}

/** Taburan TP yang mudah dibaca, cth "TP5: 2 · TP4: 1". */
export function teksTaburanTP(kiraan: Record<string, number>): string {
  return ["TP6", "TP5", "TP4", "TP3", "TP2", "TP1"].filter((t) => kiraan[t]).map((t) => `${t}: ${kiraan[t]}`).join(" · ");
}
