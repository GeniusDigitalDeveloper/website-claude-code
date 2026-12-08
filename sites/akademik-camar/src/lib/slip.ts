import { BULAN } from "./defaults";
import type { Pelajar, Tetapan } from "./types";
import { namaSubjek, tpSetara, formatUntuk, kedudukan, kiraPeperiksaan, kiraPerkembangan, kiraTP, rekodAkhirTahun, senaraiTahun, type HasilExam, type HasilTP, type Perkembangan } from "./grading";

export interface Slip {
  pelajar: Pelajar;
  tahun: string;
  tahap: string;
  kelas: string;
  namaFormat: string;
  namaGP: string;
  namaPenilaian: string;
  bulan: string; // bulan penilaian akhir, cth "Oktober"
  exam: HasilExam;
  tp: HasilTP;
  tpLabel: Record<string, string>;
  tpMinimum: number;
  kedudukanKelas: { kedudukan: number; daripada: number } | null;
  kedudukanTahap: { kedudukan: number; daripada: number } | null;
  perkembangan: Perkembangan;
  namaSistem: string;
  namaSubjek: Record<string, string>; // kod -> nama penuh (untuk jadual perkembangan)
  sekolah: string;
  jantina: string;
  pbd: { penyataan: Record<string, string>; ulasan: Record<string, string>; usaha: Record<string, string> };
  ulasanGuruKelas: string;
  tpSetara: Record<string, number | null>; // pemetaan dalaman markah → TP (kosong jika tiada)
  tpPenerangan: Record<string, string>;
  lulusMin: number;
}

export function namaPenilaianAkhir(t: Tetapan) {
  if (t.keputusanAkhir.kaedah === "pemberat") {
    return (
      "Keputusan Akhir (pemberat: " +
      t.penilaian.map((p) => `${p.nama} ${t.keputusanAkhir.pemberat[p.id] ?? 0}%`).join(", ") +
      ")"
    );
  }
  return t.penilaian.find((p) => p.id === t.keputusanAkhir.penilaianId)?.nama ?? "Keputusan Akhir";
}

export function binaSlip(p: Pelajar, tahun: string | undefined, t: Tetapan, semua: Pelajar[]): Slip {
  const th = tahun && p.keputusan?.[tahun] ? tahun : (senaraiTahun(p).at(-1) ?? t.tahunSemasa);
  const f = formatUntuk(t, p, th);
  const r = rekodAkhirTahun(p, th, t);
  const rt = p.keputusan?.[th];
  const perkembangan = kiraPerkembangan(p, t);
  return {
    pelajar: p,
    tahun: th,
    tahap: p.keputusan?.[th]?.tahap || p.tahap,
    kelas: p.keputusan?.[th]?.kelas || p.kelas,
    namaFormat: f.namaFormat,
    namaGP: f.namaPurataGred,
    namaPenilaian: namaPenilaianAkhir(t),
    bulan: (() => {
      const b = rt?.penilaian?.[t.keputusanAkhir.penilaianId]?.bulan ?? Object.values(rt?.penilaian ?? {}).map((x) => x.bulan).filter(Boolean).at(-1);
      return b ? BULAN[b - 1] ?? "" : "";
    })(),
    exam: kiraPeperiksaan(r, f),
    tp: kiraTP(r, f),
    tpLabel: f.tpLabel,
    tpMinimum: f.tpMinimum,
    kedudukanKelas: kedudukan(semua, th, t, "kelas").get(p.id) ?? null,
    kedudukanTahap: kedudukan(semua, th, t, "tahap").get(p.id) ?? null,
    perkembangan,
    namaSistem: t.namaSistem,
    namaSubjek: Object.fromEntries([...perkembangan.subjek, ...Object.keys(r?.markah ?? {}), ...Object.keys(r?.tp ?? {})].map((k) => [k, namaSubjek(f, k)])),
    sekolah: rt?.sekolah || p.sekolah || "",
    jantina: p.jantina || "",
    pbd: { penyataan: rt?.pbd?.penyataan ?? {}, ulasan: rt?.pbd?.ulasan ?? {}, usaha: rt?.pbd?.usaha ?? {} },
    ulasanGuruKelas: rt?.ulasanGuruKelas ?? "",
    tpPenerangan: f.tpPenerangan ?? {},
    lulusMin: f.lulusMin,
    tpSetara: Object.fromEntries(Object.entries(r?.markah ?? {}).map(([k, m]) => [k, tpSetara(m, f)])),
  };
}

export const fmt = (n: number | null | undefined, dp = 2) => (n === null || n === undefined ? "-" : Number(n.toFixed(dp)).toString());
export const arahTeks = { naik: "Naik", turun: "Menurun", kekal: "Kekal", baru: "-" } as const;
export const tanda = (d: number | null) => (d === null ? "-" : `${d > 0 ? "+" : ""}${fmt(d, 1)}`);
