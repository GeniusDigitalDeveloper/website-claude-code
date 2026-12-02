import { describe, expect, it } from "vitest";
import { bundar, kedudukan, kiraSubjek, parseNilai, parseTP, ringkasMurid } from "./kira";
import { SKALA_DEFAULT, peraturan, semakSkala } from "./skala";

/** Jadual rujukan ditaip semula secara bebas daripada PDF (ambang bawah → kod). */
const RUJUKAN = {
  TP_RENDAH: [[90, "TP6"], [75, "TP5"], [60, "TP4"], [40, "TP3"], [20, "TP2"], [0, "TP1"]],
  UASA: [[82, "A"], [66, "B"], [50, "C"], [35, "D"], [20, "E"], [0, "F"]],
  MA: [[90, "A+"], [80, "A"], [70, "A-"], [65, "B+"], [60, "B"], [55, "C+"], [50, "C"], [45, "D"], [40, "E"], [0, "G"]],
} as const;

const rujuk = (jadual: readonly (readonly [number, string])[], p: number) => jadual.find(([min]) => p >= min)![1];
const satu = (m: number, penuh = 100) => ({ kertas: [m], markahPenuh: [penuh] });

describe("skala sah (0–100, tiada jurang/pertindihan)", () => {
  for (const s of Object.values(SKALA_DEFAULT)) {
    it(s.id, () => expect(semakSkala(s.bands)).toEqual([]));
  }
});

describe("peraturan: Peperiksaan (gred) dan PBD (TP) ASING", () => {
  it("Peperiksaan Tahun 1–3: peratus peperiksaan → gred A–F (jadual Sekolah Rendah), tiada TP", () => {
    for (const t of [1, 2, 3]) expect(peraturan("RENDAH", t, "PEPERIKSAAN")).toMatchObject({ skalaGred: "GRED_UASA_RENDAH", skalaTP: null, tpManual: false, adaMarkah: true });
  });
  it("Peperiksaan Tahun 4–6: gred UASA, tiada TP", () => {
    for (const t of [4, 5, 6]) expect(peraturan("RENDAH", t, "PEPERIKSAAN")).toMatchObject({ skalaGred: "GRED_UASA_RENDAH", skalaTP: null, tpManual: false });
  });
  it("Peperiksaan Tingkatan 1–3: gred UASA; Tingkatan 4–5: gred A+–G; tiada TP", () => {
    for (const t of [1, 2, 3]) expect(peraturan("MENENGAH", t, "PEPERIKSAAN")).toMatchObject({ skalaGred: "GRED_UASA_MR", skalaTP: null, tpManual: false });
    for (const t of [4, 5]) expect(peraturan("MENENGAH", t, "PEPERIKSAAN")).toMatchObject({ skalaGred: "GRED_MA", skalaTP: null, tpManual: false });
  });
  it("PBD Rendah (Tahun 1–6): markah → TP, tiada gred", () => {
    for (const t of [1, 2, 3, 4, 5, 6]) expect(peraturan("RENDAH", t, "PBD")).toMatchObject({ skalaGred: null, skalaTP: "TP_RENDAH", adaMarkah: true });
  });
  it("PBD Menengah (Tingkatan 1–5): TP dipilih guru, tiada markah, tiada gred", () => {
    for (const t of [1, 2, 3, 4, 5]) expect(peraturan("MENENGAH", t, "PBD")).toMatchObject({ skalaGred: null, skalaTP: null, tpManual: true, adaMarkah: false });
  });
  it("tahun tidak sah ditolak", () => {
    expect(() => peraturan("RENDAH", 7, "PEPERIKSAAN")).toThrow();
    expect(() => peraturan("MENENGAH", 6, "PBD")).toThrow();
  });
});

