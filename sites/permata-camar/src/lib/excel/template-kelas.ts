import ExcelJS from "exceljs";
import type { SkalaMap } from "../grading/kira";
import { LABEL_KATEGORI, SKALA_DEFAULT, labelTahun, peraturan } from "../grading/skala";
import { kategoriJenis, type JenisPenilaian, type Kelas, type Markah, type Pelajar, type Subjek, type Tetapan } from "../types";
import { BORDER, H_ID, H_NAMA, H_NOID, H_TP, KELABU, KUNING, L_PENUH, colLetter, formulaLookup, gayaHeader, tajuk, tulisMeta } from "./template";

/** Kedudukan tetap dalam Template Kelas (dibaca semula oleh import-kelas.ts). */
export const TK = {
  muridHeader: 6, // baris tajuk lajur helaian Murid
  muridMula: 7, // baris murid pertama helaian Murid
  subjekHeader: 6, // baris tajuk lajur helaian subjek
  subjekPenuh: 7, // baris MARKAH PENUH
  subjekMula: 8, // baris murid pertama helaian subjek (sejajar dengan muridMula)
  helaianMurid: "Murid",
};

/** Nama helaian Excel yang sah (≤31 aksara, tiada []:*?/\) dan unik. */
export function namaHelaian(s: Subjek, guna: Set<string>) {
  const asas = s.kod.replace(/[[\]:*?/\\]/g, "").slice(0, 28) || "Subjek";
  let n = asas;
  let k = 2;
  while (guna.has(n.toUpperCase()) || n.toUpperCase() === "MURID" || n.toUpperCase() === "PANDUAN") n = `${asas}_${k++}`;
  guna.add(n.toUpperCase());
  return n;
}

export interface OpsyenTemplateKelas {
  tetapan: Tetapan;
  kelas: Kelas;
  jenis: JenisPenilaian;
  subjek: Subjek[];
  pelajar: Pelajar[];
  markah: Markah[];
  skala?: SkalaMap;
  barisKosong?: number;
}

