import type { FormatPerkiraan, JalurGred, Subjek, Tetapan } from "./types";

/*
 * FORMAT PERKIRAAN (ikut dokumen yang ustaz beri, Dis 2026):
 *  1. Jadual Gred UASA — Sekolah Rendah (Tahun 4-6) & Menengah Rendah (Tingkatan 1-3):
 *       A 82-100 · B 66-81 · C 50-65 · D 35-49 · E 20-34 · F 0-19
 *  2. Jadual Gred Peperiksaan Tingkatan 4-5:
 *       A+ 90-100 · A 80-89 · A- 70-79 · B+ 65-69 · B 60-64 · C+ 55-59 · C 50-54 · D 45-49 · E 40-44 · G 0-39
 *     Disahkan dengan slip SMK Sungai Soi (T4 2026): Gred Purata = Σ mata ÷ bil. subjek (A+=0 … G=9) → 21/9 = 2.33;
 *     Keputusan LULUS walaupun ada G (subjek wajib lulus: BM & Sejarah).
 *  3. Panduan Tahap Penguasaan TP1-TP6 (PBD) — dikira BERASINGAN daripada markah.
 *  4. Pemetaan cadangan markah → TP Sekolah Rendah (analisis dalaman, bukan TP rasmi KPM).
 *  Formula peratus: (markah diperoleh ÷ markah penuh) × 100.
 * Semua boleh diubah oleh admin di "Format Perkiraan".
 */

export const TP_LABEL: Record<string, string> = {
  "1": "Tahu",
  "2": "Tahu dan faham",
  "3": "Tahu, faham dan boleh buat",
  "4": "Tahu, faham dan boleh buat dengan beradab",
  "5": "Tahu, faham dan boleh buat dengan beradab terpuji",
  "6": "Tahu, faham dan boleh buat dengan beradab mithali",
};
export const TP_PENERANGAN: Record<string, string> = {
  "1": "Murid mengetahui perkara asas atau boleh mengingat pengetahuan asas.",
  "2": "Murid memahami perkara yang dipelajari.",
  "3": "Murid boleh menggunakan pengetahuan untuk melaksanakan kemahiran asas.",
  "4": "Murid melaksanakan kemahiran dengan tertib dan mengikut prosedur yang sesuai.",
  "5": "Murid menggunakan pengetahuan dan kemahiran dengan baik dalam situasi yang sesuai.",
  "6": "Murid menunjukkan penguasaan tinggi secara konsisten serta boleh menjadi contoh.",
};

const GRED_UASA: JalurGred[] = [
  { gred: "A", min: 82, max: 100, mata: 1, label: "Cemerlang" },
  { gred: "B", min: 66, max: 81, mata: 2, label: "Kepujian" },
  { gred: "C", min: 50, max: 65, mata: 3, label: "Baik" },
  { gred: "D", min: 35, max: 49, mata: 4, label: "Memuaskan" },
  { gred: "E", min: 20, max: 34, mata: 5, label: "Mencapai Tahap Minimum" },
  { gred: "F", min: 0, max: 19, mata: 6, label: "Belum Mencapai Tahap Minimum" },
];

const TAFSIRAN_UASA = [
  { hingga: 1.5, label: "Cemerlang" },
  { hingga: 2.5, label: "Kepujian" },
  { hingga: 3.5, label: "Baik" },
  { hingga: 4.5, label: "Memuaskan" },
  { hingga: 5.5, label: "Mencapai Tahap Minimum" },
  { hingga: 6, label: "Belum Mencapai Tahap Minimum" },
];

const SUBJEK_RENDAH: Subjek[] = [
  { kod: "BM", nama: "Bahasa Melayu" },
  { kod: "BI", nama: "Bahasa Inggeris" },
  { kod: "MT", nama: "Matematik" },
  { kod: "SN", nama: "Sains" },
  { kod: "SJ", nama: "Sejarah" },
  { kod: "PI", nama: "Pendidikan Islam" },
  { kod: "PSV", nama: "Pendidikan Seni Visual" },
  { kod: "MUZ", nama: "Pendidikan Muzik" },
  { kod: "PJK", nama: "Pendidikan Jasmani dan Pendidikan Kesihatan" },
  { kod: "BA", nama: "Bahasa Arab" },
  { kod: "RBT", nama: "Reka Bentuk dan Teknologi" },
];

const SUBJEK_MENENGAH: Subjek[] = [
  { kod: "BM", nama: "Bahasa Melayu" },
  { kod: "BI", nama: "Bahasa Inggeris" },
  { kod: "MT", nama: "Matematik" },
  { kod: "SN", nama: "Sains" },
  { kod: "SJ", nama: "Sejarah" },
  { kod: "PI", nama: "Pendidikan Islam" },
  { kod: "GEO", nama: "Geografi" },
  { kod: "BA", nama: "Bahasa Arab" },
  { kod: "PSV", nama: "Pendidikan Seni Visual" },
  { kod: "RBT", nama: "Reka Bentuk dan Teknologi" },
  { kod: "PJK", nama: "Pendidikan Jasmani dan Pendidikan Kesihatan" },
];

