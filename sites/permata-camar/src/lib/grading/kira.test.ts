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

describe("peraturan peringkat", () => {
  it("Tahun 1–3: TP sahaja", () => {
    for (const t of [1, 2, 3]) expect(peraturan("RENDAH", t)).toMatchObject({ skalaGred: null, skalaTP: "TP_RENDAH", tpManual: false });
  });
  it("Tahun 4–6: gred UASA + TP auto", () => {
    for (const t of [4, 5, 6]) expect(peraturan("RENDAH", t)).toMatchObject({ skalaGred: "GRED_UASA_RENDAH", skalaTP: "TP_RENDAH" });
  });
  it("Tingkatan 1–3: gred UASA + TP manual", () => {
    for (const t of [1, 2, 3]) expect(peraturan("MENENGAH", t)).toMatchObject({ skalaGred: "GRED_UASA_MR", skalaTP: null, tpManual: true });
  });
  it("Tingkatan 4–5: gred A+–G + TP manual", () => {
    for (const t of [4, 5]) expect(peraturan("MENENGAH", t)).toMatchObject({ skalaGred: "GRED_MA", skalaTP: null, tpManual: true });
  });
  it("tahun tidak sah ditolak", () => {
    expect(() => peraturan("RENDAH", 7)).toThrow();
    expect(() => peraturan("MENENGAH", 6)).toThrow();
  });
});

describe("setiap peratus 0–100 sepadan dengan PDF", () => {
  for (let p = 0; p <= 100; p++) {
    it(`${p}%`, () => {
      const r4 = kiraSubjek(satu(p), "RENDAH", 4);
      expect(r4.gred).toBe(rujuk(RUJUKAN.UASA, p));
      expect(`TP${r4.tp}`).toBe(rujuk(RUJUKAN.TP_RENDAH, p));

      const r1 = kiraSubjek(satu(p), "RENDAH", 1);
      expect(r1.gred).toBeNull();
      expect(`TP${r1.tp}`).toBe(rujuk(RUJUKAN.TP_RENDAH, p));

      const t2 = kiraSubjek(satu(p), "MENENGAH", 2);
      expect(t2.gred).toBe(rujuk(RUJUKAN.UASA, p));
      expect(t2.tp).toBeNull();

      const t5 = kiraSubjek(satu(p), "MENENGAH", 5);
      expect(t5.gred).toBe(rujuk(RUJUKAN.MA, p));
      expect(t5.tp).toBeNull();
    });
  }
});

describe("contoh dalam PDF", () => {
  it("42/50 = 84% → T4–5: A, UASA: A", () => {
    const t4 = kiraSubjek(satu(42, 50), "MENENGAH", 4);
    expect(t4.peratus).toBe(84);
    expect(t4.gred).toBe("A");
    expect(kiraSubjek(satu(42, 50), "RENDAH", 5).gred).toBe("A");
    expect(kiraSubjek(satu(42, 50), "MENENGAH", 1).gred).toBe("A");
  });
  it("36/50 = 72% → TP4", () => {
    const r = kiraSubjek(satu(36, 50), "RENDAH", 2);
    expect(r.peratus).toBe(72);
    expect(r.tp).toBe(4);
    expect(r.tpTafsiran).toBe("Boleh buat dengan beradab");
  });
});

describe("pembundaran", () => {
  it("49/60 = 81.67% → bundar 82 → A", () => {
    const r = kiraSubjek(satu(49, 60), "RENDAH", 6);
    expect(r.peratus).toBe(81.67);
    expect(r.peratusBulat).toBe(82);
    expect(r.gred).toBe("A");
  });
  it("81.49% kekal B", () => expect(kiraSubjek(satu(81.49), "RENDAH", 6).gred).toBe("B"));
  it("ralat titik terapung: 163/200 = 81.5 → 82", () => expect(kiraSubjek(satu(163, 200), "RENDAH", 6).peratusBulat).toBe(82));
  it("39.5% T4–5 → 40 → E", () => expect(kiraSubjek(satu(79, 200), "MENENGAH", 4).gred).toBe("E"));
  it("bundar", () => {
    expect(bundar(0.5)).toBe(1);
    expect(bundar(64.49)).toBe(64);
    expect(bundar(64.5)).toBe(65);
  });
});

