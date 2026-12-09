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

export async function bacaFail(f: File, kemajuan: Kemajuan = () => {}, nilai?: (baris: string[]) => number): Promise<HasilBaca> {
  const e = ext(f);
  const jenis = f.type;
  if (["xls", "xlsx", "xlsm", "xlsb", "ods", "csv", "tsv", "txt"].includes(e) || jenis.includes("sheet") || jenis.includes("excel") || jenis === "text/csv") {
    return bacaExcel(f, kemajuan);
  }
  if (e === "docx" || jenis.includes("wordprocessingml")) return bacaWord(f, kemajuan);
  if (e === "doc") throw new Error("Fail .doc (Word lama) tidak dapat dibaca terus. Buka dalam Word dan 'Save As' .docx, atau tangkap gambar halaman.");
  if (e === "pdf" || jenis === "application/pdf") return bacaPdf(f, kemajuan, nilai);
  if (jenis.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "heic", "heif", "bmp", "gif"].includes(e)) return bacaGambar([f], kemajuan, nilai);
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

async function bacaPdf(f: File, kemajuan: Kemajuan, nilai?: (baris: string[]) => number): Promise<HasilBaca> {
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
  const h = await bacaGambar(imej, kemajuan, nilai);
  return { ...h, sumber: "pdf", nota: "PDF imbasan dibaca dengan OCR — sila semak setiap markah sebelum simpan." };
}

type ModGambar = "rata" | "asal";

async function bukaBitmap(b: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(b);
  } catch {
    throw new Error("Format gambar ini tidak dapat dibuka oleh pelayar. Cuba ambil semula dalam JPG/PNG (iPhone: Tetapan > Kamera > Format > Paling Serasi).");
  }
}

/** Had piksel kanvas (iPhone Safari ~16.7 juta). */
const HAD_PIKSEL = 14_000_000;

/**
 * Lukis gambar untuk OCR: putar, skala, kelabu, dan (pilihan) potong kawasan.
 * Mod "asal" = kelabu + kontras. Mod "rata" = buang bayang/cahaya tak sekata (bahagi dengan latar kabur).
 * Kawasan dalam koordinat 0..1 bagi gambar yang telah diputar.
 */
async function lukisGambar(
  bmp: ImageBitmap,
  o: { putar?: number; mod?: ModGambar; skala: number; kawasan?: { x: number; y: number; w: number; h: number } },
): Promise<{ blob: Blob; w: number; h: number }> {
  const putar = o.putar ?? 0;
  const iw = Math.round(bmp.width * o.skala);
  const ih = Math.round(bmp.height * o.skala);
  const sisi = putar % 180 !== 0;
  const W = sisi ? ih : iw;
  const H = sisi ? iw : ih;
  const k = o.kawasan ?? { x: 0, y: 0, w: 1, h: 1 };
  const cx = Math.round(k.x * W);
  const cy = Math.round(k.y * H);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(k.w * W));
  c.height = Math.max(1, Math.round(k.h * H));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.filter = o.mod === "rata" ? "grayscale(1)" : "grayscale(1) contrast(1.35)";
  ctx.translate(W / 2 - cx, H / 2 - cy);
  ctx.rotate((putar * Math.PI) / 180);
  ctx.drawImage(bmp, -iw / 2, -ih / 2, iw, ih);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = "none";
  if (o.mod === "rata") {
    // Latar = versi kecil yang dikaburkan (tulisan hilang, bayang/cahaya kekal) → bahagi
    const lw = Math.max(8, Math.round(c.width / 16));
    const lh = Math.max(8, Math.round(c.height / 16));
    const l = document.createElement("canvas");
    l.width = lw;
    l.height = lh;
    const lc = l.getContext("2d", { willReadFrequently: true })!;
    lc.filter = "blur(3px)";
    lc.drawImage(c, 0, 0, lw, lh);
    const lat = document.createElement("canvas");
    lat.width = c.width;
    lat.height = c.height;
    const latc = lat.getContext("2d", { willReadFrequently: true })!;
    latc.imageSmoothingQuality = "high";
    latc.drawImage(l, 0, 0, c.width, c.height);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const bg = latc.getImageData(0, 0, c.width, c.height).data;
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / Math.max(24, bg[i]);
      const v = Math.max(0, Math.min(255, (r - 0.3) * (255 / 0.65)));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(img, 0, 0);
  }
  const blob = await new Promise<Blob>((res) => c.toBlob((x) => res(x!), "image/png"));
  return { blob, w: W, h: H };
}

