import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { teksKiraanGred, teksTaburanTP, type Keputusan, type SkalaMap } from "./grading/kira";
import { LABEL_KATEGORI, SKALA_DEFAULT, labelTahun, peraturan } from "./grading/skala";
import type { BarisKeputusan, KeputusanKelas } from "./keputusan";
import type { JenisPenilaian, Kelas, LogoSlip, Tetapan } from "./types";

const NAVY: [number, number, number] = [30, 41, 59];
const TEAL: [number, number, number] = [13, 148, 136];
const INDIGO: [number, number, number] = [55, 48, 163];
const MUTED: [number, number, number] = [100, 116, 139];
/** Warna slip murid (Peperiksaan & PBD) */
const MAROON: [number, number, number] = [128, 0, 0];
const EMAS: [number, number, number] = [202, 160, 60];

type RGB = [number, number, number];

/** Lukis logo (dimuat naik guru) dalam kotak putih bulat di kiri kepala. Pulangkan x permulaan teks. */
function lukisLogo(doc: jsPDF, logo: LogoSlip | null | undefined): number {
  if (!logo?.data) return 14;
  try {
    const kotak = 19, x0 = 11, y0 = 2.5, pad = 1.2;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x0, y0, kotak, kotak, 3, 3, "F");
    const ruang = kotak - pad * 2;
    const nisbah = logo.w > 0 && logo.h > 0 ? logo.w / logo.h : 1;
    const w = nisbah >= 1 ? ruang : ruang * nisbah;
    const h = nisbah >= 1 ? ruang / nisbah : ruang;
    const fmt = logo.data.startsWith("data:image/png") ? "PNG" : "JPEG";
    doc.addImage(logo.data, fmt, x0 + (kotak - w) / 2, y0 + (kotak - h) / 2, w, h, "logo-slip", "FAST");
    return x0 + kotak + 4;
  } catch {
    return 14;
  }
}

type DocAT = jsPDF & { lastAutoTable: { finalY: number } };
const akhirY = (doc: jsPDF) => (doc as DocAT).lastAutoTable.finalY;

function kepala(
  doc: jsPDF,
  tetapan: Tetapan,
  tajuk: string,
  sub: string,
  aksen: RGB,
  opt: { latar?: RGB; logo?: LogoSlip | null } = {},
) {
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(...(opt.latar ?? NAVY));
  doc.rect(0, 0, w, 24, "F");
  doc.setFillColor(...aksen);
  doc.rect(0, 24, w, 1.2, "F");
  const x = lukisLogo(doc, opt.logo);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(tetapan.namaSekolah.toUpperCase(), x, 11, { maxWidth: w - x - 10 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(tajuk, x, 18, { maxWidth: w - x - 10 });
  doc.setTextColor(...MUTED);
  doc.setFontSize(9);
  doc.text(sub, 14, 32);
  doc.setTextColor(0, 0, 0);
}

function kaki(doc: jsPDF) {
  const n = doc.getNumberOfPages();
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(`Dijana ${new Date().toLocaleString("ms-MY")}  ·  Halaman ${i}/${n}`, w - 14, h - 8, { align: "right" });
  }
}

const sel = (k: Keputusan) => (k.status === "OK" && k.peratus != null ? k.peratus.toFixed(2) : k.status === "TH" ? "TH" : k.status === "RALAT" ? "RALAT" : "-");

function tandatangan(doc: jsPDF, yMin: number) {
  const y = Math.max(yMin + 16, 250);
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9);
  doc.line(14, y, 74, y);
  doc.line(136, y, 196, y);
  doc.text("Tandatangan Guru Kelas", 14, y + 5);
  doc.text("Tandatangan Ibu Bapa / Penjaga", 136, y + 5);
}

function nota(doc: jsPDF, y: number, baris: string[]) {
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  for (const n of baris.filter(Boolean)) {
    const lines = doc.splitTextToSize(n, doc.internal.pageSize.getWidth() - 28);
    doc.text(lines, 14, y);
    y += lines.length * 3.5;
  }
  return y;
}

/**
 * Slip murid — satu halaman setiap murid.
 *  Peperiksaan: Markah (%), Gred, Tafsiran Gred (tiada TP)
 *  PBD: Laporan Tahap Penguasaan — (Markah % untuk Rendah), TP, Tafsiran TP (tiada gred)
 */
