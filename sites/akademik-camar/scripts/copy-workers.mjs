// Salin worker PDF.js & Tesseract ke public/ supaya berfungsi dalam eksport statik (tanpa pelayan).
import { copyFileSync, cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(root, "public/vendor"), { recursive: true });
const files = [
  ["node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/vendor/pdf.worker.min.mjs"],
  ["node_modules/tesseract.js/dist/worker.min.js", "public/vendor/tesseract.worker.min.js"],
];
for (const [from, to] of files) copyFileSync(join(root, from), join(root, to));
// Dekoder imej PDF (JBIG2/JPEG2000 — format biasa mesin scanner), fon standard & cmaps.
for (const d of ["wasm", "standard_fonts", "cmaps", "iccs"]) cpSync(join(root, "node_modules/pdfjs-dist", d), join(root, "public/vendor/pdfjs", d), { recursive: true });
// Kamus ejaan untuk menyemak teks OCR (Indonesia/Melayu + Inggeris)
mkdirSync(join(root, "public/vendor/kamus"), { recursive: true });
for (const [from, to] of [
  ["kamus/id_ID.aff", "id.aff"],
  ["kamus/id_ID.dic", "id.dic"],
  ["node_modules/dictionary-en/index.aff", "en.aff"],
  ["node_modules/dictionary-en/index.dic", "en.dic"],
]) copyFileSync(join(root, from), join(root, "public/vendor/kamus", to));
console.log("worker disalin:", files.map((f) => f[1]).join(", "));
