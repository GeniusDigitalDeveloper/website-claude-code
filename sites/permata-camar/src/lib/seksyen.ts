import { FileSpreadsheet, GraduationCap, LayoutDashboard, type LucideIcon, Printer, School, Settings, ShieldCheck, Users, BookOpenCheck } from "lucide-react";

/** Identiti visual setiap bahagian sistem (warna + ikon). Warna dari token CSS --s-*. */
export interface Seksyen {
  id: string;
  nama: string;
  warna: string; // warna utama (teks/ikon/aksen) — kontras ≥ 4.5:1 atas putih
  lembut: string; // latar lembut
  ikon: LucideIcon;
}

export const SEKSYEN: Record<string, Seksyen> = {
  utama: { id: "utama", nama: "Utama", warna: "var(--s-utama)", lembut: "#dbeafe", ikon: LayoutDashboard },
  rendah: { id: "rendah", nama: "Sekolah Rendah", warna: "var(--s-rendah)", lembut: "#ccfbf1", ikon: School },
  menengah: { id: "menengah", nama: "Sekolah Menengah", warna: "var(--s-menengah)", lembut: "#ede9fe", ikon: GraduationCap },
  kelas: { id: "kelas", nama: "Kelas", warna: "var(--s-utama)", lembut: "#dbeafe", ikon: BookOpenCheck },
  excel: { id: "excel", nama: "Excel", warna: "var(--s-excel)", lembut: "#dcfce7", ikon: FileSpreadsheet },
  keputusan: { id: "keputusan", nama: "Keputusan & Laporan", warna: "var(--s-keputusan)", lembut: "#fef3c7", ikon: Printer },
  tetapan: { id: "tetapan", nama: "Tetapan", warna: "var(--s-tetapan)", lembut: "#e2e8f0", ikon: Settings },
  pengguna: { id: "pengguna", nama: "Pengguna", warna: "var(--s-pengguna)", lembut: "#ffe4e6", ikon: Users },
  admin: { id: "admin", nama: "Admin", warna: "var(--s-tetapan)", lembut: "#e2e8f0", ikon: ShieldCheck },
};

/** Seksyen ikut laluan. Halaman kelas/markah ikut warna peringkat kelas jika diberi. */
export function seksyenUntuk(path: string, peringkat?: "RENDAH" | "MENENGAH"): Seksyen {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/") return SEKSYEN.utama;
  if (p.startsWith("/rendah")) return SEKSYEN.rendah;
  if (p.startsWith("/menengah")) return SEKSYEN.menengah;
  if (p.startsWith("/excel")) return SEKSYEN.excel;
  if (p.startsWith("/keputusan")) return SEKSYEN.keputusan;
  if (p.startsWith("/tetapan")) return SEKSYEN.tetapan;
  if (p.startsWith("/pengguna")) return SEKSYEN.pengguna;
  if (p.startsWith("/admin")) return SEKSYEN.admin;
  if (p.startsWith("/kelas") || p.startsWith("/markah")) return peringkat === "MENENGAH" ? SEKSYEN.menengah : peringkat === "RENDAH" ? SEKSYEN.rendah : SEKSYEN.kelas;
  return SEKSYEN.utama;
}
