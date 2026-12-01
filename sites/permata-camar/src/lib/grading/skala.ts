/**
 * Jadual skala gred & TP — disalin tepat daripada PDF yang diberi ustaz:
 *  1. Jadual_Markah_Peperiksaan_TP1-TP6_Sekolah_Rendah.pdf  → TP_RENDAH
 *  2. Jadual_Gred_UASA_Sekolah_Rendah_dan_Menengah.pdf       → GRED_UASA_RENDAH, GRED_UASA_MR
 *  3. Jadual_Gred_Peperiksaan_Tingkatan_4-5.pdf              → GRED_MA
 *  4. Panduan_Tahap_Penguasaan_TP_Tingkatan_1-3.pdf          → TP_MENENGAH (deskriptor sahaja, TP diisi guru)
 *
 * Julat ialah peratus BULAT (selepas pembundaran 0.5 ke atas).
 */

export type Peringkat = "RENDAH" | "MENENGAH";

export interface Band {
  min: number; // inklusif
  max: number; // inklusif
  kod: string; // "A", "A-", "TP4" ...
  tafsiran: string;
}

export interface Skala {
  id: SkalaId;
  nama: string;
  jenis: "GRED" | "TP";
  peringkat: Peringkat;
  /** Tahun/tingkatan yang guna skala ini */
  tahun: number[];
  sumber: string;
  nota: string;
  /** Susunan dari tertinggi ke terendah */
  bands: Band[];
}

export type SkalaId = "TP_RENDAH" | "GRED_UASA_RENDAH" | "GRED_UASA_MR" | "GRED_MA";

