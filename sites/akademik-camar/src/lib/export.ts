"use client";
/* ══════════════════════════════════════════════════════════════
   EKSPORT: PDF (jsPDF), Excel (.xlsx, SheetJS), Word (.docx).
   Semua dijana dalam pelayar — berfungsi di iPhone, Android, iPad, PC, Mac.
   ══════════════════════════════════════════════════════════════ */
import type { Slip } from "./slip";
import { arahTeks, fmt, tanda } from "./slip";
import { arahBeza } from "./grading";
import type { FormatPerkiraan } from "./types";
import { muatKamus, pbdCetak, type Kamus } from "./ejaan";
import { analisisGred, cemerlang, rgb, TAJUK_DOKUMEN, WARNA, warnaArah, warnaGred, warnaPeratus, warnaStatus, warnaTafsiran, warnaTP, warnaUsaha, type Warna } from "./warna";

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

/* ─────────────── Model sel berwarna (dikongsi PDF / Word / Excel) ─────────────── */
interface Sel {
  t: string;
  /** nilai nombor untuk Excel */
  n?: number;
  w?: Warna | null;
  tebal?: boolean;
  /** latar berwarna (lencana) */
  latar?: boolean;
  /** segmen berwarna berasingan (analisis gred) */
  seg?: { t: string; w: Warna }[];
}
type Baris = Sel[];
const S = (t: string, o: Omit<Sel, "t"> = {}): Sel => ({ t, ...o });
const L = (t: string): Sel => ({ t, tebal: true });
const HITAM: Warna = WARNA.hitam;

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
async function muatLogo(): Promise<{ data: Uint8Array; url: string } | null> {
  try {
    const r = await fetch(`${BASE}/logo-camar.png`);
    if (!r.ok) return null;
    const data = new Uint8Array(await r.arrayBuffer());
    let bin = "";
    for (let i = 0; i < data.length; i++) bin += String.fromCharCode(data[i]);
    return { data, url: `data:image/png;base64,${btoa(bin)}` };
  } catch {
    return null;
  }
}

