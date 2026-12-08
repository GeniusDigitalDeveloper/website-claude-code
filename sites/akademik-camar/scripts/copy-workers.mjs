// Salin worker PDF.js & Tesseract ke public/ supaya berfungsi dalam eksport statik (tanpa pelayan).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(root, "public/vendor"), { recursive: true });
const files = [
  ["node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/vendor/pdf.worker.min.mjs"],
  ["node_modules/tesseract.js/dist/worker.min.js", "public/vendor/tesseract.worker.min.js"],
];
for (const [from, to] of files) copyFileSync(join(root, from), join(root, to));
console.log("worker disalin:", files.map((f) => f[1]).join(", "));
