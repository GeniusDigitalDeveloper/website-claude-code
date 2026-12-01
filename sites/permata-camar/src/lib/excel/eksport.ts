import ExcelJS from "exceljs";
import { teksKiraanGred, teksTaburanTP, type Keputusan, type SkalaMap } from "../grading/kira";
import { LABEL_KATEGORI, SKALA_DEFAULT, labelTahun, peraturan } from "../grading/skala";
import type { KeputusanKelas } from "../keputusan";
import type { JenisPenilaian, Kelas, Tetapan } from "../types";
import { colLetter } from "./template";

const NAVY = "FF1E293B";
const SUB = "FF334155";
const BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

function hdr(cell: ExcelJS.Cell, warna = NAVY) {
  cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: warna } };
  cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  cell.border = BORDER;
}

function tajuk(ws: ExcelJS.Worksheet, lastCol: number, baris: string[]) {
  baris.forEach((t, i) => {
    const r = i + 1;
    ws.mergeCells(r, 1, r, Math.max(lastCol, 2));
    const c = ws.getCell(r, 1);
    c.value = t;
    c.font = i === 0 ? { bold: true, size: 14, color: { argb: "FFFFFFFF" } } : { size: 10, bold: i === 1 };
    if (i === 0) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    c.alignment = { vertical: "middle", indent: 1 };
  });
  ws.getRow(1).height = 24;
}

const nilaiPeratus = (k: Keputusan): string | number => {
  if (k.status === "OK") return k.peratus!;
  if (k.status === "TH") return "TH";
  if (k.status === "RALAT") return "RALAT";
  return "";
};

