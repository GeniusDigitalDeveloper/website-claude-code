"use client";
/* ══════════════════════════════════════════════════════════════
   IMPORT DATA SEDIA ADA → jadual (baris × sel)
   Excel (XLS, XLSX, XLSM, ODS), CSV/TSV/TXT, Word (DOCX), PDF (teks atau imbasan),
   gambar (kamera / galeri: JPG, PNG, WEBP, HEIC*) melalui OCR (Tesseract).
   ══════════════════════════════════════════════════════════════ */

export type Jadual = string[][];
export interface HasilBaca {
  helaian: { nama: string; jadual: Jadual }[];
  sumber: "excel" | "word" | "pdf" | "gambar" | "teks";
  nota?: string;
}
export type Kemajuan = (mesej: string, peratus?: number) => void;

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const ext = (f: File) => (f.name.split(".").pop() ?? "").toLowerCase();

export const TERIMA =
  ".xls,.xlsx,.xlsm,.xlsb,.ods,.csv,.tsv,.txt,.docx,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.bmp,.gif,image/*,application/pdf," +
  "application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv," +
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const bersihSel = (v: unknown) => (v === null || v === undefined ? "" : String(v).replace(/\s+/g, " ").trim());
const buangKosong = (j: Jadual) => j.map((r) => r.map(bersihSel)).filter((r) => r.some((c) => c !== ""));

export async function bacaFail(f: File, kemajuan: Kemajuan = () => {}): Promise<HasilBaca> {
  const e = ext(f);
  const jenis = f.type;
  if (["xls", "xlsx", "xlsm", "xlsb", "ods", "csv", "tsv", "txt"].includes(e) || jenis.includes("sheet") || jenis.includes("excel") || jenis === "text/csv") {
    return bacaExcel(f, kemajuan);
  }
  if (e === "docx" || jenis.includes("wordprocessingml")) return bacaWord(f, kemajuan);
  if (e === "doc") throw new Error("Fail .doc (Word lama) tidak dapat dibaca terus. Buka dalam Word dan 'Save As' .docx, atau tangkap gambar halaman.");
  if (e === "pdf" || jenis === "application/pdf") return bacaPdf(f, kemajuan);
  if (jenis.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "heic", "heif", "bmp", "gif"].includes(e)) return bacaGambar([f], kemajuan);
  // Cuba sebagai hamparan (SheetJS mengenali banyak format)
  return bacaExcel(f, kemajuan);
}

async function bacaExcel(f: File, kemajuan: Kemajuan): Promise<HasilBaca> {
  kemajuan("Membaca hamparan…", 20);
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await f.arrayBuffer(), { type: "array", cellDates: false, raw: false });
  const helaian = wb.SheetNames.map((nama) => ({
    nama,
    jadual: buangKosong(XLSX.utils.sheet_to_json<string[]>(wb.Sheets[nama], { header: 1, raw: false, defval: "" })),
  })).filter((h) => h.jadual.length);
  if (!helaian.length) throw new Error("Hamparan kosong.");
  return { helaian, sumber: ext(f) === "csv" || ext(f) === "txt" || ext(f) === "tsv" ? "teks" : "excel" };
}

async function bacaWord(f: File, kemajuan: Kemajuan): Promise<HasilBaca> {
  kemajuan("Membaca dokumen Word…", 20);
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(await f.arrayBuffer());
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) throw new Error("Dokumen Word tidak sah.");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const teks = (el: Element) =>
    Array.from(el.getElementsByTagNameNS(W, "p"))
      .map((p) => Array.from(p.getElementsByTagNameNS(W, "t")).map((t) => t.textContent ?? "").join(""))
      .join(" ");
  const helaian: HasilBaca["helaian"] = [];
  Array.from(doc.getElementsByTagNameNS(W, "tbl")).forEach((tbl, i) => {
    const rows = Array.from(tbl.getElementsByTagNameNS(W, "tr")).filter((tr) => tr.parentNode === tbl);
    const j = rows.map((tr) => Array.from(tr.getElementsByTagNameNS(W, "tc")).filter((tc) => tc.parentNode === tr).map(teks));
    const b = buangKosong(j);
    if (b.length) helaian.push({ nama: `Jadual ${i + 1}`, jadual: b });
  });
  if (!helaian.length) {
    // Tiada jadual: guna perenggan (dipisah tab / ruang berganda)
    const para = Array.from(doc.getElementsByTagNameNS(W, "p")).map((p) => {
      let s = "";
      p.querySelectorAll("*").forEach((n) => {
        if (n.localName === "t") s += n.textContent ?? "";
        if (n.localName === "tab") s += "\t";
      });
      return s;
    });
    helaian.push({ nama: "Teks", jadual: barisTeksKeJadual(para) });
  }
  return { helaian, sumber: "word" };
}