export const SKALA_DEFAULT: Record<SkalaId, Skala> = {
  TP_RENDAH: {
    id: "TP_RENDAH",
    nama: "TP Sekolah Rendah (Tahun 1–6)",
    jenis: "TP",
    peringkat: "RENDAH",
    tahun: [1, 2, 3, 4, 5, 6],
    sumber: "Jadual Markah Peperiksaan TP1–TP6 Sekolah Rendah",
    nota: "Pemetaan cadangan untuk analisis peperiksaan dalaman sekolah, bukan skala rasmi KPM yang wajib.",
    bands: [
      { min: 90, max: 100, kod: "TP6", tafsiran: "Boleh buat dengan beradab mithali" },
      { min: 75, max: 89, kod: "TP5", tafsiran: "Boleh buat dengan beradab terpuji" },
      { min: 60, max: 74, kod: "TP4", tafsiran: "Boleh buat dengan beradab" },
      { min: 40, max: 59, kod: "TP3", tafsiran: "Tahu, faham dan boleh buat" },
      { min: 20, max: 39, kod: "TP2", tafsiran: "Tahu dan faham" },
      { min: 0, max: 19, kod: "TP1", tafsiran: "Tahu" },
    ],
  },
  GRED_UASA_RENDAH: {
    id: "GRED_UASA_RENDAH",
    nama: "Gred UASA Sekolah Rendah (Tahun 4–6)",
    jenis: "GRED",
    peringkat: "RENDAH",
    tahun: [4, 5, 6],
    sumber: "Jadual Gred UASA Sekolah Rendah dan Menengah — Bahagian 1",
    nota: "Julat gred rujukan UASA sesi 2024/2025.",
    bands: [
      { min: 82, max: 100, kod: "A", tafsiran: "Cemerlang" },
      { min: 66, max: 81, kod: "B", tafsiran: "Kepujian" },
      { min: 50, max: 65, kod: "C", tafsiran: "Baik" },
      { min: 35, max: 49, kod: "D", tafsiran: "Memuaskan" },
      { min: 20, max: 34, kod: "E", tafsiran: "Mencapai Tahap Minimum" },
      { min: 0, max: 19, kod: "F", tafsiran: "Belum Mencapai Tahap Minimum" },
    ],
  },
  GRED_UASA_MR: {
    id: "GRED_UASA_MR",
    nama: "Gred UASA Menengah Rendah (Tingkatan 1–3)",
    jenis: "GRED",
    peringkat: "MENENGAH",
    tahun: [1, 2, 3],
    sumber: "Jadual Gred UASA Sekolah Rendah dan Menengah — Bahagian 2",
    nota: "Julat gred rujukan UASA sesi 2024/2025.",
    bands: [
      { min: 82, max: 100, kod: "A", tafsiran: "Cemerlang" },
      { min: 66, max: 81, kod: "B", tafsiran: "Kepujian" },
      { min: 50, max: 65, kod: "C", tafsiran: "Baik" },
      { min: 35, max: 49, kod: "D", tafsiran: "Memuaskan" },
      { min: 20, max: 34, kod: "E", tafsiran: "Mencapai Tahap Minimum" },
      { min: 0, max: 19, kod: "F", tafsiran: "Belum Mencapai Tahap Minimum" },
    ],
  },
  GRED_MA: {
    id: "GRED_MA",
    nama: "Gred Menengah Atas (Tingkatan 4–5)",
    jenis: "GRED",
    peringkat: "MENENGAH",
    tahun: [4, 5],
    sumber: "Jadual Gred Peperiksaan Tingkatan 4 dan 5",
    nota: "Skala cadangan peperiksaan dalaman sekolah, bukan skala rasmi SPM.",
    bands: [
      { min: 90, max: 100, kod: "A+", tafsiran: "Cemerlang tertinggi" },
      { min: 80, max: 89, kod: "A", tafsiran: "Cemerlang tinggi" },
      // "A-" guna sengkang ASCII supaya selamat dalam Excel, PDF dan carian.
      { min: 70, max: 79, kod: "A-", tafsiran: "Cemerlang" },
      { min: 65, max: 69, kod: "B+", tafsiran: "Kepujian tertinggi" },
      { min: 60, max: 64, kod: "B", tafsiran: "Kepujian tinggi" },
      { min: 55, max: 59, kod: "C+", tafsiran: "Kepujian atas" },
      { min: 50, max: 54, kod: "C", tafsiran: "Kepujian" },
      { min: 45, max: 49, kod: "D", tafsiran: "Lulus atas" },
      { min: 40, max: 44, kod: "E", tafsiran: "Lulus" },
      { min: 0, max: 39, kod: "G", tafsiran: "Gagal" },
    ],
  },
};

/** Deskriptor TP Menengah (Tingkatan 1–3, juga dipakai untuk TP manual Tingkatan 4–5). */
export const TP_MENENGAH_DESKRIPTOR: Record<number, { tafsiran: string; penerangan: string }> = {
  1: { tafsiran: "Tahu", penerangan: "Murid mengetahui perkara asas atau boleh mengingat pengetahuan asas." },
  2: { tafsiran: "Tahu dan faham", penerangan: "Murid memahami perkara yang dipelajari." },
  3: { tafsiran: "Tahu, faham dan boleh buat", penerangan: "Murid boleh menggunakan pengetahuan untuk melaksanakan kemahiran asas." },
  4: { tafsiran: "Tahu, faham dan boleh buat dengan beradab", penerangan: "Murid melaksanakan kemahiran dengan tertib dan mengikut prosedur yang sesuai." },
  5: { tafsiran: "Tahu, faham dan boleh buat dengan beradab terpuji", penerangan: "Murid menggunakan pengetahuan dan kemahiran dengan baik dalam situasi yang sesuai." },
  6: { tafsiran: "Tahu, faham dan boleh buat dengan beradab mithali", penerangan: "Murid menunjukkan penguasaan tinggi secara konsisten serta boleh menjadi contoh." },
};

/**
 * Dua bahagian yang ASING:
 *  - PEPERIKSAAN : markah → peratus → GRED (tiada TP)
 *  - PBD         : Pentaksiran Bilik Darjah → TAHAP PENGUASAAN (tiada gred)
 */