const SUBJEK_MENENGAH_ATAS: Subjek[] = [
  { kod: "BM", nama: "Bahasa Melayu" },
  { kod: "SJ", nama: "Sejarah" },
  { kod: "MT", nama: "Matematik" },
  { kod: "BI", nama: "Bahasa Inggeris" },
  { kod: "PI", nama: "Pendidikan Islam" },
  { kod: "SN", nama: "Sains" },
  { kod: "GEO", nama: "Geografi" },
  { kod: "PSV", nama: "Pendidikan Seni Visual" },
  { kod: "TSI", nama: "Tasawwur Islam" },
  { kod: "PJK", nama: "Pendidikan Jasmani dan Pendidikan Kesihatan" },
];

/** Jadual format: markah → TP (dipakai semua format jika format tiada jadual sendiri). */
export const TP_DARI_MARKAH = [
  { min: 0, max: 19, tp: 1 },
  { min: 20, max: 39, tp: 2 },
  { min: 40, max: 59, tp: 3 },
  { min: 60, max: 74, tp: 4 },
  { min: 75, max: 89, tp: 5 },
  { min: 90, max: 100, tp: 6 },
];

export const FORMAT_RENDAH: FormatPerkiraan = {
  namaFormat: "Sekolah Rendah (UASA)",
  namaPurataGred: "Gred Purata",
  lulusMin: 20,
  subjekWajibLulus: [],
  labelLulus: "MENCAPAI TAHAP MINIMUM",
  labelGagal: "BELUM MENCAPAI TAHAP MINIMUM",
  gred: GRED_UASA,
  tafsiranGP: TAFSIRAN_UASA,
  tpDariMarkah: TP_DARI_MARKAH,
  tpLabel: TP_LABEL,
  tpPenerangan: TP_PENERANGAN,
  tpMinimum: 3,
  subjek: SUBJEK_RENDAH,
};

export const FORMAT_MENENGAH: FormatPerkiraan = {
  ...FORMAT_RENDAH,
  namaFormat: "Menengah Rendah T1-T3 (UASA)",
  tpDariMarkah: TP_DARI_MARKAH,
  subjek: SUBJEK_MENENGAH,
};

export const FORMAT_MENENGAH_ATAS: FormatPerkiraan = {
  namaFormat: "Menengah Atas T4-T5",
  namaPurataGred: "Gred Purata",
  lulusMin: 40,
  subjekWajibLulus: ["BM", "SJ"],
  labelLulus: "LULUS",
  labelGagal: "TIDAK LULUS",
  gred: [
    { gred: "A+", min: 90, max: 100, mata: 0, label: "Cemerlang tertinggi" },
    { gred: "A", min: 80, max: 89, mata: 1, label: "Cemerlang tinggi" },
    { gred: "A-", min: 70, max: 79, mata: 2, label: "Cemerlang" },
    { gred: "B+", min: 65, max: 69, mata: 3, label: "Kepujian tertinggi" },
    { gred: "B", min: 60, max: 64, mata: 4, label: "Kepujian tinggi" },
    { gred: "C+", min: 55, max: 59, mata: 5, label: "Kepujian atas" },
    { gred: "C", min: 50, max: 54, mata: 6, label: "Kepujian" },
    { gred: "D", min: 45, max: 49, mata: 7, label: "Lulus atas" },
    { gred: "E", min: 40, max: 44, mata: 8, label: "Lulus" },
    { gred: "G", min: 0, max: 39, mata: 9, label: "Gagal" },
  ],
  tafsiranGP: [
    { hingga: 2.0, label: "Cemerlang" },
    { hingga: 4.0, label: "Kepujian" },
    { hingga: 6.0, label: "Baik" },
    { hingga: 8.0, label: "Lulus" },
    { hingga: 9, label: "Perlu Bimbingan" },
  ],
  tpDariMarkah: TP_DARI_MARKAH,
  tpLabel: TP_LABEL,
  tpPenerangan: TP_PENERANGAN,
  tpMinimum: 3,
  subjek: SUBJEK_MENENGAH_ATAS,
};

export const TETAPAN_LALAI: Tetapan = {
  namaSistem: "Akademik Camar",
  tahunSemasa: String(new Date().getFullYear()),
  penilaian: [
    { id: "pa1", nama: "Peperiksaan Pertengahan Tahun" },
    { id: "uasa", nama: "Peperiksaan / UASA Akhir Tahun" },
  ],
  keputusanAkhir: { kaedah: "pilih", penilaianId: "uasa", pemberat: { pa1: 40, uasa: 60 } },
  rendah: FORMAT_RENDAH,
  menengah: FORMAT_MENENGAH,
  menengahAtas: FORMAT_MENENGAH_ATAS,
};

export const TAHAP_RENDAH = ["Tahun 1", "Tahun 2", "Tahun 3", "Tahun 4", "Tahun 5", "Tahun 6"];
export const TAHAP_MENENGAH = ["Tingkatan 1", "Tingkatan 2", "Tingkatan 3", "Tingkatan 4", "Tingkatan 5"];
export const BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
export const USAHA = ["Rendah", "Sederhana", "Tinggi", "Sangat Tinggi"] as const;
