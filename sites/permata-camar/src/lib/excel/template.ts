import ExcelJS from "exceljs";
import { LABEL_KATEGORI, SKALA_DEFAULT, peraturan, labelTahun, type SkalaId } from "../grading/skala";
import type { SkalaMap } from "../grading/kira";
import { kategoriJenis, type JenisPenilaian, type Kelas, type KertasDef, type Markah, type Pelajar, type Subjek, type Tetapan } from "../types";

export const PENANDA = "PERMATA_CAMAR_TEMPLATE";
export const VERSI = "1";
export const H_NAMA = "Nama Murid";
export const H_ID = "ID Sistem";
export const H_NOID = "No. ID / MyKid";
export const H_TP = "TP (1-6)";
export const L_PENUH = "MARKAH PENUH";

export const NAVY = "FF1E293B";
export const KUNING = "FFFFF7D6";
export const KELABU = "FFF1F5F9";
export const BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

export const colLetter = (n: number) => {
  let s = "";
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

/** Formula LOOKUP Excel daripada skala, cth LOOKUP(x,{0,20,...},{"F","E",...}) */
export function formulaLookup(skala: SkalaMap, id: SkalaId, expr: string) {
  const asc = [...skala[id].bands].sort((a, b) => a.min - b.min);
  return `LOOKUP(${expr},{${asc.map((b) => b.min).join(",")}},{${asc.map((b) => `"${b.kod}"`).join(",")}})`;
}

export function tulisMeta(wb: ExcelJS.Workbook, meta: Record<string, string | number>) {
  const ws = wb.addWorksheet("_meta", { state: "hidden" });
  ws.getCell("A1").value = PENANDA;
  ws.getCell("B1").value = VERSI;
  let r = 2;
  for (const [k, v] of Object.entries(meta)) {
    ws.getCell(`A${r}`).value = k;
    ws.getCell(`B${r}`).value = String(v);
    r++;
  }
}

export function tajuk(ws: ExcelJS.Worksheet, lastCol: number, baris: string[], tetapan: Tetapan) {
  const L = colLetter(lastCol);
  ws.mergeCells(`A1:${L}1`);
  const t = ws.getCell("A1");
  t.value = `${tetapan.namaSekolah} — ${baris[0]}`;
  t.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
  t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
  t.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 26;
  baris.slice(1).forEach((teks, i) => {
    const r = i + 2;
    ws.mergeCells(`A${r}:${L}${r}`);
    const c = ws.getCell(`A${r}`);
    c.value = teks;
    c.font = { size: 10, italic: i > 0, color: { argb: i > 0 ? "FF475569" : "FF0F172A" }, bold: i === 0 };
    c.alignment = { wrapText: true, vertical: "middle", indent: 1 };
  });
}

export function gayaHeader(cell: ExcelJS.Cell) {
  cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
  cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  cell.border = BORDER;
}

export interface OpsyenTemplateMarkah {
  tetapan: Tetapan;
  kelas: Kelas;
  subjek: Subjek;
  jenis: JenisPenilaian;
  kertas: KertasDef[];
  pelajar: Pelajar[];
  markah?: Markah | null;
  skala?: SkalaMap;
}

/** Template markah untuk satu kelas × subjek × penilaian. Nama murid sudah diisi. */
export async function janaTemplateMarkah(o: OpsyenTemplateMarkah): Promise<ArrayBuffer> {
  const skala = o.skala ?? SKALA_DEFAULT;
  const kat = kategoriJenis(o.jenis);
  const p = peraturan(o.kelas.peringkat, o.kelas.tahun, kat);
  // PBD Menengah: TP sahaja (tiada lajur markah)
  const kertas = p.adaMarkah ? o.kertas : [];
  const wb = new ExcelJS.Workbook();
  wb.creator = o.tetapan.namaSekolah;
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const ws = wb.addWorksheet(kat === "PBD" ? "TP" : "Markah", {
    pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const nK = kertas.length;
  const cBil = 1, cID = 2, cNoId = 3, cNama = 4;
  const cK0 = 5; // kertas pertama
  const cKn = cK0 + nK - 1;
  let c = cKn + 1;
  const cTP = p.tpManual ? c++ : 0;
  const cJumlah = p.adaMarkah ? c++ : 0;
  const cPeratus = p.adaMarkah ? c++ : 0;
  const cGred = p.skalaGred ? c++ : 0;
  const cTPAuto = p.skalaTP ? c++ : 0;
  const lastCol = c - 1;

  const HDR = 6;
  const PENUH = 7;
  const MULA = 8;

  tajuk(ws, Math.max(lastCol, 5), [
    kat === "PBD" ? "BORANG TAHAP PENGUASAAN (PBD)" : "BORANG MARKAH PEPERIKSAAN",
    `Kelas: ${o.kelas.nama} (${labelTahun(o.kelas.peringkat, o.kelas.tahun)})   |   Subjek: ${o.subjek.nama}   |   ${LABEL_KATEGORI[kat].pendek}: ${o.jenis.nama}   |   Sesi: ${o.kelas.sesi}`,
    p.adaMarkah
      ? "Cara isi: taip markah dalam kotak KUNING sahaja. Taip TH jika murid tidak hadir. Biarkan kosong jika belum ada markah."
      : "Cara isi: pilih TP1 hingga TP6 dalam kotak KUNING (berdasarkan bukti pembelajaran / DSKP).",
    `Jangan ubah lajur ${H_ID} dan ${H_NAMA}.${p.adaMarkah ? ` Lajur kelabu untuk semakan; sistem mengira semula ${kat === "PBD" ? "TP" : "gred"} semasa muat naik.` : ""}`,
  ], o.tetapan);

  const header: [number, string][] = [
    [cBil, "Bil"],
    [cID, H_ID],
    [cNoId, H_NOID],
    [cNama, H_NAMA],
    ...kertas.map((k, i) => [cK0 + i, k.nama] as [number, string]),
  ];
  if (cJumlah) header.push([cJumlah, "Jumlah"], [cPeratus, "Peratus (%)"]);
  if (cTP) header.push([cTP, H_TP]);
  if (cGred) header.push([cGred, "Gred (semakan)"]);
  if (cTPAuto) header.push([cTPAuto, "TP (semakan)"]);
  for (const [col, teks] of header) {
    ws.getCell(HDR, col).value = teks;
    gayaHeader(ws.getCell(HDR, col));
  }
  ws.getRow(HDR).height = 32;

  // Baris markah penuh
  const rP = ws.getRow(PENUH);
  const kK0 = colLetter(cK0), kKn = colLetter(Math.max(cKn, cK0));
  if (p.adaMarkah) {
  ws.mergeCells(PENUH, cBil, PENUH, cNama);
  rP.getCell(cBil).value = L_PENUH;
  rP.getCell(cBil).font = { bold: true, size: 10 };
  rP.getCell(cBil).alignment = { horizontal: "right", indent: 1 };
  kertas.forEach((k, i) => {
    const cell = rP.getCell(cK0 + i);
    cell.value = k.markahPenuh;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "center" };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KUNING } };
    cell.border = BORDER;
    cell.dataValidation = {
      type: "decimal",
      operator: "greaterThan",
      allowBlank: false,
      formulae: [0],
      showErrorMessage: true,
      errorTitle: "Markah penuh tidak sah",
      error: "Markah penuh mesti nombor lebih daripada 0.",
    };
  });
  rP.getCell(cJumlah).value = { formula: `SUM(${kK0}${PENUH}:${kKn}${PENUH})` };
  rP.getCell(cJumlah).font = { bold: true };
  rP.getCell(cJumlah).alignment = { horizontal: "center" };
  for (let col = 1; col <= lastCol; col++) rP.getCell(col).border = BORDER;
  }

  // Baris murid
  const pelajar = [...o.pelajar].sort((a, b) => a.nama.localeCompare(b.nama, "ms"));
  pelajar.forEach((m, i) => {
    const r = MULA + i;
    const row = ws.getRow(r);
    const e = o.markah?.data?.[m.id];
    row.getCell(cBil).value = i + 1;
    row.getCell(cID).value = m.id;
    row.getCell(cNoId).value = m.noId || "";
    row.getCell(cNama).value = m.nama;
    for (const col of [cBil, cID, cNoId, cNama]) {
      const cell = row.getCell(col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KELABU } };
      cell.font = col === cID ? { size: 8, color: { argb: "FF64748B" } } : { size: 10 };
    }
    row.getCell(cBil).alignment = { horizontal: "center" };
    row.getCell(cNoId).numFmt = "@";

    kertas.forEach((_, ki) => {
      const col = cK0 + ki;
      const L = colLetter(col);
      const cell = row.getCell(col);
      const v = e?.k?.[ki];
      if (v !== undefined && v !== null) cell.value = v;
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KUNING } };
      cell.alignment = { horizontal: "center" };
      cell.dataValidation = {
        type: "custom",
        allowBlank: true,
        formulae: [`OR(UPPER(${L}${r})="TH",AND(ISNUMBER(${L}${r}),${L}${r}>=0,${L}${r}<=${L}$${PENUH}))`],
        showErrorMessage: true,
        errorStyle: "stop",
        errorTitle: "Markah tidak sah",
        error: `Masukkan nombor 0 hingga markah penuh (${L}${PENUH}), atau TH jika tidak hadir.`,
        showInputMessage: false,
      };
    });

    if (cTP) {
      const cell = row.getCell(cTP);
      if (e?.tp) cell.value = `TP${e.tp}`;
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KUNING } };
      cell.alignment = { horizontal: "center" };
      cell.dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"TP1,TP2,TP3,TP4,TP5,TP6"'],
        showErrorMessage: true,
        errorTitle: "TP tidak sah",
        error: "Pilih TP1 hingga TP6 daripada senarai.",
      };
    }

    if (p.adaMarkah) {
    const rangeK = `${kK0}${r}:${kKn}${r}`;
    const rangePenuh = `${kK0}$${PENUH}:${kKn}$${PENUH}`;
    const lengkap = `COUNTBLANK(${rangeK})=0`;
    const semuaTH = `COUNTIF(${rangeK},"TH")=${nK}`;
    const raw = `SUM(${rangeK})/SUM(${rangePenuh})*100`;
    const peratusCell = `${colLetter(cPeratus)}${r}`;

    row.getCell(cJumlah).value = { formula: `IF(AND(${lengkap},NOT(${semuaTH})),SUM(${rangeK}),"")` };
    row.getCell(cPeratus).value = { formula: `IF(${lengkap},IF(${semuaTH},"TH",ROUND(${raw},2)),"")` };
    row.getCell(cPeratus).numFmt = "0.00";
    if (cGred) row.getCell(cGred).value = { formula: `IF(ISNUMBER(${peratusCell}),${formulaLookup(skala, p.skalaGred!, `ROUND(${raw},0)`)},"")` };
    if (cTPAuto) row.getCell(cTPAuto).value = { formula: `IF(ISNUMBER(${peratusCell}),${formulaLookup(skala, p.skalaTP!, `ROUND(${raw},0)`)},"")` };
    for (const col of [cJumlah, cPeratus, cGred, cTPAuto].filter(Boolean)) {
      const cell = row.getCell(col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KELABU } };
      cell.alignment = { horizontal: "center" };
      cell.font = { color: { argb: "FF334155" } };
    }
    }
    for (let col = 1; col <= lastCol; col++) row.getCell(col).border = BORDER;
  });

  ws.getColumn(cBil).width = 5;
  ws.getColumn(cID).width = 12;
  ws.getColumn(cNoId).width = 16;
  ws.getColumn(cNama).width = 38;
  for (let col = cK0; col <= cKn; col++) ws.getColumn(col).width = 11;
  if (cTP) ws.getColumn(cTP).width = 10;
  if (cJumlah) ws.getColumn(cJumlah).width = 9;
  if (cPeratus) ws.getColumn(cPeratus).width = 11;
  if (cGred) ws.getColumn(cGred).width = 11;
  if (cTPAuto) ws.getColumn(cTPAuto).width = 11;
  ws.views = [{ state: "frozen", xSplit: cNama, ySplit: PENUH, topLeftCell: colLetter(cK0) + MULA, activeCell: colLetter(cK0) + MULA }];
  if (!p.adaMarkah) ws.getCell(PENUH, cBil).value = "";

  tulisMeta(wb, {
    jenisTemplate: "markah",
    kelasId: o.kelas.id,
    jenisId: o.jenis.id,
    subjekId: o.subjek.id,
    sesi: o.kelas.sesi,
    peringkat: o.kelas.peringkat,
    tahun: o.kelas.tahun,
    kategori: kat,
    bilKertas: nK,
    namaKertas: kertas.map((k) => k.nama).join("|"),
  });

  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

