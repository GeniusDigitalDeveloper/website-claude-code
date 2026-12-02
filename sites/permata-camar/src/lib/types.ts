import type { NilaiKertas } from "./grading/kira";
import type { Band, Kategori, Peringkat, SkalaId } from "./grading/skala";

export type { Peringkat };

export interface Tetapan {
  namaSekolah: string;
  sesiSemasa: string; // cth "2026"
  alamat?: string;
  /** Versi struktur data (untuk pindahan sekali sahaja) */
  versiData?: number;
}

/** Logo sekolah untuk slip PDF — dimuat naik oleh guru/admin (akademik_logo/slip). */
export interface LogoSlip {
  /** data URL PNG/JPEG (dikecilkan, maks ~320px) */
  data: string;
  w: number;
  h: number;
  dikemaskini?: number;
}

export interface JenisPenilaian {
  id: string;
  nama: string;
  peringkat: Peringkat | "SEMUA";
  susunan: number;
  /** PEPERIKSAAN → Gred; PBD → Tahap Penguasaan (TP). Asing sepenuhnya. */
  kategori?: Kategori;
}

/** Kategori jenis penilaian (data lama tanpa medan kategori: dikesan daripada nama). */
export function kategoriJenis(j: Pick<JenisPenilaian, "id" | "nama" | "kategori"> | undefined | null): Kategori {
  if (j?.kategori) return j.kategori;
  return /\bPBD\b|pentaksiran bilik darjah/i.test(`${j?.id ?? ""} ${j?.nama ?? ""}`) ? "PBD" : "PEPERIKSAAN";
}

export interface KertasDef {
  nama: string;
  markahPenuh: number;
}

export interface Subjek {
  id: string;
  nama: string;
  kod: string;
  peringkat: Peringkat;
  tahun: number[];
  kertas: KertasDef[];
  aktif: boolean;
}

export interface Kelas {
  id: string;
  nama: string;
  peringkat: Peringkat;
  tahun: number;
  sesi: string;
  subjekIds: string[];
  guruKelas?: string;
}

export interface Pelajar {
  id: string;
  nama: string;
  noId: string;
  kelasId: string;
}

export interface EntriMarkah {
  k: NilaiKertas[];
  tp?: number | null;
}

/** Satu dokumen = satu kelas × satu jenis penilaian × satu subjek. id = `${kelasId}__${jenisId}__${subjekId}` */
export interface Markah {
  id: string;
  kelasId: string;
  jenisId: string;
  subjekId: string;
  sesi: string;
  kertas: KertasDef[];
  data: Record<string, EntriMarkah>;
  dikemaskini: string;
  oleh: string;
}

/** staf = boleh isi semua kelas; guru/warden = kelas yang ditanda sahaja */
export type Peranan = "admin" | "staf" | "guru" | "warden" | "menunggu";

export interface Pengguna {
  id: string;
  nama: string;
  email: string;
  peranan: Peranan;
  kelasIds: string[];
  /** Tarikh daftar (ISO) */
  didaftar?: string;
  /** Masuk tanpa log masuk (Mod Terbuka) — tidak disimpan */
  terbuka?: boolean;
}

export interface SkalaSimpan {
  id: SkalaId;
  bands: Band[];
}

export const markahId = (kelasId: string, jenisId: string, subjekId: string) => `${kelasId}__${jenisId}__${subjekId}`;