async function pdfjs() {
  const p = await import("pdfjs-dist");
  p.GlobalWorkerOptions.workerSrc = `${BASE}/vendor/pdf.worker.min.mjs`;
  return p;
}

async function bacaPdf(f: File, kemajuan: Kemajuan): Promise<HasilBaca> {
  kemajuan("Membaca PDF…", 10);
  const P = await pdfjs();
  const V = `${BASE}/vendor/pdfjs/`;
  const pdf = await P.getDocument({
    data: new Uint8Array(await f.arrayBuffer()),
    wasmUrl: `${V}wasm/`, // JBIG2 / JPEG2000 (PDF imbasan)
    standardFontDataUrl: `${V}standard_fonts/`,
    cMapUrl: `${V}cmaps/`,
    cMapPacked: true,
    iccUrl: `${V}iccs/`,
  }).promise;
  const semua: Jadual = [];
  let adaTeks = false;
  for (let n = 1; n <= pdf.numPages; n++) {
    kemajuan(`Membaca halaman ${n}/${pdf.numPages}…`, 10 + (n / pdf.numPages) * 60);
    const page = await pdf.getPage(n);
    const tc = await page.getTextContent();
    const items = (tc.items as { str: string; transform: number[]; width: number }[]).filter((i) => i.str?.trim());
    if (items.length) adaTeks = true;
    // Kumpul ikut kedudukan Y (baris), kemudian X (lajur)
    const baris: { y: number; it: typeof items }[] = [];
    for (const it of items) {
      const y = it.transform[5];
      const b = baris.find((r) => Math.abs(r.y - y) < 3.5);
      if (b) b.it.push(it);
      else baris.push({ y, it: [it] });
    }
    baris.sort((a, b) => b.y - a.y);
    for (const b of baris) {
      b.it.sort((a, c) => a.transform[4] - c.transform[4]);
      const sel: string[] = [];
      let akhirX = -Infinity;
      for (const it of b.it) {
        const x = it.transform[4];
        const jurang = x - akhirX;
        if (sel.length && jurang < 6) sel[sel.length - 1] += (jurang > 1.5 ? " " : "") + it.str;
        else sel.push(it.str);
        akhirX = x + it.width;
      }
      semua.push(sel);
    }
  }
  if (adaTeks) return { helaian: [{ nama: "PDF", jadual: buangKosong(semua) }], sumber: "pdf" };

  // PDF imbasan (tiada teks): render halaman → OCR
  kemajuan("PDF imbasan dikesan — menjalankan OCR…", 70);
  const imej: Blob[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, 10); n++) {
    const page = await pdf.getPage(n);
    const vp = page.getViewport({ scale: 3 });
    const c = document.createElement("canvas");
    c.width = vp.width;
    c.height = vp.height;
    await page.render({ canvas: c, viewport: vp }).promise;
    imej.push(await new Promise<Blob>((res) => c.toBlob((b) => res(b!), "image/png")));
  }
  const h = await bacaGambar(imej, kemajuan);
  return { ...h, sumber: "pdf", nota: "PDF imbasan dibaca dengan OCR — sila semak setiap markah sebelum simpan." };
}

/** Sediakan gambar untuk OCR: tukar HEIC/apa-apa → kanvas, skala, kelabu & kontras. */
async function sediaGambar(b: Blob, putar = 0): Promise<Blob> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(b);
  } catch {
    throw new Error("Format gambar ini tidak dapat dibuka oleh pelayar. Cuba ambil semula dalam JPG/PNG (iPhone: Tetapan > Kamera > Format > Paling Serasi).");
  }
  const skala = Math.min(3, Math.max(1, 2000 / Math.max(bmp.width, bmp.height)));
  const w = Math.round(bmp.width * skala);
  const h = Math.round(bmp.height * skala);
  const c = document.createElement("canvas");
  const sisi = putar % 180 !== 0;
  c.width = sisi ? h : w;
  c.height = sisi ? w : h;
  const ctx = c.getContext("2d")!;
  ctx.filter = "grayscale(1) contrast(1.35)";
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((putar * Math.PI) / 180);
  ctx.drawImage(bmp, -w / 2, -h / 2, w, h);
  return new Promise((res) => c.toBlob((x) => res(x!), "image/png"));
}

