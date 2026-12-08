import type { FormatPerkiraan, JalurGred, Markah, Pelajar, RekodPenilaian, Tetapan } from "./types";
import { TP_DARI_MARKAH } from "./defaults";

/* ══════════════════════════════════════════════════════════════
   ENJIN PERKIRAAN AKADEMIK CAMAR
   • Peperiksaan (markah → gred → mata → GPS/GPMP) dan
   • Tahap Penguasaan (TP 1-6)
   dikira BERASINGAN. Tiada pencampuran antara kedua-duanya.
   ══════════════════════════════════════════════════════════════ */

/** Nombor tahap daripada "Tahun 5", "Tingkatan 4", "4 IBNU KHALDUN", "TAHUN LIMA" … */
export function nomborTahap(tahap: string | undefined): number | null {
  if (!tahap) return null;
  const s = tahap.toUpperCase();
  const d = s.match(/\d/);
  if (d) return Number(d[0]);
  const kata = ["SATU", "DUA", "TIGA", "EMPAT", "LIMA", "ENAM"];
  const i = kata.findIndex((k) => new RegExp(`\\b${k}\\b`).test(s));
  return i >= 0 ? i + 1 : null;
}

/**
 * Format ikut peringkat + tahap:
 *  Sekolah rendah (Tahun 1-6) → t.rendah · Tingkatan 1-3 → t.menengah · Tingkatan 4-5 → t.menengahAtas
 */
export function formatUntuk(t: Tetapan, p: Pelajar | Pelajar["peringkat"], tahun?: string, tahapPaksa?: string): FormatPerkiraan {
  const peringkat = typeof p === "string" ? p : p.peringkat;
  if (peringkat !== "menengah") return t.rendah;
  const tahap = tahapPaksa ?? (typeof p === "string" ? undefined : (tahun && p.keputusan?.[tahun]?.tahap) || p.tahap);
  const n = nomborTahap(tahap);
  return n !== null && n >= 4 ? (t.menengahAtas ?? t.menengah) : t.menengah;
}

export function namaSubjek(f: FormatPerkiraan, kod: string) {
  return f.subjek.find((s) => s.kod.toUpperCase() === kod.toUpperCase())?.nama ?? kod;
}

/** Susun kod subjek ikut susunan dalam format, subjek tambahan di hujung (ikut abjad). */
export function susunSubjek(f: FormatPerkiraan, kods: Iterable<string>) {
  const order = new Map(f.subjek.map((s, i) => [s.kod.toUpperCase(), i]));
  return [...new Set(kods)].sort((a, b) => {
    const ia = order.get(a.toUpperCase()) ?? 999;
    const ib = order.get(b.toUpperCase()) ?? 999;
    return ia - ib || a.localeCompare(b);
  });
}

export function gredUntuk(m: Markah, f: FormatPerkiraan): JalurGred | null {
  if (typeof m !== "number" || Number.isNaN(m)) return null;
  const v = Math.round(m);
  return f.gred.find((g) => v >= g.min && v <= g.max) ?? null;
}

const bundar = (n: number, dp = 2) => Math.round(n * 10 ** dp) / 10 ** dp;

/** Rekod akhir satu tahun mengikut kaedah keputusan akhir dalam tetapan. */
export function rekodAkhirTahun(p: Pelajar, tahun: string, t: Tetapan): RekodPenilaian | null {
  const rt = p.keputusan?.[tahun];
  if (!rt?.penilaian) return null;
  const ada = t.penilaian.filter((x) => rt.penilaian[x.id]);
  // penilaian yang tiada dalam tetapan (cth dari import) tetap diambil kira di hujung
  const lain = Object.keys(rt.penilaian).filter((id) => !t.penilaian.some((x) => x.id === id));
  const ids = [...ada.map((x) => x.id), ...lain];
  if (!ids.length) return null;

  const { kaedah, penilaianId, pemberat } = t.keputusanAkhir;
  if (kaedah === "pilih" || ids.length === 1) {
    const id = rt.penilaian[penilaianId] ? penilaianId : ids[ids.length - 1];
    return rt.penilaian[id];
  }

  // Purata berpemberat bagi markah; TP ambil nilai terkini yang ada (TP ialah penilaian bilik darjah).
  const markah: Record<string, Markah> = {};
  const tp: Record<string, number | null> = {};
  const kods = new Set<string>();
  ids.forEach((id) => {
    Object.keys(rt.penilaian[id].markah ?? {}).forEach((k) => kods.add(k));
    Object.keys(rt.penilaian[id].tp ?? {}).forEach((k) => kods.add(k));
  });
  for (const k of kods) {
    let jum = 0;
    let berat = 0;
    let th = false;
    for (const id of ids) {
      const m = rt.penilaian[id].markah?.[k];
      const w = pemberat[id] ?? 0;
      if (typeof m === "number" && w > 0) {
        jum += m * w;
        berat += w;
      } else if (m === "TH") th = true;
      const tv = rt.penilaian[id].tp?.[k];
      if (typeof tv === "number") tp[k] = tv;
    }
    markah[k] = berat > 0 ? bundar(jum / berat, 1) : th ? "TH" : null;
    if (!(k in tp)) tp[k] = null;
  }
  return { markah, tp };
}

