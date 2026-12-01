import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { teksKiraanGred, type Keputusan, type SkalaMap } from "./grading/kira";
import { SKALA_DEFAULT, labelTahun, peraturan } from "./grading/skala";
import type { BarisKeputusan, KeputusanKelas } from "./keputusan";
import type { JenisPenilaian, Kelas, Tetapan } from "./types";

const NAVY: [number, number, number] = [30, 41, 59];
const TEAL: [number, number, number] = [13, 148, 136];
const MUTED: [number, number, number] = [100, 116, 139];

function kepala(doc: jsPDF, tetapan: Tetapan, tajuk: string, sub: string) {
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, w, 24, "F");
  doc.setFillColor(...TEAL);
  doc.rect(0, 24, w, 1.2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(tetapan.namaSekolah.toUpperCase(), 14, 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(tajuk, 14, 18);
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

const sel = (k: Keputusan) => (k.status === "OK" ? k.peratus!.toFixed(2) : k.status === "TH" ? "TH" : k.status === "RALAT" ? "RALAT" : "-");

/** Slip keputusan: satu halaman setiap murid. */
export function pdfSlip(
  tetapan: Tetapan,
  kelas: Kelas,
  jenis: JenisPenilaian,
  kk: KeputusanKelas,
  murid: BarisKeputusan[],
  skala: SkalaMap = SKALA_DEFAULT,
): jsPDF {
  const p = peraturan(kelas.peringkat, kelas.tahun);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const jumlahMurid = kk.baris.length;
  murid.forEach((b, idx) => {
    if (idx > 0) doc.addPage();
    kepala(doc, tetapan, `SLIP KEPUTUSAN — ${jenis.nama.toUpperCase()}`, `Sesi ${kelas.sesi}`);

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

    const head = p.skalaGred ? [["Bil", "Mata Pelajaran", "Markah (%)", "Gred", "Tafsiran Gred", "TP"]] : [["Bil", "Mata Pelajaran", "Markah (%)", "TP", "Tafsiran TP"]];
    const body = kk.subjek.map((s, i) => {
      const k = b.subjek[s.id];
      const tp = k.tp ? `TP${k.tp}` : "-";
      return p.skalaGred ? [i + 1, s.nama, sel(k), k.gred ?? "-", k.gredTafsiran ?? "-", tp] : [i + 1, s.nama, sel(k), tp, k.tpTafsiran ?? "-"];
    });
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4,
      head,
      body,
      theme: "grid",
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold", halign: "center" },
      styles: { fontSize: 9, cellPadding: 1.8, lineColor: [203, 213, 225], lineWidth: 0.2 },
      columnStyles: p.skalaGred
        ? { 0: { halign: "center", cellWidth: 10 }, 2: { halign: "center", cellWidth: 24 }, 3: { halign: "center", cellWidth: 15, fontStyle: "bold" }, 5: { halign: "center", cellWidth: 14 } }
        : { 0: { halign: "center", cellWidth: 10 }, 2: { halign: "center", cellWidth: 24 }, 3: { halign: "center", cellWidth: 15, fontStyle: "bold" } },
    });

    const r = b.ringkasan;
    const ring: [string, string][] = [
      ["Bilangan subjek diambil", String(r.bilSubjek)],
      ["Purata markah", r.purata != null ? `${r.purata.toFixed(2)}%` : "-"],
    ];
    if (p.skalaGred) ring.push(["Pencapaian gred", teksKiraanGred(r.kiraanGred, kk.susunanGred) || "-"]);
    ring.push(["Kedudukan dalam kelas", b.kedudukan ? `${b.kedudukan} / ${jumlahMurid}` : "-"]);
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5,
      theme: "plain",
      styles: { fontSize: 10, cellPadding: 1.2 },
      columnStyles: { 0: { cellWidth: 55, textColor: MUTED }, 1: { fontStyle: "bold" } },
      body: ring,
    });

    let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    const nota = [
      "Markah (%) = (Markah diperoleh ÷ Markah penuh) × 100, dibundarkan ke nombor bulat sebelum menentukan gred/TP. TH = Tidak hadir.",
      p.skalaGred ? `Skala gred: ${skala[p.skalaGred].nama}. ${skala[p.skalaGred].nota}` : "",
      p.skalaTP ? `TP: ${skala[p.skalaTP].nama}. ${skala[p.skalaTP].nota}` : "TP ditentukan oleh guru berdasarkan bukti pembelajaran dan Standard Prestasi DSKP.",
    ].filter(Boolean);
    for (const n of nota) {
      const lines = doc.splitTextToSize(n, doc.internal.pageSize.getWidth() - 28);
      doc.text(lines, 14, y);
      y += lines.length * 3.5;
    }
    y = Math.max(y + 16, 250);
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.line(14, y, 74, y);
    doc.line(136, y, 196, y);
    doc.text("Tandatangan Guru Kelas", 14, y + 5);
    doc.text("Tandatangan Ibu Bapa / Penjaga", 136, y + 5);
  });
  kaki(doc);
  return doc;
}

