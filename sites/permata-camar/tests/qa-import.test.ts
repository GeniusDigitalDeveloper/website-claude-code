import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { bacaFail, importMarkah } from "@/lib/excel/import";
import { kiraSubjek } from "@/lib/grading/kira";
import { SUBJEK_DEFAULT } from "@/lib/data/default";
import type { Pelajar } from "@/lib/types";

const D = process.env.QA_OUT;
const murid = (kod: string): Pelajar[] => ["Ahmad Farhan bin Ismail", "Nur Aisyah binti Roslan", "Muhammad Hafiz bin Kamal", "Siti Mariam binti Yusof"].map((nama, i) => ({ id: `${kod}-p${i}`, nama: nama.toUpperCase(), noId: `15010114012${i}`, kelasId: `k-${kod}` }));
const buka = (f: string) => { const b = readFileSync(`${D}/${f}`); return bacaFail(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
const sub = (id: string) => SUBJEK_DEFAULT.find((s) => s.id === id)!;

it.skipIf(!D)("template Tahun 5 (.xlsx dan .xls)", () => {
  for (const f of ["isi-template-r5.xlsx", "xls/isi-template-r5.xls"]) {
    const h = importMarkah(buka(f), { kelasId: "k-r5", jenisId: "UASA", subjekId: "R-BM", kertas: sub("R-BM").kertas, tpManual: false, pelajar: murid("r5") });
    expect(h.ralatFail, f).toBeNull();
    expect(h.baris.every((b) => b.cara === "ID")).toBe(true);
    const a = h.baris.find((b) => b.pelajarId === "r5-p0")!;
    expect(a.kertas).toEqual([82, 81]);
    expect(kiraSubjek({ kertas: a.kertas, markahPenuh: h.markahPenuh }, "RENDAH", 5, "PEPERIKSAAN").gred).toBe("A");
    expect(h.baris.find((b) => b.pelajarId === "r5-p1")!.kertas).toEqual(["TH", "TH"]);
    expect(h.baris.find((b) => b.pelajarId === "r5-p3")!.kertas).toEqual([60, null]);
  }
});

it.skipIf(!D)("template Tingkatan 2: markah penuh diubah + TP + markah melebihi", () => {
  const h = importMarkah(buka("isi-template-m2.xlsx"), { kelasId: "k-m2", jenisId: "UASA", subjekId: "M-SEJ", kertas: sub("M-SEJ").kertas, tpManual: true, pelajar: murid("m2") });
  expect(h.markahPenuh).toEqual([50]);
  const a = h.baris.find((b) => b.pelajarId === "m2-p0")!;
  expect(a.tp).toBe(5);
  expect(kiraSubjek({ kertas: a.kertas, markahPenuh: h.markahPenuh, tpGuru: a.tp }, "MENENGAH", 2, "PEPERIKSAAN")).toMatchObject({ peratus: 84, gred: "A", tp: null });
  expect(h.baris.find((b) => b.pelajarId === "m2-p2")!.ralat.length).toBe(1); // 81.5 > 50
});

it.skipIf(!D)("template salah kelas ditolak", () => {
  const h = importMarkah(buka("isi-template-m2.xlsx"), { kelasId: "k-lain", jenisId: "UASA", subjekId: "M-SEJ", kertas: sub("M-SEJ").kertas, tpManual: true, pelajar: murid("m2") });
  expect(h.ralatFail).toMatch(/kelas/);
});

it.skipIf(!D)("fail generik (bukan template): padan nama", () => {
  const h = importMarkah(buka("generik.xlsx"), { kelasId: "k-r2", jenisId: "UASA", subjekId: "R-MT", kertas: sub("R-MT").kertas, tpManual: false, pelajar: murid("r2") });
  expect(h.ralatFail).toBeNull();
  expect(h.templateSistem).toBe(false);
  expect(h.baris.map((b) => [b.pelajarId, b.cara, b.kertas[0], b.ralat.length])).toEqual([
    ["r2-p0", "NAMA", 77, 0],
    ["r2-p1", "NAMA", "TH", 0],
    [null, null, 50, 0],
    ["r2-p2", "NAMA", null, 1],
  ]);
});
