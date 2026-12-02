import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { janaTemplateKelas } from "@/lib/excel/template-kelas";
import { bacaBuku, importKelas, rancangSimpan } from "@/lib/excel/import-kelas";
import { binaKeputusanKelas } from "@/lib/keputusan";
import { eksportKeputusan } from "@/lib/excel/eksport";
import { pdfSlip } from "@/lib/pdf";
import { SUBJEK_DEFAULT, JENIS_DEFAULT, TETAPAN_DEFAULT } from "@/lib/data/default";
import type { Kelas, Pelajar } from "@/lib/types";

const D = process.env.QA_OUT;
const LOGO = { data: "data:image/png;base64," + readFileSync("public/brand/logo-128.png").toString("base64"), w: 128, h: 128 };
const jenis = (id: string) => JENIS_DEFAULT.find((j) => j.id === id)!;
const KES: [string, Kelas, string][] = [
  ["exam-t4", { id: "k-t4", nama: "4 Sains", peringkat: "MENENGAH", tahun: 4, sesi: "2026", subjekIds: ["M-BM", "M-FIZ"] }, "UASA"],
  ["pbd-r5", { id: "k-r5", nama: "5 Bestari", peringkat: "RENDAH", tahun: 5, sesi: "2026", subjekIds: ["R-BM", "R-MT"] }, "PBD"],
  ["pbd-t2", { id: "k-t2", nama: "2 Amanah", peringkat: "MENENGAH", tahun: 2, sesi: "2026", subjekIds: ["M-SEJ", "M-GEO"] }, "PBD"],
];
const murid = (kid: string): Pelajar[] => [{ id: `${kid}-a`, nama: "ALI BIN ABU", noId: "", kelasId: kid }, { id: `${kid}-b`, nama: "SITI BINTI AHMAD", noId: "", kelasId: kid }];
const subj = (k: Kelas) => k.subjekIds.map((id) => SUBJEK_DEFAULT.find((s) => s.id === id)!);

it.skipIf(!D)("jana template", async () => {
  for (const [n, k, j] of KES) writeFileSync(`${D}/${n}.xlsx`, Buffer.from(await janaTemplateKelas({ tetapan: TETAPAN_DEFAULT, kelas: k, jenis: jenis(j), subjek: subj(k), pelajar: murid(k.id), markah: [] })));
});

it.skipIf(!D || !existsSync(`${D}/isi-exam-t4.xlsx`))("import & kira — asing Gred vs TP", async () => {
  const hasil: Record<string, ReturnType<typeof binaKeputusanKelas>> = {};
  for (const [n, k, j] of KES) {
    const b = readFileSync(`${D}/isi-${n}.xlsx`);
    const h = importKelas(bacaBuku(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), murid(k.id));
    expect(h.ralatFail, n).toBeNull();
    const r = rancangSimpan(h, k, murid(k.id), [], "ujian", () => "x");
    const kat = jenis(j).kategori!;
    hasil[n] = binaKeputusanKelas(k, subj(k), murid(k.id), r.markah, kat);
    // Fail Excel & PDF dijana tanpa ralat
    writeFileSync(`${D}/keputusan-${n}.xlsx`, Buffer.from(await eksportKeputusan(TETAPAN_DEFAULT, k, jenis(j), hasil[n])));
    writeFileSync(`${D}/slip-${n}.pdf`, Buffer.from(pdfSlip(TETAPAN_DEFAULT, k, jenis(j), hasil[n], hasil[n].baris, undefined, LOGO).output("arraybuffer")));
  }
  const ali = (n: string, sid: string) => hasil[n].baris.find((b) => b.pelajar.nama === "ALI BIN ABU")!.subjek[sid];
  // Peperiksaan T4: gred sahaja
  expect(ali("exam-t4", "M-FIZ")).toMatchObject({ gred: "A+", tp: null });
  // PBD Rendah: TP sahaja (daripada markah)
  expect(ali("pbd-r5", "R-MT")).toMatchObject({ tp: 4, gred: null, peratus: 72 });
  // PBD Menengah: TP pilihan guru sahaja
  expect(ali("pbd-t2", "M-SEJ")).toMatchObject({ tp: 5, gred: null, status: "OK" });
  expect(ali("pbd-t2", "M-SEJ").peratus).toBeUndefined();
});