/* ─────────────── Data jadual bersama ─────────────── */
function jadualSlip(s: Slip, k: Kamus | null) {
  const info: Baris[] = [
    [L("Nama"), S(s.pelajar.nama, { tebal: true })],
    [L("Peringkat"), S(s.namaFormat)],
    [L("Tahap / Kelas"), S(`${s.tahap} / ${s.kelas || "-"}`)],
    [L("Sekolah"), S(s.sekolah || "-")],
    [L("Tahun"), S(s.bulan ? `${s.bulan} ${s.tahun}` : s.tahun)],
    [L("Penilaian"), S(s.namaPenilaian)],
  ];
  const exam: Baris[] = s.exam.baris.map((b, i) => {
    const w = warnaGred(b.gred, b.lulus);
    const tonjol = cemerlang(b.gred) || b.lulus === false;
    return [
      S(String(i + 1), { n: i + 1 }),
      S(b.nama),
      S(typeof b.markah === "number" ? fmt(b.markah, 1) : String(b.markah ?? "-"), { n: typeof b.markah === "number" ? b.markah : undefined, w: tonjol ? w : null, tebal: tonjol }),
      S(b.gred, { w, tebal: true, latar: true }),
      S(b.mata === null ? "-" : String(b.mata), { n: b.mata ?? undefined }),
      S(b.label, { w, tebal: true }),
    ];
  });
  const analisis = analisisGred(s.exam.bilGred, s.jadualGred, s.lulusMin);
  if (s.exam.bilTH) analisis.push({ teks: `${s.exam.bilTH}[TH]`, gred: "TH", warna: WARNA.kelabu });
  const wStatus = s.exam.bilSubjek ? warnaStatus(s.exam.status.lulus) : null;
  const ringkasExam: Baris[] = [
    [L("Jumlah Markah"), S(fmt(s.exam.jumlah, 1), { n: s.exam.jumlah ?? undefined, tebal: true })],
    [L("Peratus Purata"), S(s.exam.purata === null ? "-" : `${fmt(s.exam.purata)}%`, { w: warnaPeratus(s.exam.purata, s.jadualGred, s.lulusMin), tebal: true })],
    [L(s.namaGP), S(`${fmt(s.exam.gp)} (${s.exam.tafsiranGP})`, { w: warnaTafsiran(s.exam.tafsiranGP), tebal: true })],
    [L("Kedudukan dalam Kelas"), S(s.kedudukanKelas ? `${s.kedudukanKelas.kedudukan} / ${s.kedudukanKelas.daripada}` : "-", { tebal: true })],
    [L("Kedudukan dalam Tahap"), S(s.kedudukanTahap ? `${s.kedudukanTahap.kedudukan} / ${s.kedudukanTahap.daripada}` : "-", { tebal: true })],
    [L("Analisis"), analisis.length ? S(analisis.map((a) => a.teks).join("  "), { seg: analisis.map((a) => ({ t: a.teks, w: a.warna })), tebal: true }) : S("-")],
    [
      L("Keputusan"),
      S(s.exam.bilSubjek ? s.exam.status.label + (s.exam.status.gagalWajib.length ? ` (belum capai: ${s.exam.status.gagalWajib.join(", ")})` : "") : "-", { w: wStatus, tebal: true, latar: !!wStatus }),
    ],
  ];
  const tp: Baris[] = s.tp.baris.map((b, i) => {
    const p = pbdCetak(k, s.pbd.penyataan[b.kod], s.pbd.ulasan[b.kod], s.tpPenerangan[String(b.tp)] ?? "");
    const w = warnaTP(b.tp, s.tpMinimum);
    const usaha = s.pbd.usaha[b.kod] || "-";
    return [
      S(String(i + 1), { n: i + 1 }),
      S(b.nama),
      S(`TP${b.tp}`, { w, tebal: true, latar: true }),
      S(`${b.label}. ${p.penyataan}`.trim()),
      S(p.ulasan || "-"),
      S(usaha, { w: warnaUsaha(usaha), tebal: true, latar: !!warnaUsaha(usaha) }),
    ];
  });
  const wTPK = warnaTP(s.tp.tpKeseluruhan, s.tpMinimum);
  const ringkasTP: Baris[] = [
    [L("Purata TP"), S(fmt(s.tp.purata), { n: s.tp.purata ?? undefined, w: HITAM, tebal: true })],
    [L("TP Keseluruhan"), S(s.tp.tpKeseluruhan ? `TP${s.tp.tpKeseluruhan} — ${s.tp.labelKeseluruhan}` : "-", { w: s.tp.tpKeseluruhan ? wTPK : null, tebal: true, latar: !!s.tp.tpKeseluruhan })],
    [L(`Subjek capai TP${s.tpMinimum} ke atas`), S(`${s.tp.bilCapai} / ${s.tp.baris.length}`, { tebal: true })],
    ...(s.ulasanGuruKelas ? [[L("Ulasan Guru Kelas"), S(s.ulasanGuruKelas)]] : []),
  ];
  const pk = s.perkembangan;
  const tahunH = pk.titik.map((t) => t.tahun);
  const peratus = (v: number | null, tebal = false, latar = false) =>
    S(v === null ? "-" : fmt(v, 1), { n: v ?? undefined, w: v === null ? null : warnaPeratus(v, s.jadualGred, s.lulusMin), tebal, latar });
  const perkembangan: Baris[] = pk.subjek.map((kod) => {
    const nilai = pk.titik.map((t) => t.subjek[kod] ?? null);
    const a = nilai.at(-2);
    const b = nilai.at(-1);
    const d = typeof a === "number" && typeof b === "number" ? b - a : null;
    const wA = warnaArah(arahBeza(d));
    return [S(namaSubjekSlip(s, kod)), ...nilai.map((v) => peratus(v)), S(tanda(d), { w: wA, tebal: true }), S(arahTeks[arahBeza(d)], { w: wA, tebal: true, latar: !!wA })];
  });
  const wAK = warnaArah(pk.arahKeseluruhan);
  perkembangan.push([
    L("PURATA KESELURUHAN"),
    ...pk.titik.map((t) => peratus(t.purata, true, true)),
    S(tanda(pk.bezaPurata.at(-1) ?? null), { w: wAK, tebal: true }),
    S(arahTeks[pk.arahKeseluruhan], { w: wAK, tebal: true, latar: !!wAK }),
  ]);
  perkembangan.push([L("PURATA TP"), ...pk.titik.map((t) => S(fmt(t.tpPurata), { n: t.tpPurata ?? undefined, w: HITAM, tebal: true })), S(""), S("")]);
  return { info, exam, ringkasExam, tp, ringkasTP, tahunH, perkembangan };
}