describe("setiap peratus 0–100 sepadan dengan PDF", () => {
  for (let p = 0; p <= 100; p++) {
    it(`${p}%`, () => {
      // PEPERIKSAAN → gred sahaja (tiada TP)
      const r4 = kiraSubjek(satu(p), "RENDAH", 4, "PEPERIKSAAN");
      expect(r4.gred).toBe(rujuk(RUJUKAN.UASA, p));
      expect(r4.tp).toBeNull();
      // Tahun 1–3 juga: peratus peperiksaan → gred A–F (jadual Sekolah Rendah)
      for (const t of [1, 2, 3]) {
        const r1 = kiraSubjek(satu(p), "RENDAH", t, "PEPERIKSAAN");
        expect(r1.gred).toBe(rujuk(RUJUKAN.UASA, p));
        expect(r1.tp).toBeNull();
        expect(r1.peratus).toBe(p);
      }
      const t2 = kiraSubjek(satu(p), "MENENGAH", 2, "PEPERIKSAAN");
      expect(t2.gred).toBe(rujuk(RUJUKAN.UASA, p));
      expect(t2.tp).toBeNull();
      const t5 = kiraSubjek(satu(p), "MENENGAH", 5, "PEPERIKSAAN");
      expect(t5.gred).toBe(rujuk(RUJUKAN.MA, p));
      expect(t5.tp).toBeNull();
      // PBD Rendah → TP sahaja (tiada gred)
      for (const t of [1, 4, 6]) {
        const b = kiraSubjek(satu(p), "RENDAH", t, "PBD");
        expect(`TP${b.tp}`).toBe(rujuk(RUJUKAN.TP_RENDAH, p));
        expect(b.gred).toBeNull();
      }
    });
  }
});

describe("contoh dalam PDF", () => {
  it("42/50 = 84% → T4–5: A, UASA: A", () => {
    const t4 = kiraSubjek(satu(42, 50), "MENENGAH", 4, "PEPERIKSAAN");
    expect(t4.peratus).toBe(84);
    expect(t4.gred).toBe("A");
    expect(kiraSubjek(satu(42, 50), "RENDAH", 5, "PEPERIKSAAN").gred).toBe("A");
    expect(kiraSubjek(satu(42, 50), "MENENGAH", 1, "PEPERIKSAAN").gred).toBe("A");
  });
  it("36/50 = 72% → TP4 (PBD Rendah)", () => {
    const r = kiraSubjek(satu(36, 50), "RENDAH", 2, "PBD");
    expect(r.peratus).toBe(72);
    expect(r.tp).toBe(4);
    expect(r.tpTafsiran).toBe("Boleh buat dengan beradab");
  });
});

describe("pembundaran", () => {
  it("49/60 = 81.67% → bundar 82 → A", () => {
    const r = kiraSubjek(satu(49, 60), "RENDAH", 6, "PEPERIKSAAN");
    expect(r.peratus).toBe(81.67);
    expect(r.peratusBulat).toBe(82);
    expect(r.gred).toBe("A");
  });
  it("81.49% kekal B", () => expect(kiraSubjek(satu(81.49), "RENDAH", 6, "PEPERIKSAAN").gred).toBe("B"));
  it("ralat titik terapung: 163/200 = 81.5 → 82", () => expect(kiraSubjek(satu(163, 200), "RENDAH", 6, "PEPERIKSAAN").peratusBulat).toBe(82));
  it("39.5% T4–5 → 40 → E", () => expect(kiraSubjek(satu(79, 200), "MENENGAH", 4, "PEPERIKSAAN").gred).toBe("E"));
  it("bundar", () => {
    expect(bundar(0.5)).toBe(1);
    expect(bundar(64.49)).toBe(64);
    expect(bundar(64.5)).toBe(65);
  });
});

describe("berbilang kertas", () => {
  it("jumlah ÷ jumlah penuh", () => {
    const r = kiraSubjek({ kertas: [30, 45], markahPenuh: [40, 60] }, "MENENGAH", 5, "PEPERIKSAAN");
    expect(r.jumlah).toBe(75);
    expect(r.penuh).toBe(100);
    expect(r.gred).toBe("A-");
  });
  it("kertas belum diisi → BELUM_LENGKAP", () => {
    const r = kiraSubjek({ kertas: [30, null], markahPenuh: [40, 60] }, "MENENGAH", 5, "PEPERIKSAAN");
    expect(r.status).toBe("BELUM_LENGKAP");
    expect(r.gred).toBeNull();
  });
  it("satu kertas TH → dikira 0 dengan amaran", () => {
    const r = kiraSubjek({ kertas: [40, "TH"], markahPenuh: [40, 60] }, "MENENGAH", 5, "PEPERIKSAAN");
    expect(r.status).toBe("OK");
    expect(r.peratus).toBe(40);
    expect(r.gred).toBe("E");
    expect(r.amaran.length).toBe(1);
  });
});