export type Kategori = "PEPERIKSAAN" | "PBD";

export const LABEL_KATEGORI: Record<Kategori, { nama: string; pendek: string; hasil: string }> = {
  PEPERIKSAAN: { nama: "Peperiksaan", pendek: "Peperiksaan", hasil: "Gred" },
  PBD: { nama: "Pentaksiran Bilik Darjah (PBD)", pendek: "PBD", hasil: "Tahap Penguasaan (TP)" },
};

export interface Peraturan {
  kategori: Kategori;
  /** Skala gred auto (Peperiksaan sahaja); null = tiada gred */
  skalaGred: SkalaId | null;
  /** Skala TP auto (PBD Sekolah Rendah); null = tiada TP auto */
  skalaTP: SkalaId | null;
  /** Guru pilih TP sendiri (PBD Sekolah Menengah) */
  tpManual: boolean;
  /** Ada lajur markah (false = PBD Menengah: TP sahaja) */
  adaMarkah: boolean;
  label: string;
}

/** Peraturan ikut peringkat, tahun & kategori penilaian — rujuk analisis PDF. */
export function peraturan(peringkat: Peringkat, tahun: number, kategori: Kategori): Peraturan {
  const label = peringkat === "RENDAH" ? `Tahun ${tahun}` : `Tingkatan ${tahun}`;
  if (peringkat === "RENDAH" && (tahun < 1 || tahun > 6)) throw new Error(`Tahun ${tahun} tidak sah untuk Sekolah Rendah`);
  if (peringkat === "MENENGAH" && (tahun < 1 || tahun > 5)) throw new Error(`Tingkatan ${tahun} tidak sah untuk Sekolah Menengah`);
  if (kategori === "PEPERIKSAAN") {
    const skalaGred: SkalaId | null =
      peringkat === "RENDAH" ? (tahun >= 4 ? "GRED_UASA_RENDAH" : null) : tahun <= 3 ? "GRED_UASA_MR" : "GRED_MA";
    return { kategori, skalaGred, skalaTP: null, tpManual: false, adaMarkah: true, label };
  }
  // PBD
  if (peringkat === "RENDAH") return { kategori, skalaGred: null, skalaTP: "TP_RENDAH", tpManual: false, adaMarkah: true, label };
  return { kategori, skalaGred: null, skalaTP: null, tpManual: true, adaMarkah: false, label };
}

export function labelTahun(peringkat: Peringkat, tahun: number) {
  return peringkat === "RENDAH" ? `Tahun ${tahun}` : `Tingkatan ${tahun}`;
}

/** Semak skala: julat mesti meliputi 0–100 tanpa jurang atau pertindihan. */
export function semakSkala(bands: Band[]): string[] {
  const ralat: string[] = [];
  const s = [...bands].sort((a, b) => a.min - b.min);
  if (s.length === 0) return ["Skala kosong"];
  if (s[0].min !== 0) ralat.push("Julat terendah mesti bermula dari 0");
  if (s[s.length - 1].max !== 100) ralat.push("Julat tertinggi mesti berakhir di 100");
  for (const b of s) {
    if (!Number.isInteger(b.min) || !Number.isInteger(b.max)) ralat.push(`${b.kod}: julat mesti nombor bulat`);
    if (b.min > b.max) ralat.push(`${b.kod}: min melebihi max`);
    if (!b.kod.trim()) ralat.push("Ada kod kosong");
  }
  for (let i = 1; i < s.length; i++) {
    if (s[i].min !== s[i - 1].max + 1) ralat.push(`Jurang/pertindihan antara ${s[i - 1].kod} (${s[i - 1].max}) dan ${s[i].kod} (${s[i].min})`);
  }
  const kods = new Set(s.map((b) => b.kod));
  if (kods.size !== s.length) ralat.push("Kod berulang");
  return ralat;
}
