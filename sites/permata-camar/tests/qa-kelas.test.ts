import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { expect, it } from "vitest";
import { janaTemplateKelas } from "@/lib/excel/template-kelas";
import { bacaBuku, importKelas, rancangSimpan } from "@/lib/excel/import-kelas";
import { kiraSubjek } from "@/lib/grading/kira";
import { SUBJEK_DEFAULT, JENIS_DEFAULT, TETAPAN_DEFAULT } from "@/lib/data/default";
import type { Kelas, Pelajar, Markah } from "@/lib/types";

const D = process.env.QA_OUT;
const kelas: Kelas = { id: "k-r5", nama: "5 Bestari", peringkat: "RENDAH", tahun: 5, sesi: "2026", subjekIds: ["R-BM", "R-MT", "R-SN"] };
const subjek = kelas.subjekIds.map((id) => SUBJEK_DEFAULT.find((s) => s.id === id)!);
const pelajar: Pelajar[] = [
  { id: "p-ali", nama: "ALI BIN ABU", noId: "1", kelasId: "k-r5" },
  { id: "p-siti", nama: "SITI BINTI AHMAD", noId: "2", kelasId: "k-r5" },
];
const markah: Markah[] = [{ id: "k-r5__UASA__R-MT", kelasId: "k-r5", jenisId: "UASA", subjekId: "R-MT", sesi: "2026", kertas: [{ nama: "Kertas 1", markahPenuh: 100 }], data: { "p-siti": { k: [55] } }, dikemaskini: "", oleh: "" }];

it.skipIf(!D)("jana template kelas", async () => {
  const buf = await janaTemplateKelas({ tetapan: TETAPAN_DEFAULT, kelas, jenis: JENIS_DEFAULT[4], subjek, pelajar, markah });
  writeFileSync(`${D}/template-kelas.xlsx`, Buffer.from(buf));
});

it.skipIf(!D || !existsSync(`${D}/diisi.xlsx`))("import template kelas yang diisi", () => {
  const b = readFileSync(`${D}/diisi.xlsx`);
  const h = importKelas(bacaBuku(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), pelajar);
  expect(h.ralatFail).toBeNull();
  expect(h.kelasId).toBe("k-r5");
  expect(h.murid.map((m) => [m.nama, m.baru])).toEqual([["ALI BIN ABU", false], ["SITI BINTI AHMAD", false], ["NUR IMAN BINTI HASSAN", true]]);
  let n = 0;
  const r = rancangSimpan(h, kelas, pelajar, markah, "ujian", () => `baru-${++n}`);
  expect(r.muridBaru.map((p) => p.nama)).toEqual(["NUR IMAN BINTI HASSAN"]);
  const bm = r.markah.find((m) => m.subjekId === "R-BM")!;
  expect(bm.data["p-ali"].k).toEqual([82, 81]);
  expect(kiraSubjek({ kertas: bm.data["p-ali"].k, markahPenuh: [100, 100] }, "RENDAH", 5, "PEPERIKSAAN").gred).toBe("A");
  expect(bm.data["baru-1"].k).toEqual(["TH", "TH"]);
  const mt = r.markah.find((m) => m.subjekId === "R-MT")!;
  expect(mt.data["p-siti"].k).toEqual([55]); // tidak diubah, kekal
  expect(mt.data["baru-1"].k).toEqual([49.5]);
  const sn = r.ringkasan.find((x) => x.subjekId === "R-SN")!;
  expect(sn.ralat).toBe(1); // 120 > 100
  expect(r.markah.find((m) => m.subjekId === "R-SN")!.data["p-ali"].k).toEqual([77]);
});