export function pdfSlip(
  tetapan: Tetapan,
  kelas: Kelas,
  jenis: JenisPenilaian,
  kk: KeputusanKelas,
  murid: BarisKeputusan[],
  skala: SkalaMap = SKALA_DEFAULT,
  logo?: LogoSlip | null,
): jsPDF {
  const pbd = kk.kategori === "PBD";
  const p = peraturan(kelas.peringkat, kelas.tahun, kk.kategori);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const jumlahMurid = kk.baris.length;
  const tajuk = pbd ? `LAPORAN TAHAP PENGUASAAN (PBD) — ${jenis.nama.toUpperCase()}` : `SLIP KEPUTUSAN PEPERIKSAAN — ${jenis.nama.toUpperCase()}`;

  murid.forEach((b, idx) => {
    if (idx > 0) doc.addPage();
    kepala(doc, tetapan, tajuk, `Sesi ${kelas.sesi}`, EMAS, { latar: MAROON, logo });
    autoTable(doc, {
      startY: 36,
      theme: "plain",
      styles: { fontSize: 10, cellPadding: 1.2 },
      columnStyles: { 0: { cellWidth: 32, textColor: MUTED }, 1: { fontStyle: "bold" } },
      body: [
        ["Nama", b.pelajar.nama],
        ["No. ID", b.pelajar.noId || "-"],
        ["Kelas", `${kelas.nama} (${labelTahun(kelas.peringkat, kelas.tahun)})`],
      ],
    });

    let head: string[][];
    let body: (string | number)[][];
    let colStyles: Record<number, object>;
    if (!pbd) {
      head = p.skalaGred ? [["Bil", "Mata Pelajaran", "Markah (%)", "Gred", "Tafsiran"]] : [["Bil", "Mata Pelajaran", "Markah (%)"]];
      body = kk.subjek.map((s, i) => {
        const k = b.subjek[s.id];
        return p.skalaGred ? [i + 1, s.nama, sel(k), k.gred ?? (k.status === "TH" ? "TH" : "-"), k.gredTafsiran ?? "-"] : [i + 1, s.nama, sel(k)];
      });
      colStyles = { 0: { halign: "center", cellWidth: 10 }, 2: { halign: "center", cellWidth: 26 }, 3: { halign: "center", cellWidth: 16, fontStyle: "bold" } };
    } else if (p.adaMarkah) {
      head = [["Bil", "Mata Pelajaran", "Markah (%)", "TP", "Tafsiran Tahap Penguasaan"]];
      body = kk.subjek.map((s, i) => {
        const k = b.subjek[s.id];
        return [i + 1, s.nama, sel(k), k.tp ? `TP${k.tp}` : "-", k.tpTafsiran ?? "-"];
      });
      colStyles = { 0: { halign: "center", cellWidth: 10 }, 2: { halign: "center", cellWidth: 24 }, 3: { halign: "center", cellWidth: 15, fontStyle: "bold" } };
    } else {
      head = [["Bil", "Mata Pelajaran", "TP", "Tafsiran Tahap Penguasaan"]];
      body = kk.subjek.map((s, i) => {
        const k = b.subjek[s.id];
        return [i + 1, s.nama, k.tp ? `TP${k.tp}` : "-", k.tpTafsiran ?? "-"];
      });
      colStyles = { 0: { halign: "center", cellWidth: 10 }, 2: { halign: "center", cellWidth: 15, fontStyle: "bold" } };
    }
    autoTable(doc, {
      startY: akhirY(doc) + 4,
      head,
      body,
      theme: "grid",
      headStyles: { fillColor: MAROON, textColor: 255, fontStyle: "bold", halign: "center" },
      styles: { fontSize: 9, cellPadding: 1.8, lineColor: [203, 213, 225], lineWidth: 0.2 },
      columnStyles: colStyles,
    });

    const r = b.ringkasan;
    const ring: [string, string][] = pbd
      ? [
          ["Bilangan subjek dinilai", String(Object.values(b.subjek).filter((x) => x.tp != null).length)],
          ["Taburan TP", teksTaburanTP(r.kiraanTP) || "-"],
        ]
      : [
          ["Bilangan subjek diambil", String(r.bilSubjek)],
          ["Purata markah", r.purata != null ? `${r.purata.toFixed(2)}%` : "-"],
          ...(p.skalaGred ? ([["Pencapaian gred", teksKiraanGred(r.kiraanGred, kk.susunanGred) || "-"]] as [string, string][]) : []),
          ["Kedudukan dalam kelas", b.kedudukan ? `${b.kedudukan} / ${jumlahMurid}` : "-"],
        ];
    autoTable(doc, {
      startY: akhirY(doc) + 5,
      theme: "plain",
      styles: { fontSize: 10, cellPadding: 1.2 },
      columnStyles: { 0: { cellWidth: 55, textColor: MUTED }, 1: { fontStyle: "bold" } },
      body: ring,
    });

    const y = nota(doc, akhirY(doc) + 6, pbd
      ? [
          p.adaMarkah ? "Markah (%) = (Markah diperoleh ÷ Markah penuh) × 100, dibundarkan ke nombor bulat sebelum TP ditentukan." : "",
          p.skalaTP ? `TP: ${skala[p.skalaTP].nama}. ${skala[p.skalaTP].nota}` : "TP ditentukan oleh guru berdasarkan bukti pembelajaran dan Standard Prestasi DSKP.",
        ]
      : [
          "Markah (%) = (Markah diperoleh ÷ Markah penuh) × 100, dibundarkan ke nombor bulat sebelum gred ditentukan. TH = Tidak hadir.",
          p.skalaGred ? `Skala gred: ${skala[p.skalaGred].nama}. ${skala[p.skalaGred].nota}` : "Tiada jadual gred bagi tahun ini; markah dilaporkan dalam peratus.",
        ]);
    tandatangan(doc, y);
  });
  kaki(doc);
  return doc;
}

