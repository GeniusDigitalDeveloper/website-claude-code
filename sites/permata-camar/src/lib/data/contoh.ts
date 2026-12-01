import { getStore, type Tulis } from "../store";
import { peraturan } from "../grading/skala";
import type { Kelas, Markah, Pelajar, Subjek } from "../types";
import { markahId } from "../types";
import { SUBJEK_DEFAULT } from "./default";

/** Subjek yang ditanda secara default semasa cipta kelas baharu. */
const TIDAK_DEFAULT = new Set(["BC", "BT", "BIB", "BKD", "PM"]);
const ELEKTIF_MA = new Set(["MTT", "FIZ", "KIM", "BIO", "STB", "SK", "PP", "EKO", "PNG", "TSI", "PQS", "PSI", "MANA", "ADAB", "USUL", "KMK", "LIT", "GKT", "RC", "LK", "AK", "SS", "SRT", "PTN"]);

export function subjekUntuk(subjek: Subjek[], peringkat: Kelas["peringkat"], tahun: number) {
  return subjek.filter((s) => s.aktif && s.peringkat === peringkat && s.tahun.includes(tahun));
}

export function subjekDefaultKelas(subjek: Subjek[], peringkat: Kelas["peringkat"], tahun: number): string[] {
  return subjekUntuk(subjek, peringkat, tahun)
    .filter((s) => !TIDAK_DEFAULT.has(s.kod) && !(peringkat === "MENENGAH" && ELEKTIF_MA.has(s.kod)))
    .map((s) => s.id);
}

const NAMA = [
  "AHMAD FARHAN BIN ISMAIL", "NUR AISYAH BINTI ROSLAN", "MUHAMMAD HAFIZ BIN KAMAL", "SITI MARIAM BINTI YUSOF",
  "ADAM HARIZ BIN ZULKIFLI", "NUR IMAN SOFEA BINTI AZMAN", "MUHAMMAD AQIL BIN RAHIM", "AINUL MARDHIAH BINTI HASSAN",
  "DANIEL HAKIMI BIN OSMAN", "FATIMAH AZ-ZAHRA BINTI SALLEH",
];

/** Penjana nombor rawak tetap (supaya data contoh sama setiap kali). */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export async function isiDataContoh() {
  const st = getStore();
  const sesi = String(new Date().getFullYear());
  const kelas: Kelas[] = [
    { id: "contoh-r2", nama: "2 Cemerlang", peringkat: "RENDAH", tahun: 2, sesi, subjekIds: [] },
    { id: "contoh-r5", nama: "5 Bestari", peringkat: "RENDAH", tahun: 5, sesi, subjekIds: [] },
    { id: "contoh-m2", nama: "2 Amanah", peringkat: "MENENGAH", tahun: 2, sesi, subjekIds: [] },
    { id: "contoh-m4", nama: "4 Sains Tulen", peringkat: "MENENGAH", tahun: 4, sesi, subjekIds: [] },
  ];
  const ops: Tulis[] = [];
  const r = rng(42);
  kelas.forEach((k, ki) => {
    const sub = subjekDefaultKelas(SUBJEK_DEFAULT, k.peringkat, k.tahun).slice(0, 6);
    if (k.id === "contoh-m4") sub.push("M-FIZ", "M-KIM", "M-BIO");
    k.subjekIds = sub;
    ops.push({ col: "kelas", id: k.id, data: k });
    const murid: Pelajar[] = NAMA.slice(0, 8).map((nama, i) => ({
      id: `${k.id}-m${i + 1}`,
      nama,
      noId: `${String(14 - k.tahun - (k.peringkat === "MENENGAH" ? 6 : 0)).padStart(2, "0")}0${(i % 9) + 1}1${ki}1001${i}`.slice(0, 12),
      kelasId: k.id,
    }));
    murid.forEach((m) => ops.push({ col: "pelajar", id: m.id, data: m }));
    const pbd = peraturan(k.peringkat, k.tahun, "PBD");
    for (const sid of sub) {
      const s = SUBJEK_DEFAULT.find((x) => x.id === sid)!;
      const data: Markah["data"] = {};
      murid.forEach((m, i) => {
        const kebolehan = 0.35 + ((i * 7) % 10) / 15;
        data[m.id] = {
          k: s.kertas.map((kt) => {
            if (i === 7 && sid === sub[1]) return "TH";
            const v = Math.max(0, Math.min(1, kebolehan + (r() - 0.5) * 0.25));
            return Math.round(v * kt.markahPenuh);
          }),
          tp: null,
        };
      });
      const id = markahId(k.id, "UASA", sid);
      ops.push({ col: "markah", id, data: { kelasId: k.id, jenisId: "UASA", subjekId: sid, sesi, kertas: s.kertas, data, dikemaskini: new Date().toISOString(), oleh: "Data contoh" } });
      // PBD Akhir Tahun (asing daripada peperiksaan)
      const dataPBD: Markah["data"] = {};
      murid.forEach((m, i) => {
        const kebolehan = 0.35 + ((i * 7) % 10) / 15;
        dataPBD[m.id] = pbd.adaMarkah
          ? { k: s.kertas.map((kt) => Math.round(Math.max(0, Math.min(1, kebolehan + (r() - 0.5) * 0.2)) * kt.markahPenuh)), tp: null }
          : { k: [], tp: Math.min(6, Math.max(1, Math.round(kebolehan * 6))) };
      });
      ops.push({ col: "markah", id: markahId(k.id, "PBD", sid), data: { kelasId: k.id, jenisId: "PBD", subjekId: sid, sesi, kertas: pbd.adaMarkah ? s.kertas : [], data: dataPBD, dikemaskini: new Date().toISOString(), oleh: "Data contoh" } });
    }
  });
  await st.batch(ops);
}
