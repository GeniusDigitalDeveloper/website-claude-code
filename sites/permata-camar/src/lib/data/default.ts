import type { JenisPenilaian, Subjek, Tetapan } from "../types";

const K1 = [{ nama: "Kertas 1", markahPenuh: 100 }];
const K2 = (a: number, b: number) => [
  { nama: "Kertas 1", markahPenuh: a },
  { nama: "Kertas 2", markahPenuh: b },
];

type Def = [kod: string, nama: string, tahun: number[], kertas?: { nama: string; markahPenuh: number }[]];

const T16 = [1, 2, 3, 4, 5, 6];
const T46 = [4, 5, 6];
const F13 = [1, 2, 3];
const F15 = [1, 2, 3, 4, 5];
const F45 = [4, 5];

/** KSSR — Sekolah Rendah */
const RENDAH: Def[] = [
  ["BM", "Bahasa Melayu", T16, K2(100, 100)],
  ["BI", "Bahasa Inggeris", T16, K2(100, 100)],
  ["MT", "Matematik", T16],
  ["SN", "Sains", T16],
  ["PI", "Pendidikan Islam", T16],
  ["PM", "Pendidikan Moral", T16],
  ["BA", "Bahasa Arab", T16],
  ["JAWI", "Jawi", T16],
  ["SEJ", "Sejarah", T46],
  ["RBT", "Reka Bentuk dan Teknologi", T46],
  ["TMK", "Teknologi Maklumat dan Komunikasi", T46],
  ["PJ", "Pendidikan Jasmani", T16],
  ["PK", "Pendidikan Kesihatan", T16],
  ["PSV", "Pendidikan Seni Visual", T16],
  ["MZ", "Pendidikan Muzik", T16],
  ["BC", "Bahasa Cina", T16],
  ["BT", "Bahasa Tamil", T16],
  ["BIB", "Bahasa Iban", T16],
  ["BKD", "Bahasa Kadazandusun", T16],
];

/** KSSM — Sekolah Menengah */
const MENENGAH: Def[] = [
  // Teras
  ["BM", "Bahasa Melayu", F15, K2(100, 100)],
  ["BI", "Bahasa Inggeris", F15, K2(100, 100)],
  ["MT", "Matematik", F15, K2(100, 100)],
  ["SN", "Sains", F15, K2(100, 100)],
  ["SEJ", "Sejarah", F15],
  ["PI", "Pendidikan Islam", F15],
  ["PM", "Pendidikan Moral", F15],
  ["PJK", "Pendidikan Jasmani dan Kesihatan", F15],
  // Menengah Rendah
  ["GEO", "Geografi", F15],
  ["RBT", "Reka Bentuk dan Teknologi", F13],
  ["ASK", "Asas Sains Komputer", F13],
  ["PSV", "Pendidikan Seni Visual", F15],
  ["MZ", "Pendidikan Muzik", F15],
  ["BA", "Bahasa Arab", F15],
  ["BC", "Bahasa Cina", F15],
  ["BT", "Bahasa Tamil", F15],
  ["BIB", "Bahasa Iban", F15],
  ["BKD", "Bahasa Kadazandusun", F15],
  // Elektif Menengah Atas
  ["MTT", "Matematik Tambahan", F45, K2(100, 100)],
  ["FIZ", "Fizik", F45, K2(100, 100)],
  ["KIM", "Kimia", F45, K2(100, 100)],
  ["BIO", "Biologi", F45, K2(100, 100)],
  ["STB", "Sains Tambahan", F45],
  ["SK", "Sains Komputer", F45],
  ["PP", "Prinsip Perakaunan", F45],
  ["EKO", "Ekonomi", F45],
  ["PNG", "Perniagaan", F45],
  ["TSI", "Tasawwur Islam", F45],
  ["PQS", "Pendidikan Al-Quran dan As-Sunnah", F45],
  ["PSI", "Pendidikan Syariah Islamiah", F45],
  ["MANA", "Manahij Al-Ulum Al-Islamiah", F45],
  ["ADAB", "Al-Adab Wa Al-Balaghah", F45],
  ["USUL", "Usul Al-Din", F45],
  ["KMK", "Kesusasteraan Melayu Komunikatif", F45],
  ["LIT", "Literature in English", F45],
  ["GKT", "Grafik Komunikasi Teknikal", F45],
  ["RC", "Reka Cipta", F45],
  ["LK", "Lukisan Kejuruteraan", F45],
  ["AK", "Asas Kelestarian", F45],
  ["SS", "Sains Sukan", F45],
  ["SRT", "Sains Rumah Tangga", F45],
  ["PTN", "Pertanian", F45],
];

function bina(peringkat: "RENDAH" | "MENENGAH", defs: Def[]): Subjek[] {
  const p = peringkat === "RENDAH" ? "R" : "M";
  return defs.map(([kod, nama, tahun, kertas]) => ({
    id: `${p}-${kod}`,
    kod,
    nama,
    peringkat,
    tahun,
    kertas: kertas ?? K1,
    aktif: true,
  }));
}

export const SUBJEK_DEFAULT: Subjek[] = [...bina("RENDAH", RENDAH), ...bina("MENENGAH", MENENGAH)];

export const JENIS_DEFAULT: JenisPenilaian[] = [
  // Peperiksaan → Gred
  { id: "UB1", nama: "Ujian Bulanan 1", peringkat: "SEMUA", susunan: 1, kategori: "PEPERIKSAAN" },
  { id: "UB2", nama: "Ujian Bulanan 2", peringkat: "SEMUA", susunan: 2, kategori: "PEPERIKSAAN" },
  { id: "PPT", nama: "Peperiksaan Pertengahan Tahun", peringkat: "SEMUA", susunan: 3, kategori: "PEPERIKSAAN" },
  { id: "UASA", nama: "Ujian Akhir Sesi Akademik (UASA)", peringkat: "SEMUA", susunan: 4, kategori: "PEPERIKSAAN" },
  { id: "PAT", nama: "Peperiksaan Akhir Tahun", peringkat: "SEMUA", susunan: 5, kategori: "PEPERIKSAAN" },
  { id: "PCSPM", nama: "Percubaan SPM", peringkat: "MENENGAH", susunan: 6, kategori: "PEPERIKSAAN" },
  // Pentaksiran Bilik Darjah → Tahap Penguasaan (TP)
  { id: "PBD1", nama: "PBD Pertengahan Tahun", peringkat: "SEMUA", susunan: 11, kategori: "PBD" },
  { id: "PBD", nama: "PBD Akhir Tahun", peringkat: "SEMUA", susunan: 12, kategori: "PBD" },
];

export const TETAPAN_DEFAULT: Tetapan = {
  namaSekolah: "PERMATA CAMAR",
  sesiSemasa: String(new Date().getFullYear()),
};
