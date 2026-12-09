/* ══════════════════════════════════════════════════════════════
   WARNA KEPUTUSAN — dikongsi oleh paparan skrin, cetak, PDF, Word & Excel.
   Hijau = cemerlang/lulus, teal = kepujian, biru = baik, kuning = sederhana,
   oren = lulus minimum, merah = gagal / belum capai. Hex tanpa "#".
   ══════════════════════════════════════════════════════════════ */
import type { JalurGred } from "./types";

export interface Warna {
  teks: string;
  latar: string;
}

export const WARNA = {
  hijauTua: { teks: "166534", latar: "BBF7D0" },
  hijau: { teks: "15803D", latar: "DCFCE7" },
  teal: { teks: "0F766E", latar: "CCFBF1" },
  biru: { teks: "1D4ED8", latar: "DBEAFE" },
  kuning: { teks: "A16207", latar: "FEF9C3" },
  oren: { teks: "C2410C", latar: "FFEDD5" },
  merah: { teks: "B91C1C", latar: "FEE2E2" },
  kelabu: { teks: "4B5563", latar: "F3F4F6" },
  hitam: { teks: "111111", latar: "FFFFFF" },
  krimson: { teks: "8E1B3A", latar: "F7E6EA" },
} satisfies Record<string, Warna>;

export const hex = (w: Warna | null | undefined, bahagian: "teks" | "latar" = "teks") => (w ? `#${w[bahagian]}` : undefined);
export const rgb = (h: string): [number, number, number] => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];

/** Gred → warna ikut huruf asas. `lulus === false` sentiasa merah. */
export function warnaGred(gred: string | null | undefined, lulus?: boolean | null): Warna {
  if (!gred || gred === "-" ) return WARNA.kelabu;
  if (gred === "TH") return WARNA.kelabu;
  if (lulus === false) return WARNA.merah;
  switch (gred.replace(/[+-]/g, "").toUpperCase()) {
    case "A":
      return WARNA.hijau;
    case "B":
      return WARNA.teal;
    case "C":
      return WARNA.biru;
    case "D":
      return WARNA.kuning;
    case "E":
      return WARNA.oren;
    default:
      return WARNA.merah; // F, G
  }
}

/** Cemerlang = gred keluarga A (ditebalkan pada markah). */
export const cemerlang = (gred: string | null | undefined) => !!gred && gred.replace(/[+-]/g, "").toUpperCase() === "A";

/** Gred bagi sebarang peratus (cth purata keseluruhan) ikut jadual format. */
export function gredPeratus(n: number | null | undefined, jadual: JalurGred[]): JalurGred | null {
  if (typeof n !== "number") return null;
  const v = Math.round(n);
  return jadual.find((g) => v >= g.min && v <= g.max) ?? null;
}

export function warnaPeratus(n: number | null | undefined, jadual: JalurGred[], lulusMin: number): Warna {
  if (typeof n !== "number") return WARNA.kelabu;
  return warnaGred(gredPeratus(n, jadual)?.gred, n >= lulusMin);
}

export function warnaUsaha(u: string | null | undefined): Warna | null {
  const x = (u ?? "").toLowerCase();
  if (x.includes("sangat")) return WARNA.hijauTua;
  if (x.includes("tinggi")) return WARNA.hijau;
  if (x.includes("sederhana")) return WARNA.kuning;
  if (x.includes("rendah")) return WARNA.merah;
  return null;
}

export function warnaTP(tp: number | null | undefined, minimum = 3): Warna {
  if (typeof tp !== "number") return WARNA.kelabu;
  if (tp < minimum) return WARNA.merah;
  if (tp >= 5) return WARNA.hijau;
  if (tp === 4) return WARNA.teal;
  return WARNA.biru;
}

/** Tafsiran gred purata / label pencapaian → warna. */
export function warnaTafsiran(label: string | null | undefined): Warna {
  const x = (label ?? "").toLowerCase();
  if (!x || x === "-") return WARNA.kelabu;
  if (x.includes("gagal") || x.includes("belum") || x.includes("bimbingan") || x.includes("tidak")) return WARNA.merah;
  if (x.includes("cemerlang")) return WARNA.hijau;
  if (x.includes("kepujian")) return WARNA.teal;
  if (x.includes("baik")) return WARNA.biru;
  if (x.includes("memuaskan")) return WARNA.kuning;
  return WARNA.oren; // lulus / mencapai tahap minimum
}

export function warnaStatus(lulus: boolean | null | undefined): Warna {
  return lulus === true ? WARNA.hijau : lulus === false ? WARNA.merah : WARNA.kelabu;
}

export function warnaArah(arah: string | null | undefined): Warna | null {
  return arah === "naik" ? WARNA.hijau : arah === "turun" ? WARNA.merah : arah === "kekal" ? WARNA.biru : null;
}

/** Analisis gred "1[A+] 2[A] …" sebagai senarai berwarna. */
export function analisisGred(bilGred: Record<string, number>, jadual: JalurGred[], lulusMin: number) {
  return Object.entries(bilGred)
    .filter(([, n]) => n)
    .map(([g, n]) => {
      const j = jadual.find((x) => x.gred === g);
      return { teks: `${n}[${g}]`, gred: g, warna: warnaGred(g, j ? j.max >= lulusMin : null) };
    });
}

export const TAJUK_DOKUMEN = "Akademik Permata Camar — Keputusan Akhir";