/** Template senarai murid (untuk import murid ke kelas). */
export async function janaTemplateMurid(tetapan: Tetapan, kelas: Kelas | null): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = tetapan.namaSekolah;
  const ws = wb.addWorksheet("Murid");
  tajuk(ws, 3, [
    "SENARAI MURID",
    kelas ? `Kelas: ${kelas.nama} (${labelTahun(kelas.peringkat, kelas.tahun)})   |   Sesi: ${kelas.sesi}` : "Senarai murid",
    "Isi satu murid setiap baris dalam kotak KUNING, cth: AHMAD FARHAN BIN ISMAIL | 150101140123. No. ID (MyKid / No. KP / No. Daftar) digalakkan untuk padanan yang tepat.",
  ], tetapan);
  const HDR = 5;
  [["Bil", 6], [H_NAMA, 42], [H_NOID, 20]].forEach(([t, w], i) => {
    const cell = ws.getCell(HDR, i + 1);
    cell.value = t as string;
    gayaHeader(cell);
    ws.getColumn(i + 1).width = w as number;
  });
  for (let i = 0; i < 60; i++) {
    const r = HDR + 1 + i;
    ws.getCell(r, 1).value = i + 1;
    ws.getCell(r, 1).alignment = { horizontal: "center" };
    ws.getCell(r, 3).numFmt = "@";
    for (const col of [2, 3]) ws.getCell(r, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: KUNING } };
    for (let col = 1; col <= 3; col++) ws.getCell(r, col).border = BORDER;
  }
  ws.views = [{ state: "frozen", ySplit: HDR }];
  tulisMeta(wb, { jenisTemplate: "murid", kelasId: kelas?.id ?? "" });
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}