export async function janaTemplateKelas(o: OpsyenTemplateKelas): Promise<ArrayBuffer> {
  const skala = o.skala ?? SKALA_DEFAULT;
  const kat = kategoriJenis(o.jenis);
  const p = peraturan(o.kelas.peringkat, o.kelas.tahun, kat);
  const pbd = kat === "PBD";
  const wb = new ExcelJS.Workbook();
  wb.creator = o.tetapan.namaSekolah;
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;
  const murid = [...o.pelajar].sort((a, b) => a.nama.localeCompare(b.nama, "ms"));
  const N = Math.max(murid.length + (o.barisKosong ?? 40), 50);
  const info = `Kelas: ${o.kelas.nama} (${labelTahun(o.kelas.peringkat, o.kelas.tahun)})   |   ${LABEL_KATEGORI[kat].pendek}: ${o.jenis.nama}   |   Sesi: ${o.kelas.sesi}`;
  const bySub = new Map(o.markah.map((m) => [m.subjekId, m]));

  /* ---------- Panduan ---------- */
  const wp = wb.addWorksheet("Panduan");
  tajuk(wp, 6, [pbd ? "PANDUAN TEMPLATE KELAS — PBD (TAHAP PENGUASAAN)" : "PANDUAN TEMPLATE KELAS — PEPERIKSAAN (GRED)", info], o.tetapan);
  const langkah = [
    "1. Helaian 'Murid': taip nama murid baharu dalam kotak KUNING (satu murid satu baris). Nama yang sudah ada jangan diubah.",
    "2. Nama murid akan muncul sendiri dalam setiap helaian subjek (BM, BI, MT, ...).",
    p.adaMarkah
      ? "3. Dalam setiap helaian subjek, taip markah dalam kotak KUNING. Taip TH jika murid tidak hadir. Biarkan kosong jika belum ada markah."
      : "3. Dalam setiap helaian subjek, pilih TP1–TP6 dalam kotak KUNING (berdasarkan bukti pembelajaran / Standard Prestasi DSKP).",
    pbd
      ? p.adaMarkah
        ? "4. Markah PBD (berasingan daripada markah peperiksaan) → TP dikira automatik (jadual TP Sekolah Rendah). Fail ini untuk PBD sahaja — tiada gred."
        : "4. Fail ini untuk PBD sahaja — tiada markah dan tiada gred."
      : p.skalaGred
        ? "4. Peratus peperiksaan → gred dikira automatik. Fail ini untuk PEPERIKSAAN sahaja — tiada TP."
        : "4. Markah dilaporkan dalam peratus (tiada jadual gred untuk Tahun 1–3). Fail ini untuk PEPERIKSAAN sahaja — tiada TP.",
    `5. Simpan fail, kemudian muat naik di sistem: menu Excel → Pilih fail Excel. ${pbd ? "TP" : "Gred"} semua subjek dikira serta-merta.`,
    p.adaMarkah ? "Lajur kelabu (Jumlah, Peratus, semakan) hanya untuk semakan anda; sistem mengira semula semasa muat naik." : "",
  ].filter(Boolean);
  langkah.forEach((t, i) => {
    const r = 5 + i;
    wp.mergeCells(r, 1, r, 6);
    const c = wp.getCell(r, 1);
    c.value = t;
    c.alignment = { wrapText: true, vertical: "top", indent: 1 };
    c.font = { size: 11, bold: i < 5 };
    wp.getRow(r).height = 34;
  });
  wp.getColumn(1).width = 110;

  /* ---------- Murid ---------- */
  const wm = wb.addWorksheet(TK.helaianMurid);
  tajuk(wm, 4, ["SENARAI MURID", info, "Taip nama murid baharu dalam kotak KUNING. Lajur ID Sistem diisi oleh sistem, jangan ubah."], o.tetapan);
  [["Bil", 6], [H_ID, 14], [H_NAMA, 42], [H_NOID, 20]].forEach(([t, w], i) => {
    const c = wm.getCell(TK.muridHeader, i + 1);
    c.value = t as string;
    gayaHeader(c);
    wm.getColumn(i + 1).width = w as number;
  });
  for (let i = 0; i < N; i++) {
    const r = TK.muridMula + i;
    const m = murid[i];
    const row = wm.getRow(r);
    row.getCell(1).value = i + 1;
    row.getCell(1).alignment = { horizontal: "center" };
    row.getCell(2).value = m?.id ?? "";
    row.getCell(2).font = { size: 8, color: { argb: "FF64748B" } };
    row.getCell(3).value = m?.nama ?? "";
    row.getCell(4).value = m?.noId ?? "";
    row.getCell(4).numFmt = "@";
    const warna = m ? KELABU : KUNING;
    for (const c of [2, 3, 4]) row.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: c === 2 ? KELABU : warna } };
    for (let c = 1; c <= 4; c++) row.getCell(c).border = BORDER;
  }
  wm.views = [{ state: "frozen", ySplit: TK.muridHeader }];

  /* ---------- Satu helaian setiap subjek ---------- */
  const guna = new Set<string>();
  const metaSubjek: Record<string, string> = {};
  o.subjek.forEach((s, si) => {
    const doc = bySub.get(s.id);
    const kertas = !p.adaMarkah ? [] : doc?.kertas?.length ? doc.kertas : s.kertas;
    const nama = namaHelaian(s, guna);
    const ws = wb.addWorksheet(nama, { pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    const nK = kertas.length;
    const cBil = 1, cNama = 2, cK0 = 3, cKn = cK0 + nK - 1;
    let c = cKn + 1;
    const cTP = p.tpManual ? c++ : 0;
    const cJumlah = p.adaMarkah ? c++ : 0, cPeratus = p.adaMarkah ? c++ : 0;
    const cGred = p.skalaGred ? c++ : 0;
    const cTPAuto = p.skalaTP ? c++ : 0;
    const last = c - 1;
    tajuk(ws, Math.max(last, 4), [
      `${s.nama.toUpperCase()} — ${pbd ? "PBD (TP)" : "PEPERIKSAAN (GRED)"}`,
      info,
      p.adaMarkah ? "Taip markah dalam kotak KUNING. TH = tidak hadir. Nama murid datang dari helaian 'Murid'." : "Pilih TP1–TP6 dalam kotak KUNING. Nama murid datang dari helaian 'Murid'.",
    ], o.tetapan);

    const H: [number, string][] = [[cBil, "Bil"], [cNama, H_NAMA], ...kertas.map((k, i) => [cK0 + i, k.nama] as [number, string])];
    if (cJumlah) H.push([cJumlah, "Jumlah"], [cPeratus, "Peratus (%)"]);
    if (cTP) H.push([cTP, H_TP]);
    if (cGred) H.push([cGred, "Gred (semakan)"]);
    if (cTPAuto) H.push([cTPAuto, "TP (semakan)"]);
    for (const [col, t] of H) {
      ws.getCell(TK.subjekHeader, col).value = t;
      gayaHeader(ws.getCell(TK.subjekHeader, col));
    }
    ws.getRow(TK.subjekHeader).height = 32;

    const rp = ws.getRow(TK.subjekPenuh);
    const K0 = colLetter(cK0), Kn = colLetter(Math.max(cKn, cK0)), PR = TK.subjekPenuh;
    if (p.adaMarkah) {
    ws.mergeCells(TK.subjekPenuh, cBil, TK.subjekPenuh, cNama);
    rp.getCell(cBil).value = L_PENUH;
    rp.getCell(cBil).font = { bold: true, size: 10 };
    rp.getCell(cBil).alignment = { horizontal: "right", indent: 1 };
    kertas.forEach((k, i) => {
      const cell = rp.getCell(cK0 + i);
      cell.value = k.markahPenuh;
      cell.font = { bold: true };
      cell.alignment = { horizontal: "center" };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KUNING } };
      cell.dataValidation = { type: "decimal", operator: "greaterThan", allowBlank: false, formulae: [0], showErrorMessage: true, errorTitle: "Markah penuh tidak sah", error: "Markah penuh mesti nombor lebih daripada 0." };
    });
    rp.getCell(cJumlah).value = { formula: `SUM(${K0}${PR}:${Kn}${PR})` };
    for (let col = 1; col <= last; col++) rp.getCell(col).border = BORDER;
    }

    for (let i = 0; i < N; i++) {
      const r = TK.subjekMula + i;
      const rm = TK.muridMula + i;
      const m = murid[i];
      const e = m ? doc?.data?.[m.id] : undefined;
      const row = ws.getRow(r);
      row.getCell(cBil).value = i + 1;
      row.getCell(cBil).alignment = { horizontal: "center" };
      row.getCell(cNama).value = { formula: `IF(${TK.helaianMurid}!C${rm}="","",${TK.helaianMurid}!C${rm})`, result: m?.nama ?? "" };
      for (const col of [cBil, cNama]) row.getCell(col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: KELABU } };
      kertas.forEach((_, ki) => {
        const col = cK0 + ki, L = colLetter(col);
        const cell = row.getCell(col);
        const v = e?.k?.[ki];
        if (v !== undefined && v !== null) cell.value = v;
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KUNING } };
        cell.alignment = { horizontal: "center" };
        cell.dataValidation = {
          type: "custom", allowBlank: true,
          formulae: [`OR(UPPER(${L}${r})="TH",AND(ISNUMBER(${L}${r}),${L}${r}>=0,${L}${r}<=${L}$${PR}))`],
          showErrorMessage: true, errorStyle: "stop", errorTitle: "Markah tidak sah",
          error: `Masukkan nombor 0 hingga markah penuh (${L}${PR}), atau TH jika tidak hadir.`,
        };
      });
      if (cTP) {
        const cell = row.getCell(cTP);
        if (e?.tp) cell.value = `TP${e.tp}`;
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KUNING } };
        cell.alignment = { horizontal: "center" };
        cell.dataValidation = { type: "list", allowBlank: true, formulae: ['"TP1,TP2,TP3,TP4,TP5,TP6"'], showErrorMessage: true, errorTitle: "TP tidak sah", error: "Pilih TP1 hingga TP6 daripada senarai." };
      }
      if (p.adaMarkah) {
      const rk = `${K0}${r}:${Kn}${r}`, rpn = `${K0}$${PR}:${Kn}$${PR}`;
      const lengkap = `COUNTBLANK(${rk})=0`, semuaTH = `COUNTIF(${rk},"TH")=${nK}`, raw = `SUM(${rk})/SUM(${rpn})*100`;
      const pc = `${colLetter(cPeratus)}${r}`;
      row.getCell(cJumlah).value = { formula: `IF(AND(${lengkap},NOT(${semuaTH})),SUM(${rk}),"")` };
      row.getCell(cPeratus).value = { formula: `IF(${lengkap},IF(${semuaTH},"TH",ROUND(${raw},2)),"")` };
      row.getCell(cPeratus).numFmt = "0.00";
      if (cGred) row.getCell(cGred).value = { formula: `IF(ISNUMBER(${pc}),${formulaLookup(skala, p.skalaGred!, `ROUND(${raw},0)`)},"")` };
      if (cTPAuto) row.getCell(cTPAuto).value = { formula: `IF(ISNUMBER(${pc}),${formulaLookup(skala, p.skalaTP!, `ROUND(${raw},0)`)},"")` };
      for (const col of [cJumlah, cPeratus, cGred, cTPAuto].filter(Boolean)) {
        row.getCell(col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: KELABU } };
        row.getCell(col).alignment = { horizontal: "center" };
      }
      }
      for (let col = 1; col <= last; col++) row.getCell(col).border = BORDER;
    }
    ws.getColumn(cBil).width = 5;
    ws.getColumn(cNama).width = 38;
    for (let col = cK0; col <= cKn; col++) ws.getColumn(col).width = 11;
    if (cTP) ws.getColumn(cTP).width = 10;
    [cJumlah, cPeratus, cGred, cTPAuto].filter(Boolean).forEach((col) => (ws.getColumn(col).width = 11));
    ws.views = [{ state: "frozen", xSplit: cNama, ySplit: TK.subjekPenuh }];
    metaSubjek[`subjek_${si + 1}`] = [s.id, nama, kertas.map((k) => k.nama).join("~")].join("|");
  });

  tulisMeta(wb, {
    jenisTemplate: "kelas",
    kategori: kat,
    kelasId: o.kelas.id,
    jenisId: o.jenis.id,
    sesi: o.kelas.sesi,
    bilBaris: N,
    bilSubjek: o.subjek.length,
    ...metaSubjek,
  });
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}