/** Laporan kelas (landskap): jadual keputusan + analisis. Peperiksaan → gred; PBD → TP. */
export function pdfLaporanKelas(tetapan: Tetapan, kelas: Kelas, jenis: JenisPenilaian, kk: KeputusanKelas, logo?: LogoSlip | null): jsPDF {
  const pbd = kk.kategori === "PBD";
  const p = peraturan(kelas.peringkat, kelas.tahun, kk.kategori);
  const adaGred = !!p.skalaGred;
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const sub = `Kelas ${kelas.nama} (${labelTahun(kelas.peringkat, kelas.tahun)})  ·  ${LABEL_KATEGORI[kk.kategori].pendek}: ${jenis.nama}  ·  Sesi ${kelas.sesi}`;
  const aksen = pbd ? TEAL : INDIGO;
  kepala(doc, tetapan, pbd ? "LAPORAN TAHAP PENGUASAAN KELAS (PBD)" : "LAPORAN KEPUTUSAN PEPERIKSAAN KELAS", sub, aksen, { logo });

  // lajur setiap subjek
  const subKol = pbd ? (p.adaMarkah ? ["%", "TP"] : ["TP"]) : adaGred ? ["%", "G"] : ["%"];
  const head1: object[] = [
    { content: "Bil", rowSpan: 2 },
    { content: "Nama Murid", rowSpan: 2 },
    ...kk.subjek.map((s) => ({ content: s.kod, colSpan: subKol.length })),
    ...(pbd ? [{ content: "Taburan TP", rowSpan: 2 }] : [{ content: "Purata", rowSpan: 2 }, ...(adaGred ? [{ content: "Gred", rowSpan: 2 }] : []), { content: "Ked.", rowSpan: 2 }]),
  ];
  const head2 = kk.subjek.flatMap(() => subKol);
  const body = kk.baris.map((b, i) => [
    i + 1,
    b.pelajar.nama,
    ...kk.subjek.flatMap((s) => {
      const k = b.subjek[s.id];
      return subKol.map((c) => {
        if (c === "%") return k.status === "OK" && k.peratus != null ? String(Math.round(k.peratus)) : k.status === "TH" ? "TH" : "-";
        if (c === "G") return k.gred ?? "-";
        return k.tp ? String(k.tp) : "-";
      });
    }),
    ...(pbd
      ? [teksTaburanTP(b.ringkasan.kiraanTP) || "-"]
      : [b.ringkasan.purata != null ? b.ringkasan.purata.toFixed(2) : "-", ...(adaGred ? [teksKiraanGred(b.ringkasan.kiraanGred, kk.susunanGred) || "-"] : []), b.kedudukan ?? "-"]),
  ]);
  const n = kk.subjek.length * subKol.length;
  const fs = n > 24 ? 5.5 : n > 16 ? 6.5 : 7.5;
  autoTable(doc, {
    startY: 36,
    head: [head1 as never, head2],
    body,
    theme: "grid",
    headStyles: { fillColor: NAVY, textColor: 255, halign: "center", valign: "middle", fontSize: fs },
    styles: { fontSize: fs, cellPadding: 0.9, halign: "center", lineColor: [203, 213, 225], lineWidth: 0.15 },
    columnStyles: { 1: { halign: "left", cellWidth: 48 } },
  });

  doc.addPage();
  kepala(doc, tetapan, pbd ? "ANALISIS TAHAP PENGUASAAN" : "ANALISIS GRED", sub, aksen, { logo });
  const kol = pbd ? kk.susunanTP : kk.susunanGred;
  const headA = pbd
    ? [["Subjek", "Calon", "Dinilai", ...(p.adaMarkah ? ["Purata %"] : []), ...kol]]
    : [["Subjek", "Calon", "Ambil", "TH", "Purata %", "Tinggi", "Rendah", ...kol]];
  autoTable(doc, {
    startY: 36,
    head: headA,
    body: kk.subjek.map((s) => {
      const a = kk.analisis[s.id];
      const dinilai = Object.values(a.tp).reduce((x, y) => x + y, 0);
      return pbd
        ? [s.nama, a.calon, dinilai, ...(p.adaMarkah ? [a.purata?.toFixed(2) ?? "-"] : []), ...kol.map((k) => a.tp[k] ?? 0)]
        : [s.nama, a.calon, a.ambil, a.th, a.purata?.toFixed(2) ?? "-", a.tertinggi?.toFixed(2) ?? "-", a.terendah?.toFixed(2) ?? "-", ...kol.map((k) => a.gred[k] ?? 0)];
    }),
    theme: "grid",
    headStyles: { fillColor: aksen, textColor: 255, halign: "center" },
    styles: { fontSize: 8, halign: "center", cellPadding: 1.2, lineColor: [203, 213, 225], lineWidth: 0.15 },
    columnStyles: { 0: { halign: "left", cellWidth: 60 } },
  });
  kaki(doc);
  return doc;
}