export interface BarisExam {
  kod: string;
  nama: string;
  markah: Markah;
  gred: string;
  mata: number | null;
  label: string;
  lulus: boolean | null;
}

export interface HasilExam {
  baris: BarisExam[];
  jumlah: number;
  bilSubjek: number; // subjek yang ada markah nombor
  purata: number | null; // peratus purata
  gp: number | null; // GPS / GPMP
  tafsiranGP: string;
  bilGred: Record<string, number>;
  bilGagal: number;
  bilTH: number;
  lulusSemua: boolean;
  /** Keputusan keseluruhan: ikut subjek wajib lulus (jika ditetapkan) atau semua subjek. */
  status: { lulus: boolean | null; label: string; gagalWajib: string[] };
}

/** TP dikira daripada markah ikut jadual format (jadual lalai jika format tiada jadual sendiri). */
export function tpSetara(m: Markah | undefined, f: FormatPerkiraan): number | null {
  if (typeof m !== "number") return null;
  const jadual = f.tpDariMarkah?.length ? f.tpDariMarkah : TP_DARI_MARKAH;
  const v = Math.round(m);
  return jadual.find((x) => v >= x.min && v <= x.max)?.tp ?? null;
}

/** TP akhir satu subjek: TP yang diisi guru; jika kosong, dikira daripada markah. */
export function tpAkhir(r: RekodPenilaian | null | undefined, kod: string, f: FormatPerkiraan): number | null {
  const v = r?.tp?.[kod];
  if (typeof v === "number" && v >= 1 && v <= 6) return Math.round(v);
  return tpSetara(r?.markah?.[kod], f);
}

export function kiraPeperiksaan(r: RekodPenilaian | null, f: FormatPerkiraan): HasilExam {
  const kods = susunSubjek(f, Object.keys(r?.markah ?? {}));
  const bilGred: Record<string, number> = Object.fromEntries(f.gred.map((g) => [g.gred, 0]));
  let jumlah = 0;
  let jumMata = 0;
  let n = 0;
  let bilGagal = 0;
  let bilTH = 0;
  const baris: BarisExam[] = [];
  for (const kod of kods) {
    const m = r!.markah[kod];
    if (m === null || m === undefined) continue;
    if (m === "TH") {
      bilTH++;
      baris.push({ kod, nama: namaSubjek(f, kod), markah: "TH", gred: "TH", mata: null, label: "Tidak Hadir", lulus: null });
      continue;
    }
    const g = gredUntuk(m, f);
    const lulus = m >= f.lulusMin;
    if (!lulus) bilGagal++;
    jumlah += m;
    n++;
    if (g) {
      jumMata += g.mata;
      bilGred[g.gred] = (bilGred[g.gred] ?? 0) + 1;
    }
    baris.push({ kod, nama: namaSubjek(f, kod), markah: m, gred: g?.gred ?? "-", mata: g?.mata ?? null, label: g?.label ?? "", lulus });
  }
  const gp = n ? bundar(jumMata / n) : null;
  const wajib = (f.subjekWajibLulus ?? []).map((k) => k.toUpperCase());
  const gagalWajib = wajib.length
    ? baris.filter((b) => wajib.includes(b.kod.toUpperCase()) && (b.lulus === false || b.markah === "TH")).map((b) => b.nama)
    : baris.filter((b) => b.lulus === false).map((b) => b.nama);
  const lulus = n === 0 ? null : gagalWajib.length === 0;
  return {
    status: { lulus, label: lulus === null ? "-" : lulus ? f.labelLulus || "LULUS" : f.labelGagal || "TIDAK LULUS", gagalWajib },
    baris,
    jumlah: bundar(jumlah, 1),
    bilSubjek: n,
    purata: n ? bundar(jumlah / n) : null,
    gp,
    tafsiranGP: gp === null ? "-" : (f.tafsiranGP.find((x) => gp <= x.hingga)?.label ?? f.tafsiranGP.at(-1)?.label ?? "-"),
    bilGred,
    bilGagal,
    bilTH,
    lulusSemua: n > 0 && bilGagal === 0,
  };
}