export async function bacaGambar(fail: Blob[], kemajuan: Kemajuan): Promise<HasilBaca> {
  kemajuan("Memuatkan enjin OCR (kali pertama mungkin ambil masa)…", 5);
  const T = await import("tesseract.js");
  const worker = await T.createWorker(["msa", "eng"], 1, {
    workerPath: `${BASE}/vendor/tesseract.worker.min.js`,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") kemajuan("Membaca teks dalam gambar…", Math.round(20 + m.progress * 75));
    },
  });
  try {
    const baris: string[] = [];
    for (let i = 0; i < fail.length; i++) {
      kemajuan(`Memproses gambar ${i + 1}/${fail.length}…`, 15);
      // Kertas mungkin terbalik / landskap: jika keyakinan rendah, cuba putar 90° dan 270°, ambil yang terbaik.
      // Kertas mungkin terbaring / terbalik. Teks yang dibaca sisi menghasilkan serpihan huruf (a, Ca, :),
      // jadi nilai mutu = bilangan perkataan sebenar × keyakinan, bukan keyakinan sahaja.
      const mutu = (d: { text: string; confidence: number }) => {
        const t = d.text.split(/\s+/).filter(Boolean);
        const baik = t.filter((w) => /^[A-Za-z]{3,}[.,:]?$/.test(w) || /^\d{1,3}([.,]\d+)?$/.test(w)).length;
        return { skor: baik * (d.confidence / 100), nisbah: t.length ? baik / t.length : 0 };
      };
      let terbaik = (await worker.recognize(await sediaGambar(fail[i]), { rotateAuto: true })).data;
      let m = mutu(terbaik);
      if (terbaik.confidence < 70 || m.nisbah < 0.5) {
        for (const sudut of [90, 270, 180]) {
          kemajuan(`Gambar ${i + 1}: mencuba putaran ${sudut}°…`, 50);
          const d = (await worker.recognize(await sediaGambar(fail[i], sudut), { rotateAuto: true })).data;
          const md = mutu(d);
          if (md.skor > m.skor) { terbaik = d; m = md; }
          if (terbaik.confidence >= 75 && m.nisbah >= 0.6) break;
        }
      }
      baris.push(...terbaik.text.split(/\r?\n/));
    }
    return {
      helaian: [{ nama: "Gambar", jadual: barisTeksKeJadual(baris) }],
      sumber: "gambar",
      nota: "Data daripada gambar dibaca secara automatik (OCR). Sila semak dan betulkan sebelum simpan.",
    };
  } finally {
    await worker.terminate();
  }
}

/** Tukar baris teks bebas → jadual. Format lazim: [bil] NAMA … markah markah … */
export function barisTeksKeJadual(lines: string[]): Jadual {
  const out: Jadual = [];
  for (const raw of lines) {
    const line = raw.replace(/[|¦]/g, "\t").trim();
    if (!line) continue;
    if (line.includes("\t") || /\s{3,}/.test(line)) {
      out.push(line.split(/\t+|\s{3,}/).map((s) => s.trim()).filter(Boolean));
      continue;
    }
    const tok = line.split(/\s+/);
    // buang bil di depan (1, 1., 01)
    if (/^\d{1,3}[.)]?$/.test(tok[0]) && tok.length > 2 && !/^\d/.test(tok[1])) tok.shift();
    const nama: string[] = [];
    let i = 0;
    while (i < tok.length && !/^(\d{1,3}([.,]\d+)?|TH|T\/H|TP\d)$/i.test(tok[i])) nama.push(tok[i++]);
    const nilai = tok.slice(i);
    out.push(nama.length ? [nama.join(" "), ...nilai] : nilai);
  }
  return buangKosong(out);
}