interface Kotak { x0: number; y0: number; x1: number; y1: number }
interface GarisOCR {
  text: string;
  confidence?: number;
  bbox: Kotak;
  baseline?: Kotak;
  words?: { text: string; confidence: number; bbox: Kotak }[];
}
interface DataOCR {
  text: string;
  confidence: number;
  blocks?: { paragraphs: { lines: GarisOCR[] }[] }[] | null;
}
const semuaGaris = (d: DataOCR) => (d.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).filter((l) => l.text.trim());

/** Baris teks OCR (Tesseract mod blok tunggal sudah membaca jadual baris demi baris). */
const barisTeks = (d: DataOCR) => d.text.split(/\r?\n/);

/** Tinggi huruf (px) & kawasan bertulis (0..1) daripada bacaan pertama. */
function ukurTeks(d: DataOCR, W: number, H: number) {
  const garis = semuaGaris(d);
  const kata = garis.flatMap((l) => l.words ?? []).filter((w) => w.confidence > 55 && /^[A-Z0-9]{2,}[.,:]?$/.test(w.text));
  const hs = (kata.length >= 5 ? kata.map((w) => w.bbox.y1 - w.bbox.y0) : garis.map((l) => 0.72 * (l.bbox.y1 - l.bbox.y0))).sort((a, b) => a - b);
  const tinggi = hs[Math.floor(hs.length / 2)] || 0;
  const yakin = garis.filter((l) => (l.confidence ?? 60) > 45 && l.text.trim().length >= 2);
  if (!yakin.length || !tinggi) return null;
  const m = tinggi * 2.5;
  const x0 = Math.max(0, Math.min(...yakin.map((l) => l.bbox.x0)) - m);
  const y0 = Math.max(0, Math.min(...yakin.map((l) => l.bbox.y0)) - m);
  const x1 = Math.min(W, Math.max(...yakin.map((l) => l.bbox.x1)) + m);
  const y1 = Math.min(H, Math.max(...yakin.map((l) => l.bbox.y1)) + m);
  return { tinggi, kawasan: { x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H } };
}

/** Penanda antara bacaan/halaman berlainan dalam teks gabungan (slip). */
export const PENANDA_HALAMAN = "##HALAMAN##";
/** Tinggi huruf besar (px) terbaik untuk Tesseract. */
const TINGGI_SASARAN = 45;

/**
 * Baca gambar dengan OCR (dua laluan):
 *  1. Laluan tinjauan (≈2400px): kenal pasti arah kertas, kawasan bertulis dan saiz huruf.
 *  2. Laluan halus: potong kawasan bertulis & besarkan supaya huruf ≈45px (dibahagi jalur jika
 *     melebihi had kanvas telefon) — nombor kecil di lajur markah dibaca jauh lebih tepat.
 * @param nilai (pilihan) menilai teks: 0 = bukan slip, 1 = semua subjek lengkap. Jika diberi,
 *   beberapa bacaan digabung supaya medan yang terlepas dalam satu bacaan diisi oleh bacaan lain.
 */
