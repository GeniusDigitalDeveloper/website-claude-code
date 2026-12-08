// Pelayan statik ringkas untuk uji out/ seperti Firebase Hosting (cleanUrls) di http://localhost:4173/akademik
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const out = fileURLToPath(new URL("../out", import.meta.url));
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "/akademik";
const port = Number(process.env.PORT || 4173);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".ico": "image/x-icon", ".txt": "text/plain", ".webmanifest": "application/manifest+json" };
async function file(p) { try { const s = await stat(p); return s.isFile() ? p : null; } catch { return null; } }
createServer(async (req, res) => {
  let url = decodeURIComponent((req.url || "/").split("?")[0]);
  if (url === "/" ) { res.writeHead(302, { Location: base || "/" }); return res.end(); }
  if (base && url.startsWith(base)) url = url.slice(base.length) || "/";
  const rel = normalize(url).replace(/^(\.\.[/\\])+/, "");
  const tries = [join(out, rel), join(out, rel + ".html"), join(out, rel, "index.html")];
  for (const t of tries) { const f = await file(t); if (f) { res.writeHead(200, { "Content-Type": types[extname(f)] || "application/octet-stream" }); return res.end(await readFile(f)); } }
  const nf = await file(join(out, "404.html"));
  res.writeHead(404, { "Content-Type": "text/html" }); res.end(nf ? await readFile(nf) : "404");
}).listen(port, () => console.log(`http://localhost:${port}${base}`));