/** Laporan kelas: jadual keputusan + analisis subjek (landskap). */
export function pdfLaporanKelas(tetapan: Tetapan, kelas: Kelas, jenis: JenisPenilaian, kk: KeputusanKelas): jsPDF {
  const p = peraturan(kelas.peringkat, kelas.tahun);
  const adaGred = !!p.skalaGred;
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const sub = `Kelas ${kelas.nama} (${labelTahun(kelas.peringkat, kelas.tahun)})  ·  ${jenis.nama}  ·  Sesi ${kelas.sesi}`;
  kepala(doc, tetapan, "LAPORAN KEPUTUSAN KELAS", sub);

  const head1: object[] = [
    { content: "Bil", rowSpan: 2 },
    { content: "Nama Murid", rowSpan: 2 },
    ...kk.subjek.map((s) => ({ content: s.kod, colSpan: adaGred ? 2 : 2 })),
    { content: "Purata", rowSpan: 2 },
    ...(adaGred ? [{ content: "Gred", rowSpan: 2 }] : []),
    { content: "Ked.", rowSpan: 2 },
  ];
  const head2 = kk.subjek.flatMap(() => (adaGred ? ["%", "G"] : ["%", "TP"]));
  const body = kk.baris.map((b, i) => [
    i + 1,
    b.pelajar.nama,
    ...kk.subjek.flatMap((s) => {
      const k = b.subjek[s.id];
      const v = k.status === "OK" ? String(Math.round(k.peratus!)) : k.status === "TH" ? "TH" : "-";
      return [v, adaGred ? (k.gred ?? "-") : k.tp ? String(k.tp) : "-"];
    }),
    b.ringkasan.purata != null ? b.ringkasan.purata.toFixed(2) : "-",
    ...(adaGred ? [teksKiraanGred(b.ringkasan.kiraanGred, kk.susunanGred) || "-"] : []),
    b.kedudukan ?? "-",
  ]);
  const n = kk.subjek.length * 2;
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
  kepala(doc, tetapan, "ANALISIS SUBJEK", sub);
  const kol = adaGred ? kk.susunanGred : kk.susunanTP;
  autoTable(doc, {
    startY: 36,
    head: [["Subjek", "Calon", "Ambil", "TH", "Purata %", "Tinggi", "Rendah", ...kol.map((k) => (adaGred ? k : k))]],
    body: kk.subjek.map((s) => {
      const a = kk.analisis[s.id];
      return [s.nama, a.calon, a.ambil, a.th, a.purata?.toFixed(2) ?? "-", a.tertinggi?.toFixed(2) ?? "-", a.terendah?.toFixed(2) ?? "-", ...kol.map((k) => (adaGred ? a.gred[k] : a.tp[k]) ?? 0)];
    }),
    theme: "grid",
    headStyles: { fillColor: NAVY, textColor: 255, halign: "center" },
    styles: { fontSize: 8, halign: "center", cellPadding: 1.2, lineColor: [203, 213, 225], lineWidth: 0.15 },
    columnStyles: { 0: { halign: "left", cellWidth: 60 } },
  });
  if (adaGred) {
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6,
      head: [["Subjek", ...kk.susunanTP]],
      body: kk.subjek.map((s) => [s.nama, ...kk.susunanTP.map((t) => kk.analisis[s.id].tp[t] ?? 0)]),
      theme: "grid",
      headStyles: { fillColor: TEAL, textColor: 255, halign: "center" },
      styles: { fontSize: 8, halign: "center", cellPadding: 1.2 },
      columnStyles: { 0: { halign: "left", cellWidth: 60 } },
    });
  }
  kaki(doc);
  return doc;
}