/** Eksport keputusan kelas: helaian Keputusan, Analisis, Skala. Nilai statik (tiada formula). */
export async function eksportKeputusan(
  tetapan: Tetapan,
  kelas: Kelas,
  jenis: JenisPenilaian,
  kk: KeputusanKelas,
  skala: SkalaMap = SKALA_DEFAULT,
): Promise<ArrayBuffer> {
  const kat = kk.kategori;
  const p = peraturan(kelas.peringkat, kelas.tahun, kat);
  const adaGred = !!p.skalaGred;
  const adaMarkah = p.adaMarkah;
  const pbd = kat === "PBD";
  const wb = new ExcelJS.Workbook();
  wb.creator = tetapan.namaSekolah;
  wb.created = new Date();
  const info = `Kelas: ${kelas.nama} (${labelTahun(kelas.peringkat, kelas.tahun)})   |   ${LABEL_KATEGORI[kat].nama}: ${jenis.nama}   |   Sesi: ${kelas.sesi}`;

  /* ---- Keputusan ---- */
  const ws = wb.addWorksheet("Keputusan", { pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  // Peperiksaan: % + Gred (atau % sahaja jika tiada skala gred). PBD: % + TP (Rendah) atau TP sahaja (Menengah).
  const subKol: string[] = pbd ? (adaMarkah ? ["%", "TP"] : ["TP"]) : adaGred ? ["%", "Gred"] : ["%"];
  const per = subKol.length;
  const cMula = 4;
  const cRing = cMula + kk.subjek.length * per;
  const ringH = pbd ? ["Bil. Subjek Dinilai", "Ringkasan TP"] : adaGred ? ["Bil. Subjek", "Purata (%)", "Ringkasan Gred", "Kedudukan"] : ["Bil. Subjek", "Purata (%)", "Kedudukan"];
  const lastCol = cRing + ringH.length - 1;
  tajuk(ws, lastCol, [`${tetapan.namaSekolah} — ${pbd ? "LAPORAN TAHAP PENGUASAAN (PBD)" : "KEPUTUSAN PEPERIKSAAN"}`, info, `Dijana: ${new Date().toLocaleString("ms-MY")}`]);

  const R1 = 5, R2 = 6;
  for (const [c, t] of [[1, "Bil"], [2, "Nama Murid"], [3, "No. ID"]] as [number, string][]) {
    ws.mergeCells(R1, c, R2, c);
    ws.getCell(R1, c).value = t;
    hdr(ws.getCell(R1, c));
  }
  kk.subjek.forEach((s, i) => {
    const c0 = cMula + i * per;
    ws.mergeCells(R1, c0, R1, c0 + per - 1);
    ws.getCell(R1, c0).value = s.nama;
    hdr(ws.getCell(R1, c0));
    subKol.forEach((t, j) => {
      ws.getCell(R2, c0 + j).value = t;
      hdr(ws.getCell(R2, c0 + j), SUB);
    });
  });
  ringH.forEach((t, j) => {
    ws.mergeCells(R1, cRing + j, R2, cRing + j);
    ws.getCell(R1, cRing + j).value = t;
    hdr(ws.getCell(R1, cRing + j));
  });
  ws.getRow(R1).height = 30;

  kk.baris.forEach((b, i) => {
    const r = R2 + 1 + i;
    const row = ws.getRow(r);
    row.getCell(1).value = i + 1;
    row.getCell(2).value = b.pelajar.nama;
    row.getCell(3).value = b.pelajar.noId || "";
    row.getCell(3).numFmt = "@";
    kk.subjek.forEach((s, si) => {
      const k = b.subjek[s.id];
      const c0 = cMula + si * per;
      subKol.forEach((sk, j) => {
        const cell = row.getCell(c0 + j);
        if (sk === "%") {
          const v = nilaiPeratus(k);
          cell.value = v;
          if (typeof v === "number") cell.numFmt = "0.00";
        } else if (sk === "Gred") cell.value = k.gred ?? (k.status === "TH" ? "TH" : "");
        else cell.value = k.tp ? `TP${k.tp}` : "";
      });
    });
    if (pbd) {
      row.getCell(cRing).value = Object.values(b.subjek).filter((x) => x.tp != null).length;
      row.getCell(cRing + 1).value = teksTaburanTP(b.ringkasan.kiraanTP);
    } else {
      row.getCell(cRing).value = b.ringkasan.bilSubjek;
      row.getCell(cRing + 1).value = b.ringkasan.purata ?? "";
      row.getCell(cRing + 1).numFmt = "0.00";
      if (adaGred) row.getCell(cRing + 2).value = teksKiraanGred(b.ringkasan.kiraanGred, kk.susunanGred);
      row.getCell(lastCol).value = b.kedudukan ?? "";
    }
    for (let c = 1; c <= lastCol; c++) {
      const cell = row.getCell(c);
      cell.border = BORDER;
      if (c !== 2) cell.alignment = { horizontal: "center" };
    }
  });
  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 36;
  ws.getColumn(3).width = 15;
  for (let c = cMula; c < cRing; c++) ws.getColumn(c).width = 7.5;
  for (let c = cRing; c <= lastCol; c++) ws.getColumn(c).width = 12;
  if (!pbd && adaGred) ws.getColumn(cRing + 2).width = 18;
  if (pbd) ws.getColumn(cRing + 1).width = 26;
  ws.views = [{ state: "frozen", xSplit: 2, ySplit: R2 }];

  /* ---- Analisis ---- */
  const wa = wb.addWorksheet("Analisis", { pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const kolGred = pbd ? [] : kk.susunanGred;
  const kolTP = pbd ? kk.susunanTP : [];
  const hA = ["Bil", "Subjek", "Calon", ...(adaMarkah ? ["Ambil", "TH", "Belum Isi", "Purata (%)", "Tertinggi", "Terendah"] : ["Dinilai"]), ...kolGred.map((g) => `Gred ${g}`), ...kolTP];
  tajuk(wa, hA.length, [`${tetapan.namaSekolah} — ANALISIS ${pbd ? "TAHAP PENGUASAAN" : "GRED"} SUBJEK`, info]);
  hA.forEach((t, j) => {
    wa.getCell(4, j + 1).value = t;
    hdr(wa.getCell(4, j + 1));
  });
  wa.getRow(4).height = 30;
  kk.subjek.forEach((s, i) => {
    const a = kk.analisis[s.id];
    const vals: (string | number)[] = [
      i + 1, s.nama, a.calon,
      ...(adaMarkah ? [a.ambil, a.th, a.kosong, a.purata ?? "", a.tertinggi ?? "", a.terendah ?? ""] : [Object.values(a.tp).reduce((x, y) => x + y, 0)]),
      ...kolGred.map((g) => a.gred[g] ?? 0),
      ...kolTP.map((t) => a.tp[t] ?? 0),
    ];
    const row = wa.getRow(5 + i);
    vals.forEach((v, j) => {
      const cell = row.getCell(j + 1);
      cell.value = v;
      cell.border = BORDER;
      if (j !== 1) cell.alignment = { horizontal: "center" };
      if (adaMarkah && j >= 6 && j <= 8 && typeof v === "number") cell.numFmt = "0.00";
    });
  });
  wa.getColumn(1).width = 5;
  wa.getColumn(2).width = 34;
  for (let c = 3; c <= hA.length; c++) wa.getColumn(c).width = 9.5;
  wa.views = [{ state: "frozen", xSplit: 2, ySplit: 4 }];

  /* ---- Skala ---- */
  const wsk = wb.addWorksheet("Skala");
  let r = 1;
  wsk.getCell(r, 1).value = "Skala yang digunakan";
  wsk.getCell(r, 1).font = { bold: true, size: 13 };
  r += 1;
  wsk.getCell(r, 1).value = "Formula: (Markah diperoleh ÷ Markah penuh) × 100, dibundarkan ke nombor bulat (0.5 ke atas naik) sebelum menentukan gred/TP.";
  r += 2;
  const ids = [p.skalaGred, p.skalaTP].filter(Boolean) as (keyof SkalaMap)[];
  for (const id of ids) {
    const s = skala[id];
    wsk.getCell(r, 1).value = s.nama;
    wsk.getCell(r, 1).font = { bold: true };
    r++;
    ["Markah (%)", "Kod", "Tafsiran"].forEach((t, j) => {
      wsk.getCell(r, j + 1).value = t;
      hdr(wsk.getCell(r, j + 1));
    });
    r++;
    for (const b of s.bands) {
      [`${b.min}–${b.max}`, b.kod, b.tafsiran].forEach((t, j) => {
        const cell = wsk.getCell(r, j + 1);
        cell.value = t;
        cell.border = BORDER;
      });
      r++;
    }
    wsk.getCell(r, 1).value = s.nota;
    wsk.getCell(r, 1).font = { italic: true, size: 9, color: { argb: "FF64748B" } };
    r += 2;
  }
  if (p.tpManual) {
    // PBD Menengah
    wsk.getCell(r, 1).value = "TP diisi oleh guru berdasarkan bukti pembelajaran dan Standard Prestasi DSKP (bukan ditukar terus daripada markah).";
    wsk.getCell(r, 1).font = { italic: true, size: 9 };
  }
  wsk.getColumn(1).width = 16;
  wsk.getColumn(2).width = 10;
  wsk.getColumn(3).width = 44;

  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

export { colLetter };