const namaSubjekSlip = (s: Slip, k: string) => s.namaSubjek[k] ?? k;

const H_EXAM = ["Bil", "Subjek", "Markah", "Gred", "Mata", "Pencapaian"];
const H_TP = ["Bil", "Subjek", "TP", "Penyataan Tahap Penguasaan", "Ulasan Guru", "Usaha Murid"];
const KRIMSON: [number, number, number] = [142, 27, 58];

/* ─────────────── SLIP PELAJAR ─────────────── */
export async function eksportSlip(s: Slip, jenis: FormatFail) {
  const nama = `Keputusan_${selamat(s.pelajar.nama)}_${s.tahun}`;
  const kamus = await muatKamus().catch(() => null);
  const d = jadualSlip(s, kamus);
  const subTajuk = `${s.pelajar.nama} · ${s.namaPenilaian} · ${s.bulan ? `${s.bulan} ` : ""}${s.tahun}`;

  if (jenis === "excel") {
    const XLSX = (await import("xlsx-js-style")).default as unknown as XlsxMod;
    const wb = XLSX.utils.book_new();
    const H_PK = ["Subjek", ...d.tahunH, "Beza", "Arah"];
    const ws1 = helaian(XLSX, [
      { jenis: "tajuk", teks: TAJUK_DOKUMEN },
      { jenis: "sub", teks: subTajuk },
      { jenis: "kv", baris: d.info },
      { jenis: "seksyen", teks: "BAHAGIAN A: PEPERIKSAAN" },
      { jenis: "jadual", head: H_EXAM, baris: d.exam },
      { jenis: "kv", baris: d.ringkasExam },
    ], [6, 30, 10, 9, 8, 30]);
    const ws2 = helaian(XLSX, [
      { jenis: "tajuk", teks: TAJUK_DOKUMEN },
      { jenis: "sub", teks: subTajuk },
      { jenis: "kv", baris: d.info },
      { jenis: "seksyen", teks: "BAHAGIAN B: TAHAP PENGUASAAN (TP)" },
      { jenis: "jadual", head: H_TP, baris: d.tp },
      { jenis: "kv", baris: d.ringkasTP },
    ], [6, 28, 8, 64, 40, 16]);
    const ws3 = helaian(XLSX, [
      { jenis: "tajuk", teks: TAJUK_DOKUMEN },
      { jenis: "sub", teks: subTajuk },
      { jenis: "seksyen", teks: "PERKEMBANGAN TAHUN KE TAHUN" },
      ...(d.tahunH.length ? [{ jenis: "jadual" as const, head: H_PK, baris: d.perkembangan }] : [{ jenis: "sub" as const, teks: "Belum ada keputusan tahun lain untuk dibandingkan." }]),
    ], [28, ...d.tahunH.map(() => 11), 10, 12]);
    XLSX.utils.book_append_sheet(wb, ws1, "Peperiksaan");
    XLSX.utils.book_append_sheet(wb, ws2, "Tahap Penguasaan");
    XLSX.utils.book_append_sheet(wb, ws3, "Perkembangan");
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    return simpanBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${nama}.xlsx`);
  }

  const logo = await muatLogo();

  if (jenis === "word") {
    const D = await import("docx");
    const doc = new D.Document({
      creator: TAJUK_DOKUMEN,
      title: `Keputusan ${s.pelajar.nama}`,
      styles: { default: { document: { run: { font: "Arial", size: 20 } } } },
      sections: [
        {
          properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
          children: [
            kepalaWord(D, logo?.data ?? null, subTajuk),
            jadualWord(D, null, d.info, [30, 70]),
            tajukWord(D, "BAHAGIAN A: PEPERIKSAAN", 24),
            jadualWord(D, H_EXAM, d.exam, [6, 32, 12, 10, 10, 30]),
            jadualWord(D, null, d.ringkasExam, [40, 60]),
            tajukWord(D, "BAHAGIAN B: TAHAP PENGUASAAN (TP)", 24),
            jadualWord(D, H_TP, d.tp, [5, 18, 7, 38, 22, 10]),
            jadualWord(D, null, d.ringkasTP, [40, 60]),
            ...(d.tahunH.length >= 2 ? [tajukWord(D, "PERKEMBANGAN TAHUN KE TAHUN", 24), jadualWord(D, ["Subjek", ...d.tahunH, "Beza", "Arah"], d.perkembangan)] : []),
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
  pdf.setFillColor(...KRIMSON);
  pdf.rect(0, 0, W, 26, "F");
  let tx = 12;
  if (logo) {
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(10, 3, 20, 20, 2.5, 2.5, "F");
    pdf.addImage(logo.url, "PNG", 11, 4, 18, 18);
    tx = 34;
  }
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.text(TAJUK_DOKUMEN, tx, 12.5);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(subTajuk, tx, 19);
  pdf.setTextColor(0, 0, 0);

  const gaya = { styles: { fontSize: 9, cellPadding: 1.8, lineColor: [210, 190, 195] as [number, number, number], lineWidth: 0.15 }, headStyles: { fillColor: KRIMSON, textColor: [255, 255, 255] as [number, number, number], fontStyle: "bold" as const }, margin: { left: 12, right: 12 } };
  const y = () => (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const jadual = (startY: number, baris: Baris[], head?: string[], kv = false) =>
    autoTable(pdf, {
      ...gaya,
      startY,
      theme: "grid",
      head: head ? [head] : undefined,
      body: baris.map((r) => r.map((c) => c.t)),
      columnStyles: kv ? { 0: { fontStyle: "bold", cellWidth: 55, fillColor: [247, 230, 234] } } : undefined,
      didParseCell: (h) => {
        if (h.section !== "body") return;
        const c = baris[h.row.index]?.[h.column.index];
        if (!c) return;
        if (c.tebal) h.cell.styles.fontStyle = "bold";
        if (c.w) h.cell.styles.textColor = rgb(c.w.teks);
        if (c.w && c.latar) h.cell.styles.fillColor = rgb(c.w.latar);
        if (c.seg) h.cell.styles.textColor = [255, 255, 255];
      },
      didDrawCell: (h) => {
        if (h.section !== "body") return;
        const c = baris[h.row.index]?.[h.column.index];
        if (!c?.seg) return;
        const { x, y: cy, width, height } = h.cell;
        pdf.setFillColor(255, 255, 255);
        pdf.rect(x + 0.2, cy + 0.2, width - 0.4, height - 0.4, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);
        let px = x + 1.8;
        let py = cy + 1.2;
        for (const g of c.seg) {
          const lw = pdf.getTextWidth(g.t) + 3;
          if (px + lw > x + width - 1) {
            px = x + 1.8;
            py += 5;
          }
          pdf.setFillColor(...rgb(g.w.latar));
          pdf.roundedRect(px, py, lw, 4.4, 1, 1, "F");
          pdf.setTextColor(...rgb(g.w.teks));
          pdf.text(g.t, px + 1.5, py + 3.2);
          px += lw + 1.5;
        }
        pdf.setTextColor(0, 0, 0);
      },
    });
  const seksyen = (t: string) => {
    let yy = y() + 8;
    if (yy > 268) {
      pdf.addPage();
      yy = 16;
    }
    pdf.setFillColor(...KRIMSON);
    pdf.rect(12, yy - 4.6, 2, 6, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11.5);
    pdf.setTextColor(...KRIMSON);
    pdf.text(t, 16, yy);
    pdf.setTextColor(0, 0, 0);
    return yy + 2.5;
  };
  jadual(32, d.info, undefined, true);
  jadual(seksyen("BAHAGIAN A: PEPERIKSAAN"), d.exam, H_EXAM);
  jadual(y() + 2, d.ringkasExam, undefined, true);
  jadual(seksyen("BAHAGIAN B: TAHAP PENGUASAAN (TP)"), d.tp, H_TP);
  jadual(y() + 2, d.ringkasTP, undefined, true);
  const pk = s.perkembangan;
  if (pk.titik.length >= 2) {
    jadual(seksyen("PERKEMBANGAN TAHUN KE TAHUN"), d.perkembangan, ["Subjek", ...d.tahunH, "Beza", "Arah"]);
    // Graf garis ringkas
    let gy = y() + 10;
    if (gy > 225) {
      pdf.addPage();
      gy = 18;
    }
    const gx = 22;
    const gw = W - 40;
    const gh = 50;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setDrawColor(200, 180, 185);
    pdf.setLineWidth(0.2);
    [0, 25, 50, 75, 100].forEach((v) => {
      const yy = gy + gh - (v / 100) * gh;
      pdf.line(gx, yy, gx + gw, yy);
      pdf.text(String(v), gx - 7, yy + 1);
    });
    const px = (i: number) => gx + (i / (pk.titik.length - 1)) * gw;
    const py = (v: number) => gy + gh - (v / 100) * gh;
    pdf.setDrawColor(...KRIMSON);
    pdf.setFillColor(...KRIMSON);
    pdf.setLineWidth(0.8);
    pk.titik.forEach((t, i) => {
      pdf.setTextColor(0, 0, 0);
      pdf.text(t.tahun, px(i) - 4, gy + gh + 5);
      if (t.purata === null) return;
      if (i > 0 && pk.titik[i - 1].purata !== null) pdf.line(px(i - 1), py(pk.titik[i - 1].purata!), px(i), py(t.purata));
      pdf.circle(px(i), py(t.purata), 1.1, "F");
      const w = warnaPeratus(t.purata, s.jadualGred, s.lulusMin);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(...rgb(w.teks));
      const lbl = `${fmt(t.purata, 1)}%`;
      const lx = i === 0 ? px(i) + 1.5 : i === pk.titik.length - 1 ? px(i) - pdf.getTextWidth(lbl) - 1.5 : px(i) - pdf.getTextWidth(lbl) / 2;
      pdf.text(lbl, lx, py(t.purata) - 2.5);
      pdf.setFont("helvetica", "normal");
    });
    pdf.setTextColor(0, 0, 0);
    pdf.text("Peratus purata peperiksaan mengikut tahun", gx, gy - 4);
  }
  const n = pdf.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(120);
    pdf.text(`${TAJUK_DOKUMEN} • Dijana ${new Date().toLocaleString("ms-MY")} • Halaman ${i}/${n}`, 12, 290);
  }
  return simpanBlob(pdf.output("blob"), `${nama}.pdf`);
}

/* ─────────────── pembantu Excel (xlsx-js-style) ─────────────── */
type XlsxMod = typeof import("xlsx");
type Blok =
  | { jenis: "tajuk" | "sub" | "seksyen"; teks: string }
  | { jenis: "kv"; baris: Baris[] }
  | { jenis: "jadual"; head: string[]; baris: Baris[] };

const SEMPADAN = { style: "thin", color: { rgb: "D9C2C8" } };
const BORDER = { top: SEMPADAN, bottom: SEMPADAN, left: SEMPADAN, right: SEMPADAN };

function gayaSel(c: Sel, asas: Record<string, unknown> = {}) {
  return {
    font: { name: "Arial", sz: 10, bold: !!c.tebal, color: { rgb: c.w ? c.w.teks : "111111" } },
    fill: c.w && c.latar ? { patternType: "solid", fgColor: { rgb: c.w.latar } } : undefined,
    alignment: { vertical: "center", wrapText: true },
    border: BORDER,
    ...asas,
  };
}

function helaian(XLSX: XlsxMod, blok: Blok[], lebar: number[]) {
  const nKol = lebar.length;
  const aoa: (string | number)[][] = [];
  const gaya: Record<string, unknown>[][] = [];
  const merges: { s: { r: number; c: number }; e: { r: number; c: number } }[] = [];
  const tinggi: { hpt: number }[] = [];
  const tolak = (v: (string | number)[], g: Record<string, unknown>[], hpt?: number) => {
    aoa.push(v);
    gaya.push(g);
    tinggi[aoa.length - 1] = { hpt: hpt ?? 18 };
  };
  const gabung = (r: number, c1: number, c2: number) => c2 > c1 && merges.push({ s: { r, c: c1 }, e: { r, c: c2 } });
  const kosong = () => tolak([], [], 8);
  // label kv gabung lajur 0..1 jika jadual lebar (≥ 4 lajur), nilai gabung hingga hujung
  const kvLabelHujung = nKol >= 4 ? 1 : 0;

  for (const b of blok) {
    const r = aoa.length;
    if (b.jenis === "tajuk") {
      const st = { font: { name: "Arial", sz: 15, bold: true, color: { rgb: "FFFFFF" } }, fill: { patternType: "solid", fgColor: { rgb: "8E1B3A" } }, alignment: { vertical: "center" } };
      tolak([b.teks, ...Array(nKol - 1).fill("")], Array(nKol).fill(st), 30);
      gabung(r, 0, nKol - 1);
    } else if (b.jenis === "sub") {
      const st = { font: { name: "Arial", sz: 10, italic: true, color: { rgb: "6B4F55" } }, fill: { patternType: "solid", fgColor: { rgb: "F7E6EA" } } };
      tolak([b.teks, ...Array(nKol - 1).fill("")], Array(nKol).fill(st), 18);
      gabung(r, 0, nKol - 1);
      kosong();
    } else if (b.jenis === "seksyen") {
      kosong();
      const r2 = aoa.length;
      const st = { font: { name: "Arial", sz: 12, bold: true, color: { rgb: "FFFFFF" } }, fill: { patternType: "solid", fgColor: { rgb: "5E1027" } }, alignment: { vertical: "center" } };
      tolak([b.teks, ...Array(nKol - 1).fill("")], Array(nKol).fill(st), 22);
      gabung(r2, 0, nKol - 1);
    } else if (b.jenis === "kv") {
      for (const [k, v] of b.baris) {
        const rr = aoa.length;
        const stK = gayaSel(k, { fill: { patternType: "solid", fgColor: { rgb: "F7E6EA" } }, font: { name: "Arial", sz: 10, bold: true, color: { rgb: "5E1027" } } });
        const lajurK: (string | number)[] = [k.t, ...Array(kvLabelHujung).fill("")];
        const gayaK = Array(kvLabelHujung + 1).fill(stK);
        if (v.seg) {
          const nilai = v.seg.map((g) => g.t);
          const gv = v.seg.map((g) => gayaSel({ t: g.t, w: g.w, tebal: true, latar: true }, { alignment: { horizontal: "center", vertical: "center" } }));
          const baki = Math.max(0, nKol - lajurK.length - nilai.length);
          tolak([...lajurK, ...nilai, ...Array(baki).fill("")], [...gayaK, ...gv, ...Array(baki).fill({ border: BORDER })], 20);
        } else {
          const stV = gayaSel(v, { alignment: { horizontal: "left", vertical: "center", wrapText: true } });
          const nAkhir = nKol - lajurK.length;
          tolak([...lajurK, v.n ?? v.t, ...Array(Math.max(0, nAkhir - 1)).fill("")], [...gayaK, ...Array(Math.max(1, nAkhir)).fill(stV)], v.t.length > 70 ? 32 : 20);
          gabung(rr, lajurK.length, nKol - 1);
        }
        gabung(rr, 0, kvLabelHujung);
      }
      kosong();
    } else if (b.jenis === "jadual") {
      const stH = { font: { name: "Arial", sz: 10, bold: true, color: { rgb: "FFFFFF" } }, fill: { patternType: "solid", fgColor: { rgb: "8E1B3A" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: BORDER };
      tolak(b.head, b.head.map(() => stH), 22);
      b.baris.forEach((row, i) => {
        const zebra = i % 2 ? { patternType: "solid", fgColor: { rgb: "FBF5F6" } } : undefined;
        tolak(
          row.map((c) => c.n ?? c.t),
          row.map((c, j) => {
            const g = gayaSel(c) as Record<string, unknown>;
            if (!g.fill && zebra) g.fill = zebra;
            if (j !== 1 && (lebar[j] ?? 10) <= 16) g.alignment = { horizontal: "center", vertical: "center", wrapText: true };
            return g;
          }),
          Math.max(18, Math.ceil(Math.max(...row.map((c, j) => c.t.length / Math.max(1, lebar[j] - 2)))) * 14),
        );
      });
    }
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  gaya.forEach((g, r) =>
    g.forEach((st, c) => {
      const a = XLSX.utils.encode_cell({ r, c });
      if (!ws[a]) ws[a] = { t: "s", v: "" };
      (ws[a] as { s?: unknown }).s = st;
    }),
  );
  ws["!merges"] = merges;
  ws["!cols"] = lebar.map((wch) => ({ wch }));
  ws["!rows"] = tinggi;
  return ws;
}

/* ─────────────── SENARAI (kelas / tahap) ─────────────── */
export interface Senarai {
  tajuk: string;
  pengepala: string[];
  baris: string[][];
}

/** Warna automatik sel senarai (gred, keputusan, arah, TP). */
export function selSenarai(t: string): Sel {
  const x = t.trim();
  const gred = x.match(/^(?:\d+(?:\.\d+)?\s+)?(A\+|A-|A|B\+|B|C\+|C|D|E|F|G|TH)$/);
  if (gred) {
    const w = warnaGred(gred[1], /^(F|G)$/.test(gred[1]) ? false : null);
    return S(t, { w, tebal: true, latar: /^(A|A\+|A-|F|G)$/.test(gred[1]) });
  }
  if (/GAGAL|BELUM|TIDAK/i.test(x)) return S(t, { w: WARNA.merah, tebal: true, latar: true });
  if (/LULUS|CEMERLANG/i.test(x)) return S(t, { w: WARNA.hijau, tebal: true, latar: true });
  if (x === "Naik") return S(t, { w: WARNA.hijau, tebal: true });
  if (x === "Menurun") return S(t, { w: WARNA.merah, tebal: true });
  if (/^TP[1-6]$/.test(x)) return S(t, { w: warnaTP(Number(x[2])), tebal: true });
  const n = Number(x);
  return x && !Number.isNaN(n) ? S(t, { n }) : S(t);
}

export async function eksportSenarai(s: Senarai, jenis: FormatFail) {
  const nama = selamat(s.tajuk);
  const tajuk = `Akademik Permata Camar — ${s.tajuk}`;
  const baris: Baris[] = s.baris.map((r) => r.map((c, j) => (j === 1 ? S(c, { tebal: true }) : selSenarai(c))));
  if (jenis === "excel") {
    const XLSX = (await import("xlsx-js-style")).default as unknown as XlsxMod;
    const ws = helaian(XLSX, [{ jenis: "tajuk", teks: tajuk }, { jenis: "jadual", head: s.pengepala, baris }], s.pengepala.map((h, i) => (i === 1 ? 32 : Math.max(8, h.length + 2))));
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
          children: [tajukWord(D, tajuk, 28), jadualWord(D, s.pengepala, baris)],
        },
      ],
    });
    return simpanBlob(await D.Packer.toBlob(doc), `${nama}.docx`);
  }
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const W = pdf.internal.pageSize.getWidth();
  const logo = await muatLogo();
  pdf.setFillColor(...KRIMSON);
  pdf.rect(0, 0, W, 18, "F");
  let tx = 10;
  if (logo) {
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(8, 2, 14, 14, 2, 2, "F");
    pdf.addImage(logo.url, "PNG", 8.7, 2.7, 12.6, 12.6);
    tx = 25;
  }
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text(tajuk, tx, 11);
  pdf.setTextColor(0, 0, 0);
  autoTable(pdf, {
    startY: 22,
    theme: "grid",
    head: [s.pengepala],
    body: s.baris,
    styles: { fontSize: s.pengepala.length > 16 ? 6.5 : 8, cellPadding: 1.2, lineColor: [210, 190, 195], lineWidth: 0.15 },
    headStyles: { fillColor: KRIMSON, textColor: [255, 255, 255], fontStyle: "bold" },
    margin: { left: 8, right: 8 },
    didParseCell: (h) => {
      if (h.section !== "body") return;
      const c = baris[h.row.index]?.[h.column.index];
      if (!c) return;
      if (c.tebal) h.cell.styles.fontStyle = "bold";
      if (c.w) h.cell.styles.textColor = rgb(c.w.teks);
      if (c.w && c.latar) h.cell.styles.fillColor = rgb(c.w.latar);
    },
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
function kepalaWord(D: DocxMod, logo: Uint8Array | null, sub: string) {
  const isi = [
    new D.Paragraph({ children: [new D.TextRun({ text: TAJUK_DOKUMEN, bold: true, size: 30, color: "FFFFFF" })] }),
    new D.Paragraph({ children: [new D.TextRun({ text: sub, size: 18, color: "FFFFFF" })] }),
  ];
  const tiada = { style: D.BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const sempadan = { top: tiada, bottom: tiada, left: tiada, right: tiada };
  const merah = { type: D.ShadingType.CLEAR, fill: "8E1B3A", color: "auto" };
  return new D.Table({
    width: { size: 100, type: D.WidthType.PERCENTAGE },
    borders: { ...sempadan, insideHorizontal: tiada, insideVertical: tiada },
    rows: [
      new D.TableRow({
        children: [
          ...(logo
            ? [
                new D.TableCell({
                  width: { size: 12, type: D.WidthType.PERCENTAGE },
                  shading: merah,
                  borders: sempadan,
                  verticalAlign: D.VerticalAlign.CENTER,
                  margins: { top: 80, bottom: 80, left: 120, right: 80 },
                  children: [new D.Paragraph({ children: [new D.ImageRun({ type: "png", data: logo, transformation: { width: 56, height: 56 } })] })],
                }),
              ]
            : []),
          new D.TableCell({ shading: merah, borders: sempadan, verticalAlign: D.VerticalAlign.CENTER, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: isi }),
        ],
      }),
    ],
  });
}
function jadualWord(D: DocxMod, head: string[] | null, body: Baris[], lebar?: number[]) {
  const sel = (c: Sel, opt: { kepala?: boolean; label?: boolean } = {}) => {
    const latar = opt.kepala ? "8E1B3A" : opt.label ? "F7E6EA" : c.w && c.latar ? c.w.latar : undefined;
    const runs = c.seg
      ? c.seg.flatMap((g, i) => [
          ...(i ? [new D.TextRun({ text: "  " })] : []),
          new D.TextRun({ text: ` ${g.t} `, bold: true, color: g.w.teks, shading: { type: D.ShadingType.CLEAR, fill: g.w.latar, color: "auto" } }),
        ])
      : [new D.TextRun({ text: c.t, bold: opt.kepala || opt.label || c.tebal, color: opt.kepala ? "FFFFFF" : opt.label ? "5E1027" : c.w?.teks })];
    return new D.TableCell({
      shading: latar ? { type: D.ShadingType.CLEAR, fill: latar, color: "auto" } : undefined,
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      children: [new D.Paragraph({ children: runs })],
    });
  };
  const rows = [
    ...(head ? [new D.TableRow({ tableHeader: true, children: head.map((h) => sel(S(h), { kepala: true })) })] : []),
    ...body.map((r) => new D.TableRow({ children: r.map((c, i) => sel(c, { label: !head && i === 0 })) })),
  ];
  return new D.Table({
    width: { size: 100, type: D.WidthType.PERCENTAGE },
    columnWidths: lebar ? lebar.map((p) => Math.round(p * 100)) : undefined,
    rows,
  });
}