describe("TH, kosong, ralat", () => {
  it("semua TH → TH, tiada gred", () => {
    const r = kiraSubjek(satu("TH" as never), "RENDAH", 5, "PEPERIKSAAN");
    expect(r.status).toBe("TH");
    expect(r.gred).toBeNull();
  });
  it("kosong", () => expect(kiraSubjek({ kertas: [null], markahPenuh: [100] }, "RENDAH", 5, "PEPERIKSAAN").status).toBe("KOSONG"));
  it("markah melebihi penuh → RALAT", () => expect(kiraSubjek(satu(51, 50), "RENDAH", 5, "PEPERIKSAAN").status).toBe("RALAT"));
  it("markah negatif → RALAT", () => expect(kiraSubjek(satu(-1), "RENDAH", 5, "PEPERIKSAAN").status).toBe("RALAT"));
  it("markah penuh 0 → RALAT", () => expect(kiraSubjek(satu(0, 0), "RENDAH", 5, "PEPERIKSAAN").status).toBe("RALAT"));
});

describe("TP guru & pemisahan", () => {
  it("PBD Menengah: TP dipilih guru, tiada markah & tiada gred", () => {
    const r = kiraSubjek({ kertas: [], markahPenuh: [], tpGuru: 5 }, "MENENGAH", 2, "PBD");
    expect(r).toMatchObject({ status: "OK", tp: 5, tpSumber: "GURU", gred: null });
    expect(r.tpTafsiran).toBe("Tahu, faham dan boleh buat dengan beradab terpuji");
    expect(r.peratus).toBeUndefined();
  });
  it("PBD Menengah: tiada TP → KOSONG", () => {
    expect(kiraSubjek({ kertas: [], markahPenuh: [], tpGuru: null }, "MENENGAH", 4, "PBD").status).toBe("KOSONG");
  });
  it("PBD Rendah: TP guru ganti TP auto, tiada gred", () => {
    const r = kiraSubjek({ ...satu(95), tpGuru: 4 }, "RENDAH", 5, "PBD");
    expect(r.tp).toBe(4);
    expect(r.tpSumber).toBe("GURU");
    expect(r.gred).toBeNull();
  });
  it("PEPERIKSAAN: TP guru diabaikan sepenuhnya", () => {
    const r = kiraSubjek({ ...satu(95), tpGuru: 4 }, "MENENGAH", 2, "PEPERIKSAAN");
    expect(r.tp).toBeNull();
    expect(r.gred).toBe("A");
  });
  it("TP 7 → RALAT", () => expect(kiraSubjek({ kertas: [], markahPenuh: [], tpGuru: 7 }, "MENENGAH", 1, "PBD").status).toBe("RALAT"));
});

describe("parse input", () => {
  it("nilai", () => {
    expect(parseNilai(" 45 ")).toBe(45);
    expect(parseNilai("45,5")).toBe(45.5);
    expect(parseNilai("th")).toBe("TH");
    expect(parseNilai("")).toBeNull();
    expect(parseNilai("abc")).toHaveProperty("ralat");
  });
  it("TP", () => {
    expect(parseTP("TP4")).toBe(4);
    expect(parseTP("tp 6")).toBe(6);
    expect(parseTP(3)).toBe(3);
    expect(parseTP("TP7")).toHaveProperty("ralat");
  });
});

describe("ringkasan & kedudukan", () => {
  it("purata hanya subjek OK", () => {
    const ks = [kiraSubjek(satu(80), "RENDAH", 5, "PEPERIKSAAN"), kiraSubjek(satu(60), "RENDAH", 5, "PEPERIKSAAN"), kiraSubjek(satu("TH" as never), "RENDAH", 5, "PEPERIKSAAN")];
    const r = ringkasMurid(ks);
    expect(r.bilSubjek).toBe(2);
    expect(r.purata).toBe(70);
    expect(r.kiraanGred).toEqual({ B: 1, C: 1 });
  });
  it("kedudukan seri", () => expect(kedudukan([70, 90, 70, null, 50])).toEqual([2, 1, 2, null, 4]));
});