export async function bacaGambar(fail: Blob[], kemajuan: Kemajuan, nilai?: (baris: string[]) => number): Promise<HasilBaca> {
  kemajuan("Memuatkan enjin OCR (kali pertama mungkin ambil masa)…", 5);
  const T = await import("tesseract.js");
  let langkah = "Membaca teks dalam gambar…";
  let asas = 15;
  const worker = await T.createWorker(["msa", "eng"], 1, {
    workerPath: `${BASE}/vendor/tesseract.worker.min.js`,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") kemajuan(langkah, Math.min(98, Math.round(asas + m.progress * 12)));
    },
  });
  try {
    await worker.setParameters({ preserve_interword_spaces: "1" });
    const semua: string[] = [];
    const mutu = (d: DataOCR) => {
      const t = d.text.split(/\s+/).filter(Boolean);
      const baik = t.filter((w) => /^[A-Za-z]{3,}[.,:]?$/.test(w) || /^\d{1,3}([.,]\d+)?$/.test(w)).length;
      return { skor: baik * (d.confidence / 100), nisbah: t.length ? baik / t.length : 0 };
    };
    const ocr = async (blob: Blob, label: string) => {
      langkah = label;
      kemajuan(langkah, asas);
      const d = (await worker.recognize(blob, {}, { text: true, blocks: true })).data as unknown as DataOCR;
      asas = Math.min(85, asas + 10);
      return d;
    };
    const gabung = (...x: string[][]) => x.flatMap((r) => [PENANDA_HALAMAN, ...r]);

    for (let i = 0; i < fail.length; i++) {
      const no = fail.length > 1 ? ` ${i + 1}/${fail.length}` : "";
      const bmp = await bukaBitmap(fail[i]);
      const s1 = Math.min(3, 2400 / Math.max(bmp.width, bmp.height));

      // 1) Tinjauan: cari arah kertas yang betul
      const tinjau = async (putar: number) => {
        const g = await lukisGambar(bmp, { putar, skala: s1 });
        const d = await ocr(g.blob, `Gambar${no}: ${putar ? `mencuba putaran ${putar}°` : "meninjau"}…`);
        const baris = barisTeks(d);
        return { putar, d, g, baris, m: mutu(d), n: nilai ? nilai(gabung(baris)) : 0 };
      };
      let t = await tinjau(0);
      // Kertas terbaring/terbalik menghasilkan serpihan huruf: keyakinan & nisbah perkataan sebenar rendah
      // Jika penilai slip tiada subjek dikesan, kertas mungkin terbaring (cth laporan PBD landskap)
      const lemah = (x: typeof t) => x.d.confidence < 70 || x.m.nisbah < 0.5 || (!!nilai && x.n === 0);
      if (lemah(t)) {
        for (const putar of [90, 270, 180]) {
          const r = await tinjau(putar);
          if (r.n > t.n || (r.n === t.n && r.m.skor > t.m.skor)) t = r;
          if (!lemah(t)) break;
        }
      }

      // 2) Laluan halus: kawasan bertulis dibesarkan supaya huruf ≈45px
      const halus = async (mod: ModGambar) => {
        const u = ukurTeks(t.d, t.g.w, t.g.h);
        if (!u) return null;
        const s2 = s1 * Math.min(3.5, Math.max(1, TINGGI_SASARAN / u.tinggi));
        const iw = bmp.width * s2;
        const ih = bmp.height * s2;
        const W = t.putar % 180 ? ih : iw;
        const H = t.putar % 180 ? iw : ih;
        const lebar = u.kawasan.w * W;
        const tinggi = u.kawasan.h * H;
        const n = Math.max(1, Math.ceil((lebar * tinggi) / HAD_PIKSEL));
        const tindih = (TINGGI_SASARAN * 4) / H; // jalur bertindih supaya tiada baris terpotong
        const hasil: string[] = [];
        for (let j = 0; j < n; j++) {
          const y = u.kawasan.y + (u.kawasan.h * j) / n - (j ? tindih : 0);
          const h = u.kawasan.h / n + (j ? tindih : 0) + (j < n - 1 ? tindih : 0);
          const g = await lukisGambar(bmp, { putar: t.putar, mod, skala: s2, kawasan: { x: u.kawasan.x, y: Math.max(0, y), w: u.kawasan.w, h: Math.min(h, 1 - Math.max(0, y)) } });
          const d = await ocr(g.blob, `Gambar${no}: membaca terperinci${n > 1 ? ` (bahagian ${j + 1}/${n})` : ""}${mod === "rata" ? " — buang bayang" : ""}…`);
          hasil.push(...barisTeks(d)); // jalur bersambung (bukan halaman baharu)
        }
        return hasil;
      };

      const h1 = await halus("asal");
      if (!nilai) {
        // Bukan slip (cth senarai kelas): satu bacaan sahaja supaya tiada baris berganda
        semua.push(...(h1 ?? t.baris));
        continue;
      }
      let pilihan = gabung(h1 ?? [], t.baris);
      let skor = nilai(pilihan);
      if (skor > 0 && skor < 0.9) {
        const h2 = await halus("rata");
        if (h2) {
          const g2 = gabung(h1 ?? [], t.baris, h2);
          const s2 = nilai(g2);
          if (s2 >= skor) { pilihan = g2; skor = s2; }
        }
      }
      if (skor <= 0) pilihan = h1 ?? t.baris;
      semua.push(...pilihan);
      bmp.close();
    }
    (globalThis as { __ocrTeks?: string[] }).__ocrTeks = semua; // untuk semakan/QA
    return {
      helaian: [{ nama: "Gambar", jadual: barisTeksKeJadual(semua) }],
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
