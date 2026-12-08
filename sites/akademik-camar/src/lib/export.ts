"use client";
/* ══════════════════════════════════════════════════════════════
   EKSPORT: PDF (jsPDF), Excel (.xlsx, SheetJS), Word (.docx).
   Semua dijana dalam pelayar — berfungsi di iPhone, Android, iPad, PC, Mac.
   ══════════════════════════════════════════════════════════════ */
import type { Slip } from "./slip";
import { arahTeks, fmt, tanda } from "./slip";
import { arahBeza } from "./grading";
import type { FormatPerkiraan } from "./types";

export type FormatFail = "pdf" | "excel" | "word";

const selamat = (s: string) => s.replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "_").slice(0, 80);

export async function simpanBlob(blob: Blob, nama: string) {
  // Telefon: cuba kongsi fail (iOS/Android "Simpan ke Fail"); jika tidak, muat turun biasa.
  const fail = new File([blob], nama, { type: blob.type });
  const mudahAlih = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (mudahAlih && navigator.canShare?.({ files: [fail] })) {
    try {
      await navigator.share({ files: [fail], title: nama });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/* ─────────────── Data jadual bersama ─────────────── */
function jadualSlip(s: Slip) {
  const info: [string, string][] = [
    ["Nama", s.pelajar.nama],
    ["Peringkat", s.namaFormat],
    ["Tahap / Kelas", `${s.tahap} / ${s.kelas || "-"}`],
    ["Sekolah", s.sekolah || "-"],
    ["Tahun", s.tahun],
    ["Penilaian", s.namaPenilaian],
  ];
  const exam = s.exam.baris.map((b, i) => [String(i + 1), b.nama, typeof b.markah === "number" ? fmt(b.markah, 1) : String(b.markah ?? "-"), b.gred, b.mata === null ? "-" : String(b.mata), b.label]);
  const ringkasExam: [string, string][] = [
    ["Jumlah Markah", fmt(s.exam.jumlah, 1)],
    ["Peratus Purata", s.exam.purata === null ? "-" : `${fmt(s.exam.purata)}%`],
    [s.namaGP, `${fmt(s.exam.gp)} (${s.exam.tafsiranGP})`],
    ["Kedudukan dalam Kelas", s.kedudukanKelas ? `${s.kedudukanKelas.kedudukan} / ${s.kedudukanKelas.daripada}` : "-"],
    ["Kedudukan dalam Tahap", s.kedudukanTahap ? `${s.kedudukanTahap.kedudukan} / ${s.kedudukanTahap.daripada}` : "-"],
    ["Analisis", Object.entries(s.exam.bilGred).filter(([, n]) => n).map(([g, n]) => `${n}[${g}]`).join(" ") || "-"],
    ["Keputusan", s.exam.bilSubjek ? s.exam.status.label : "-"],
  ];
  const tp = s.tp.baris.map((b, i) => [String(i + 1), b.nama, `TP${b.tp}`, s.pbd.penyataan[b.kod] || `${b.label}. ${s.tpPenerangan[String(b.tp)] ?? ""}`, s.pbd.ulasan[b.kod] || "-", s.pbd.usaha[b.kod] || "-"]);
  const ringkasTP: [string, string][] = [
    ["Purata TP", fmt(s.tp.purata)],
    ["TP Keseluruhan", s.tp.tpKeseluruhan ? `TP${s.tp.tpKeseluruhan} — ${s.tp.labelKeseluruhan}` : "-"],
    [`Subjek capai TP${s.tpMinimum} ke atas`, `${s.tp.bilCapai} / ${s.tp.baris.length}`],
    ...(s.ulasanGuruKelas ? ([["Ulasan Guru Kelas", s.ulasanGuruKelas]] as [string, string][]) : []),
  ];
  const pk = s.perkembangan;
  const tahunH = pk.titik.map((t) => t.tahun);
  const perkembangan: string[][] = pk.subjek.map((k) => {
    const nilai = pk.titik.map((t) => t.subjek[k] ?? null);
    const a = nilai.at(-2);
    const b = nilai.at(-1);
    const d = typeof a === "number" && typeof b === "number" ? b - a : null;
    return [namaSubjekSlip(s, k), ...nilai.map((v) => (v === null ? "-" : fmt(v, 1))), tanda(d), arahTeks[arahBeza(d)]];
  });
  perkembangan.push([
    "PURATA KESELURUHAN",
    ...pk.titik.map((t) => (t.purata === null ? "-" : fmt(t.purata))),
    tanda(pk.bezaPurata.at(-1) ?? null),
    arahTeks[pk.arahKeseluruhan],
  ]);
  return { info, exam, ringkasExam, tp, ringkasTP, tahunH, perkembangan };
}

const namaSubjekSlip = (s: Slip, k: string) => s.namaSubjek[k] ?? k;

const H_EXAM = ["Bil", "Subjek", "Markah", "Gred", "Mata", "Pencapaian"];
const H_TP = ["Bil", "Subjek", "TP", "Penyataan Tahap Penguasaan", "Ulasan Guru", "Usaha Murid"];

/* ─────────────── SLIP PELAJAR ─────────────── */
export async function eksportSlip(s: Slip, jenis: FormatFail) {
  const nama = `Keputusan_${selamat(s.pelajar.nama)}_${s.tahun}`;
  const d = jadualSlip(s);
  if (jenis === "excel") {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.aoa_to_sheet([
      [`${s.namaSistem} — Keputusan Akhir`],
      [],
      ...d.info,
      [],
      ["BAHAGIAN A: PEPERIKSAAN"],
      H_EXAM,
      ...d.exam,
      [],
      ...d.ringkasExam,
    ]);
    ws1["!cols"] = [{ wch: 24 }, { wch: 28 }, { wch: 10 }, { wch: 8 }, { wch: 8 }, { wch: 26 }];
    const ws2 = XLSX.utils.aoa_to_sheet([["BAHAGIAN B: TAHAP PENGUASAAN (TP)"], [], ...d.info, [], H_TP, ...d.tp, [], ...d.ringkasTP]);
    ws2["!cols"] = [{ wch: 24 }, { wch: 28 }, { wch: 8 }, { wch: 60 }, { wch: 40 }, { wch: 14 }];
    const ws3 = XLSX.utils.aoa_to_sheet([["PERKEMBANGAN TAHUN KE TAHUN"], [], ["Subjek", ...d.tahunH, "Beza", "Arah"], ...d.perkembangan]);
    ws3["!cols"] = [{ wch: 28 }, ...d.tahunH.map(() => ({ wch: 10 })), { wch: 8 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, ws1, "Peperiksaan");
    XLSX.utils.book_append_sheet(wb, ws2, "Tahap Penguasaan");
    XLSX.utils.book_append_sheet(wb, ws3, "Perkembangan");
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    return simpanBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${nama}.xlsx`);
  }
  if (jenis === "word") {
    const D = await import("docx");
    const doc = new D.Document({
      creator: s.namaSistem,
      title: `Keputusan ${s.pelajar.nama}`,
      styles: { default: { document: { run: { font: "Arial", size: 20 } } } },
      sections: [
        {
          properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
          children: [
            tajukWord(D, `${s.namaSistem} — Keputusan Akhir`, 32),
            jadualWord(D, null, d.info, [30, 70]),
            tajukWord(D, "BAHAGIAN A: PEPERIKSAAN", 24),
            jadualWord(D, H_EXAM, d.exam, [6, 32, 12, 10, 10, 30]),
            jadualWord(D, null, d.ringkasExam, [40, 60]),
            tajukWord(D, "BAHAGIAN B: TAHAP PENGUASAAN (TP)", 24),
            jadualWord(D, H_TP, d.tp, [5, 18, 7, 38, 22, 10]),
            jadualWord(D, null, d.ringkasTP, [40, 60]),
            tajukWord(D, "PERKEMBANGAN TAHUN KE TAHUN", 24),
            jadualWord(D, ["Subjek", ...d.tahunH, "Beza", "Arah"], d.perkembangan),
          ],
        },
      ],
    });
    return simpanBlob(await D.Packer.toBlob(doc), `${nama}.docx`);
  }
  // PDF
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const W = pdf.internal.pageSize.getWidth();
  pdf.setFillColor(142, 27, 58);
  pdf.rect(0, 0, W, 22, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.text(`${s.namaSistem} — Keputusan Akhir`, 12, 14);
  pdf.setTextColor(0, 0, 0);
  const gaya = { styles: { fontSize: 9, cellPadding: 1.8 }, headStyles: { fillColor: [142, 27, 58] as [number, number, number] }, margin: { left: 12, right: 12 } };
  autoTable(pdf, { ...gaya, startY: 28, body: d.info, theme: "plain", columnStyles: { 0: { fontStyle: "bold", cellWidth: 40 } } });
  const y = () => (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const seksyen = (t: string) => {
    let yy = y() + 7;
    if (yy > 270) {
      pdf.addPage();
      yy = 16;
    }
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.text(t, 12, yy);
    return yy + 2;
  };
  autoTable(pdf, { ...gaya, startY: seksyen("BAHAGIAN A: PEPERIKSAAN"), head: [H_EXAM], body: d.exam });
  autoTable(pdf, { ...gaya, startY: y() + 2, body: d.ringkasExam, theme: "grid", columnStyles: { 0: { fontStyle: "bold", cellWidth: 60 } } });
  autoTable(pdf, { ...gaya, startY: seksyen("BAHAGIAN B: TAHAP PENGUASAAN (TP)"), head: [H_TP], body: d.tp });
  autoTable(pdf, { ...gaya, startY: y() + 2, body: d.ringkasTP, theme: "grid", columnStyles: { 0: { fontStyle: "bold", cellWidth: 60 } } });
  autoTable(pdf, { ...gaya, startY: seksyen("PERKEMBANGAN TAHUN KE TAHUN"), head: [["Subjek", ...d.tahunH, "Beza", "Arah"]], body: d.perkembangan });
  // Graf garis ringkas
  const pk = s.perkembangan;
  if (pk.titik.length >= 2) {
    let gy = y() + 8;
    if (gy > 230) {
      pdf.addPage();
      gy = 16;
    }
    const gx = 22;
    const gw = W - 40;
    const gh = 50;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setDrawColor(200, 180, 185);
    [0, 25, 50, 75, 100].forEach((v) => {
      const yy = gy + gh - (v / 100) * gh;
      pdf.line(gx, yy, gx + gw, yy);
      pdf.text(String(v), gx - 7, yy + 1);
    });
    const px = (i: number) => gx + (i / (pk.titik.length - 1)) * gw;
    const py = (v: number) => gy + gh - (v / 100) * gh;
    pdf.setDrawColor(142, 27, 58);
    pdf.setLineWidth(0.8);
    pk.titik.forEach((t, i) => {
      pdf.text(t.tahun, px(i) - 4, gy + gh + 5);
      if (t.purata === null) return;
      if (i > 0 && pk.titik[i - 1].purata !== null) pdf.line(px(i - 1), py(pk.titik[i - 1].purata!), px(i), py(t.purata));
      pdf.circle(px(i), py(t.purata), 1.1, "F");
    });
    pdf.text("Peratus purata peperiksaan mengikut tahun", gx, gy - 2);
  }
  const n = pdf.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(120);
    pdf.text(`Dijana ${new Date().toLocaleString("ms-MY")} • Halaman ${i}/${n}`, 12, 290);
  }
  return simpanBlob(pdf.output("blob"), `${nama}.pdf`);
}

/* ─────────────── SENARAI (kelas / tahap) ─────────────── */
export interface Senarai {
  tajuk: string;
  pengepala: string[];
  baris: string[][];
}

export async function eksportSenarai(s: Senarai, jenis: FormatFail) {
  const nama = selamat(s.tajuk);
  if (jenis === "excel") {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.aoa_to_sheet([[s.tajuk], [], s.pengepala, ...s.baris]);
    ws["!cols"] = s.pengepala.map((h, i) => ({ wch: i === 1 ? 32 : Math.max(8, h.length + 2) }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Senarai");
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    return simpanBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${nama}.xlsx`);
  }
  if (jenis === "word") {
    const D = await import("docx");
    const doc = new D.Document({
      styles: { default: { document: { run: { font: "Arial", size: 16 } } } },
      sections: [
        {
          properties: { page: { size: { orientation: D.PageOrientation.LANDSCAPE }, margin: { top: 600, bottom: 600, left: 600, right: 600 } } },
          children: [tajukWord(D, s.tajuk, 28), jadualWord(D, s.pengepala, s.baris)],
        },
      ],
    });
    return simpanBlob(await D.Packer.toBlob(doc), `${nama}.docx`);
  }
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text(s.tajuk, 10, 12);
  autoTable(pdf, {
    startY: 17,
    head: [s.pengepala],
    body: s.baris,
    styles: { fontSize: s.pengepala.length > 16 ? 6.5 : 8, cellPadding: 1.2 },
    headStyles: { fillColor: [142, 27, 58] },
    margin: { left: 8, right: 8 },
  });
  return simpanBlob(pdf.output("blob"), `${nama}.pdf`);
}

/* ─────────────── Templat Excel untuk guru ─────────────── */
export async function muatTurunTemplat(f: FormatPerkiraan) {
  const XLSX = await import("xlsx");
  const h = ["Bil", "Nama", "Kelas", ...f.subjek.map((s) => s.kod), ...f.subjek.map((s) => `TP ${s.kod}`)];
  const contoh = ["1", "NAMA PELAJAR CONTOH", "Bestari", ...f.subjek.map(() => "75"), ...f.subjek.map(() => "4")];
  const ws = XLSX.utils.aoa_to_sheet([h, contoh]);
  ws["!cols"] = h.map((x, i) => ({ wch: i === 1 ? 32 : 8 }));
  const nota = XLSX.utils.aoa_to_sheet([
    ["PANDUAN"],
    ["• Satu baris = seorang pelajar. Lajur Nama wajib."],
    ["• Lajur subjek (BM, BI, MT…) = markah peperiksaan 0-100. Tulis TH jika tidak hadir."],
    ["• Lajur 'TP BM', 'TP BI'… = Tahap Penguasaan 1-6 (dikira berasingan daripada markah)."],
    ["• Subjek lain boleh ditambah sebagai lajur baharu."],
    ["Kod subjek:"],
    ...f.subjek.map((s) => [s.kod, s.nama]),
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.utils.book_append_sheet(wb, nota, "Panduan");
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  return simpanBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `Templat_${selamat(f.namaFormat)}.xlsx`);
}

/* ─────────────── pembantu Word ─────────────── */
type DocxMod = typeof import("docx");
function tajukWord(D: DocxMod, t: string, size: number) {
  return new D.Paragraph({ spacing: { before: 240, after: 120 }, children: [new D.TextRun({ text: t, bold: true, size, color: "8E1B3A" })] });
}
function jadualWord(D: DocxMod, head: string[] | null, body: (string[] | [string, string])[], lebar?: number[]) {
  const sel = (t: string, tebal = false, latar?: string) =>
    new D.TableCell({
      shading: latar ? { type: D.ShadingType.CLEAR, fill: latar, color: "auto" } : undefined,
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      children: [new D.Paragraph({ children: [new D.TextRun({ text: t, bold: tebal, color: latar ? "FFFFFF" : undefined })] })],
    });
  const rows = [
    ...(head ? [new D.TableRow({ tableHeader: true, children: head.map((h) => sel(h, true, "8E1B3A")) })] : []),
    ...body.map((r) => new D.TableRow({ children: r.map((c, i) => sel(c, !head && i === 0)) })),
  ];
  return new D.Table({
    width: { size: 100, type: D.WidthType.PERCENTAGE },
    columnWidths: lebar ? lebar.map((p) => Math.round(p * 100)) : undefined,
    rows,
  });
}