export interface HasilTP {
  baris: { kod: string; nama: string; tp: number; label: string; capai: boolean }[];
  purata: number | null;
  tpKeseluruhan: number | null;
  labelKeseluruhan: string;
  bilCapai: number;
  taburan: Record<number, number>;
}

export function kiraTP(r: RekodPenilaian | null, f: FormatPerkiraan): HasilTP {
  const kods = susunSubjek(f, [...Object.keys(r?.tp ?? {}), ...Object.keys(r?.markah ?? {})]);
  const taburan: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const baris: HasilTP["baris"] = [];
  let jum = 0;
  for (const kod of kods) {
    const tp = tpAkhir(r, kod, f);
    if (tp === null) continue;
    taburan[tp]++;
    jum += tp;
    baris.push({ kod, nama: namaSubjek(f, kod), tp, label: f.tpLabel[String(tp)] ?? "", capai: tp >= f.tpMinimum });
  }
  const purata = baris.length ? bundar(jum / baris.length) : null;
  const tpK = purata === null ? null : Math.min(6, Math.max(1, Math.round(purata)));
  return {
    baris,
    purata,
    tpKeseluruhan: tpK,
    labelKeseluruhan: tpK ? (f.tpLabel[String(tpK)] ?? "") : "-",
    bilCapai: baris.filter((b) => b.capai).length,
    taburan,
  };
}

/** Kedudukan dalam kumpulan (tahap atau kelas) bagi tahun tertentu: GP terendah, kemudian purata tertinggi. */
export function kedudukan(senarai: Pelajar[], tahun: string, t: Tetapan, ikut: "tahap" | "kelas") {
  const kumpulan = new Map<string, { id: string; gp: number; purata: number }[]>();
  for (const p of senarai) {
    const rt = p.keputusan?.[tahun];
    const r = rekodAkhirTahun(p, tahun, t);
    const h = kiraPeperiksaan(r, formatUntuk(t, p, tahun));
    if (h.gp === null || h.purata === null) continue;
    const tahap = rt?.tahap || p.tahap;
    const kunci = `${p.peringkat}|${tahap}${ikut === "kelas" ? `|${rt?.kelas || p.kelas}` : ""}`;
    if (!kumpulan.has(kunci)) kumpulan.set(kunci, []);
    kumpulan.get(kunci)!.push({ id: p.id, gp: h.gp, purata: h.purata });
  }
  const hasil = new Map<string, { kedudukan: number; daripada: number }>();
  for (const ahli of kumpulan.values()) {
    ahli.sort((a, b) => a.gp - b.gp || b.purata - a.purata);
    let pos = 0;
    ahli.forEach((a, i) => {
      if (i === 0 || a.gp !== ahli[i - 1].gp || a.purata !== ahli[i - 1].purata) pos = i + 1; // seri = kedudukan sama
      hasil.set(a.id, { kedudukan: pos, daripada: ahli.length });
    });
  }
  return hasil;
}

export function senaraiTahun(p: Pelajar) {
  return Object.keys(p.keputusan ?? {}).filter((y) => Object.keys(p.keputusan[y]?.penilaian ?? {}).length).sort();
}

export type Arah = "naik" | "turun" | "kekal" | "baru";

