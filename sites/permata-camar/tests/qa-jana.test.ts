import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { janaTemplateMarkah, janaTemplateMurid } from "@/lib/excel/template";
import { eksportKeputusan } from "@/lib/excel/eksport";
import { binaKeputusanKelas } from "@/lib/keputusan";
import { SUBJEK_DEFAULT, JENIS_DEFAULT, TETAPAN_DEFAULT } from "@/lib/data/default";
import type { Kelas, Pelajar, Markah } from "@/lib/types";

const OUT = process.env.QA_OUT;
it.skipIf(!OUT)("jana fail QA", async () => {
  const kes: [string, Kelas, string][] = [
    ["r2", { id: "k-r2", nama: "2 Cemerlang", peringkat: "RENDAH", tahun: 2, sesi: "2026", subjekIds: [] }, "R-MT"],
    ["r5", { id: "k-r5", nama: "5 Bestari", peringkat: "RENDAH", tahun: 5, sesi: "2026", subjekIds: [] }, "R-BM"],
    ["m2", { id: "k-m2", nama: "2 Amanah", peringkat: "MENENGAH", tahun: 2, sesi: "2026", subjekIds: [] }, "M-SEJ"],
    ["m4", { id: "k-m4", nama: "4 Sains", peringkat: "MENENGAH", tahun: 4, sesi: "2026", subjekIds: [] }, "M-FIZ"],
  ];
  for (const [kod, kelas, sid] of kes) {
    const subjek = SUBJEK_DEFAULT.find((s) => s.id === sid)!;
    const pelajar: Pelajar[] = ["Ahmad Farhan bin Ismail", "Nur Aisyah binti Roslan", "Muhammad Hafiz bin Kamal", "Siti Mariam binti Yusof"].map((nama, i) => ({ id: `${kod}-p${i}`, nama: nama.toUpperCase(), noId: `15010114012${i}`, kelasId: kelas.id }));
    const buf = await janaTemplateMarkah({ tetapan: TETAPAN_DEFAULT, kelas, subjek, jenis: JENIS_DEFAULT[4], kertas: subjek.kertas, pelajar });
    writeFileSync(`${OUT}/template-${kod}.xlsx`, Buffer.from(buf));
    // eksport dengan markah contoh
    const markah: Markah = { id: "x", kelasId: kelas.id, jenisId: "UASA", subjekId: sid, sesi: "2026", kertas: subjek.kertas, dikemaskini: "", oleh: "",
      data: Object.fromEntries(pelajar.map((p, i) => [p.id, { k: subjek.kertas.map((k) => (i === 3 ? "TH" : Math.round(k.markahPenuh * (0.95 - i * 0.2)))), tp: kelas.peringkat === "MENENGAH" ? 4 : null }])) };
    const kk = binaKeputusanKelas(kelas, [subjek, SUBJEK_DEFAULT.find((s) => s.peringkat === kelas.peringkat && s.kod === "BI")!], pelajar, [markah], "PEPERIKSAAN");
    writeFileSync(`${OUT}/keputusan-${kod}.xlsx`, Buffer.from(await eksportKeputusan(TETAPAN_DEFAULT, kelas, JENIS_DEFAULT[4], kk)));
  }
  writeFileSync(`${OUT}/template-murid.xlsx`, Buffer.from(await janaTemplateMurid(TETAPAN_DEFAULT, kes[0][1])));
});
