export type Peringkat = "rendah" | "menengah";

/** Markah satu subjek: nombor 0-100, "TH" (tidak hadir) atau null (tiada). */
export type Markah = number | "TH" | null;

/** Rekod satu penilaian (cth UASA Akhir Tahun) bagi satu tahun. */
export interface RekodPenilaian {
  markah: Record<string, Markah>; // kod subjek -> markah peperiksaan
  tp: Record<string, number | null>; // kod subjek -> Tahap Penguasaan 1-6 (BERASINGAN daripada markah)
  bulan?: number; // bulan peperiksaan / data dimasukkan (1-12)
  disimpan?: number; // masa terakhir disimpan (ms)
}

/** Semua penilaian dalam satu tahun + tahap/kelas pelajar pada tahun itu. */
export type Usaha = "Rendah" | "Sederhana" | "Tinggi" | "Sangat Tinggi";

/** Maklumat Pelaporan PBD (Pentaksiran Bilik Darjah) akhir tahun bagi setiap subjek. */
export interface RekodPBD {
  penyataan?: Record<string, string>; // kod -> penyataan tahap penguasaan
  ulasan?: Record<string, string>; // kod -> ulasan guru mata pelajaran
  usaha?: Record<string, Usaha | "">; // kod -> usaha murid
}

export interface RekodTahun {
  tahap?: string; // cth "Tahun 4" / "Tingkatan 2"
  kelas?: string;
  sekolah?: string;
  penilaian: Record<string, RekodPenilaian>; // id penilaian -> rekod
  pbd?: RekodPBD;
  ulasanGuruKelas?: string;
}

export interface Pelajar {
  id: string;
  nama: string;
  peringkat: Peringkat;
  tahap: string; // tahap semasa
  kelas: string; // kelas semasa
  sekolah?: string; // sekolah semasa (cth SK Sungai Soi)
  jantina?: "Lelaki" | "Perempuan" | "";
  keputusan: Record<string, RekodTahun>; // "2026" -> rekod tahun
  catatan?: string;
  updatedAt?: number;
  updatedBy?: string;
}

export interface Subjek {
  kod: string;
  nama: string;
}

export interface JalurGred {
  gred: string;
  min: number;
  max: number;
  mata: number; // mata gred (lebih kecil = lebih baik) untuk GPS/GPMP
  label: string;
}

export interface FormatPerkiraan {
  namaFormat: string; // cth "KSSR / UASA" atau "KSSM"
  gred: JalurGred[];
  namaPurataGred: string; // "GPS" / "Gred Purata"
  lulusMin: number; // markah minimum lulus / mencapai tahap minimum
  /** Subjek yang WAJIB lulus untuk keputusan LULUS (cth BM & Sejarah bagi T4-5). Kosong = semua subjek. */
  subjekWajibLulus: string[];
  labelLulus: string; // cth "LULUS" / "MENCAPAI TAHAP MINIMUM"
  labelGagal: string; // cth "TIDAK LULUS" / "BELUM MENCAPAI TAHAP MINIMUM"
  /** Pemetaan cadangan markah -> TP (analisis dalaman sahaja, BUKAN TP rasmi). Kosong = tidak dipapar. */
  tpDariMarkah: { min: number; max: number; tp: number }[];
  /** Tafsiran purata gred keseluruhan (GPS/GPMP): had atas -> label */
  tafsiranGP: { hingga: number; label: string }[];
  tpLabel: Record<string, string>; // "1".."6" -> tafsiran umum
  tpPenerangan: Record<string, string>; // "1".."6" -> penerangan ringkas
  tpMinimum: number; // TP minimum dikira "menguasai" (lazimnya 3)
  subjek: Subjek[];
}

export interface Penilaian {
  id: string; // cth "uasa"
  nama: string; // cth "UASA Akhir Tahun"
}

export interface Tetapan {
  namaSistem: string;
  tahunSemasa: string;
  penilaian: Penilaian[];
  /** Cara kira keputusan akhir tahun: penilaian terpilih, atau purata berpemberat. */
  keputusanAkhir: { kaedah: "pilih" | "pemberat"; penilaianId: string; pemberat: Record<string, number> };
  rendah: FormatPerkiraan; // Tahun 1-6 (UASA)
  menengah: FormatPerkiraan; // Tingkatan 1-3 (UASA)
  menengahAtas: FormatPerkiraan; // Tingkatan 4-5
  updatedAt?: number;
}
