import {
  analisisSubjek,
  kedudukan,
  kiraSubjek,
  ringkasMurid,
  type AnalisisSubjek,
  type Keputusan,
  type RingkasanMurid,
  type SkalaMap,
} from "./grading/kira";
import { SKALA_DEFAULT, peraturan } from "./grading/skala";
import type { EntriMarkah, Kelas, KertasDef, Markah, Pelajar, Subjek } from "./types";

export interface BarisKeputusan {
  pelajar: Pelajar;
  subjek: Record<string, Keputusan>;
  ringkasan: RingkasanMurid;
  kedudukan: number | null;
}

export interface KeputusanKelas {
  baris: BarisKeputusan[];
  analisis: Record<string, AnalisisSubjek>;
  subjek: Subjek[];
  susunanGred: string[];
  susunanTP: string[];
}

export function kiraEntri(e: EntriMarkah | undefined, kertas: KertasDef[], kelas: Kelas, skala: SkalaMap): Keputusan {
  return kiraSubjek(
    { kertas: kertas.map((_, i) => e?.k?.[i] ?? null), markahPenuh: kertas.map((k) => k.markahPenuh), tpGuru: e?.tp ?? null },
    kelas.peringkat,
    kelas.tahun,
    skala,
  );
}

export function binaKeputusanKelas(
  kelas: Kelas,
  subjek: Subjek[],
  pelajar: Pelajar[],
  markah: Markah[],
  skala: SkalaMap = SKALA_DEFAULT,
): KeputusanKelas {
  const p = peraturan(kelas.peringkat, kelas.tahun);
  const susunanGred = p.skalaGred ? skala[p.skalaGred].bands.map((b) => b.kod) : [];
  const susunanTP = ["TP6", "TP5", "TP4", "TP3", "TP2", "TP1"];
  const bySubjek = new Map(markah.map((m) => [m.subjekId, m]));
  const murid = [...pelajar].sort((a, b) => a.nama.localeCompare(b.nama, "ms"));

  const baris: BarisKeputusan[] = murid.map((m) => {
    const rec: Record<string, Keputusan> = {};
    for (const s of subjek) {
      const doc = bySubjek.get(s.id);
      rec[s.id] = kiraEntri(doc?.data?.[m.id], doc?.kertas ?? s.kertas, kelas, skala);
    }
    return { pelajar: m, subjek: rec, ringkasan: ringkasMurid(Object.values(rec)), kedudukan: null };
  });
  const ked = kedudukan(baris.map((b) => b.ringkasan.purata));
  baris.forEach((b, i) => (b.kedudukan = ked[i]));

  const analisis: Record<string, AnalisisSubjek> = {};
  for (const s of subjek) analisis[s.id] = analisisSubjek(baris.map((b) => b.subjek[s.id]));
  return { baris, analisis, subjek, susunanGred, susunanTP };
}