describe("berbilang kertas", () => {
  it("jumlah ÷ jumlah penuh", () => {
    const r = kiraSubjek({ kertas: [30, 45], markahPenuh: [40, 60] }, "MENENGAH", 5);
    expect(r.jumlah).toBe(75);
    expect(r.penuh).toBe(100);
    expect(r.gred).toBe("A-");
  });
  it("kertas belum diisi → BELUM_LENGKAP", () => {
    const r = kiraSubjek({ kertas: [30, null], markahPenuh: [40, 60] }, "MENENGAH", 5);
    expect(r.status).toBe("BELUM_LENGKAP");
    expect(r.gred).toBeNull();
  });
  it("satu kertas TH → dikira 0 dengan amaran", () => {
    const r = kiraSubjek({ kertas: [40, "TH"], markahPenuh: [40, 60] }, "MENENGAH", 5);
    expect(r.status).toBe("OK");
    expect(r.peratus).toBe(40);
    expect(r.gred).toBe("E");
    expect(r.amaran.length).toBe(1);
  });
});

describe("TH, kosong, ralat", () => {
  it("semua TH → TH, tiada gred", () => {
    const r = kiraSubjek(satu("TH" as never), "RENDAH", 5);
    expect(r.status).toBe("TH");
    expect(r.gred).toBeNull();
  });
  it("kosong", () => expect(kiraSubjek({ kertas: [null], markahPenuh: [100] }, "RENDAH", 5).status).toBe("KOSONG"));
  it("markah melebihi penuh → RALAT", () => expect(kiraSubjek(satu(51, 50), "RENDAH", 5).status).toBe("RALAT"));
  it("markah negatif → RALAT", () => expect(kiraSubjek(satu(-1), "RENDAH", 5).status).toBe("RALAT"));
  it("markah penuh 0 → RALAT", () => expect(kiraSubjek(satu(0, 0), "RENDAH", 5).status).toBe("RALAT"));
});

describe("TP guru", () => {
  it("Menengah: TP manual digunakan", () => {
    const r = kiraSubjek({ ...satu(90), tpGuru: 5 }, "MENENGAH", 2);
    expect(r.tp).toBe(5);
    expect(r.tpSumber).toBe("GURU");
    expect(r.tpTafsiran).toBe("Tahu, faham dan boleh buat dengan beradab terpuji");
  });
  it("Menengah: TP manual walaupun TH", () => {
    const r = kiraSubjek({ kertas: ["TH"], markahPenuh: [100], tpGuru: 3 }, "MENENGAH", 1);
    expect(r.status).toBe("TH");
    expect(r.tp).toBe(3);
  });
  it("Rendah: TP guru ganti TP auto", () => {
    const r = kiraSubjek({ ...satu(95), tpGuru: 4 }, "RENDAH", 5);
    expect(r.tp).toBe(4);
    expect(r.tpSumber).toBe("GURU");
    expect(r.gred).toBe("A");
  });
  it("TP 7 → RALAT", () => expect(kiraSubjek({ ...satu(50), tpGuru: 7 }, "MENENGAH", 1).status).toBe("RALAT"));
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
    const ks = [kiraSubjek(satu(80), "RENDAH", 5), kiraSubjek(satu(60), "RENDAH", 5), kiraSubjek(satu("TH" as never), "RENDAH", 5)];
    const r = ringkasMurid(ks);
    expect(r.bilSubjek).toBe(2);
    expect(r.purata).toBe(70);
    expect(r.kiraanGred).toEqual({ B: 1, C: 1 });
  });
  it("kedudukan seri", () => expect(kedudukan([70, 90, 70, null, 50])).toEqual([2, 1, 2, null, 4]));
});