export function arahBeza(beza: number | null, ambang = 0.5): Arah {
  if (beza === null) return "baru";
  if (beza > ambang) return "naik";
  if (beza < -ambang) return "turun";
  return "kekal";
}

export interface TitikTahun {
  tahun: string;
  tahap: string;
  purata: number | null;
  gp: number | null;
  tpPurata: number | null;
  subjek: Record<string, number | null>; // markah akhir tahun bagi setiap subjek
  tp: Record<string, number | null>;
}

export interface Perkembangan {
  titik: TitikTahun[];
  subjek: string[];
  /** beza purata tahun ke tahun (index selari dengan titik; titik[0] = null) */
  bezaPurata: (number | null)[];
  arahKeseluruhan: Arah;
  bezaKeseluruhan: number | null; // tahun pertama → tahun terkini
  subjekNaikTerbanyak: { kod: string; beza: number } | null;
  subjekTurunTerbanyak: { kod: string; beza: number } | null;
}

/** Perkembangan tahun ke tahun bagi seorang pelajar (graf garis + jadual beza). */
export function kiraPerkembangan(p: Pelajar, t: Tetapan): Perkembangan {
  const f = formatUntuk(t, p);
  const titik: TitikTahun[] = senaraiTahun(p).map((tahun) => {
    const r = rekodAkhirTahun(p, tahun, t);
    const f = formatUntuk(t, p, tahun);
    const ex = kiraPeperiksaan(r, f);
    const tp = kiraTP(r, f);
    const subjek: Record<string, number | null> = {};
    for (const [k, v] of Object.entries(r?.markah ?? {})) subjek[k] = typeof v === "number" ? v : null;
    return {
      tahun,
      tahap: p.keputusan[tahun]?.tahap || "",
      purata: ex.purata,
      gp: ex.gp,
      tpPurata: tp.purata,
      subjek,
      tp: { ...(r?.tp ?? {}) },
    };
  });
  const subjek = susunSubjek(f, titik.flatMap((x) => Object.keys(x.subjek)));
  const bezaPurata = titik.map((x, i) =>
    i === 0 || x.purata === null || titik[i - 1].purata === null ? null : bundar(x.purata - titik[i - 1].purata!),
  );
  const ada = titik.filter((x) => x.purata !== null);
  const bezaKeseluruhan = ada.length >= 2 ? bundar(ada.at(-1)!.purata! - ada[0].purata!) : null;

  let naik: { kod: string; beza: number } | null = null;
  let turun: { kod: string; beza: number } | null = null;
  if (titik.length >= 2) {
    const a = titik.at(-2)!;
    const b = titik.at(-1)!;
    for (const k of subjek) {
      const x = a.subjek[k];
      const y = b.subjek[k];
      if (typeof x !== "number" || typeof y !== "number") continue;
      const d = bundar(y - x, 1);
      if (d > 0 && (!naik || d > naik.beza)) naik = { kod: k, beza: d };
      if (d < 0 && (!turun || d < turun.beza)) turun = { kod: k, beza: d };
    }
  }
  return {
    titik,
    subjek,
    bezaPurata,
    arahKeseluruhan: arahBeza(bezaPurata.at(-1) ?? null),
    bezaKeseluruhan,
    subjekNaikTerbanyak: naik,
    subjekTurunTerbanyak: turun,
  };
}

/** Normalkan nilai markah dari input/import. */
export function parseMarkah(v: unknown): Markah {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : null;
  const s = String(v).trim().toUpperCase().replace(",", ".");
  if (!s || s === "-" || s === "—") return null;
  // "36/50" → (36 ÷ 50) × 100
  const pecahan = s.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (pecahan && Number(pecahan[2]) > 0) return bundar(Math.min(100, (Number(pecahan[1]) / Number(pecahan[2])) * 100), 1);
  if (["TH", "T/H", "X", "ABS", "TIDAK HADIR"].includes(s)) return "TH";
  const n = Number(s.replace(/[^0-9.]/g, ""));
  if (!s.match(/\d/) || !Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, n));
}

export function parseTP(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).toUpperCase().replace(/TP/g, "").trim();
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n : null;
}

export const normalNama = (s: string) => s.toUpperCase().replace(/\s+/g, " ").replace(/[^A-Z0-9@' /.-]/g, "").trim();
