// Penjana fail Microsoft Word (.docx) sebenar — SAMA SEBIJI dengan PDF.
// Caranya: PDF yang sama dijana (pdf.js / pdf-supplier.js) sambil setiap lukisan dirakam (teks, garisan, kotak, imej, pautan),
// kemudian setiap satu diletak dalam Word pada kedudukan halaman yang tepat (kotak teks / bentuk / gambar berlabuh pada halaman).
// Fon PDF (Poppins Bold, Montserrat, Montserrat SemiBold) dibenamkan dalam .docx supaya rupa tulisan sama walaupun fon tiada dalam komputer.
// Teks kekal teks sebenar: boleh diklik, diedit dan disimpan dalam Word.
//  - buildSalesDocx(type, doc, company, opts): Syarikat -> Pelanggan (Sebut Harga / Invois / Resit)
//  - buildSupplierDocx(type, doc): Pembekal -> Syarikat (Sebut Harga / Invois / Resit Pembekal)
import { buildPdf, loadFonts } from "./pdf.js";
import { buildSupplierPdf } from "./pdf-supplier.js";

const EN = { invoice: "Invoice", quotation: "Quotation", receipt: "Receipt" };
const PT = 25.4 / 72, EMU = 36000; // 1 pt = 0.3528 mm; 1 mm = 36000 EMU
const E = (mm) => Math.round(mm * EMU);
// Fon: nama keluarga Word + metrik (ascent/descent per saiz fon) — sama dengan fail fon yang dibenam
const FONTS = {
  P: { name: "Poppins", b: true, asc: 1.135, desc: 0.627 },
  M: { name: "Montserrat", b: false, asc: 1.109, desc: 0.453 },
  S: { name: "Montserrat SemiBold", b: false, asc: 1.109, desc: 0.453 },
  H: { name: "Arial", b: false, asc: 0.905, desc: 0.212 },
  HB: { name: "Arial", b: true, asc: 0.905, desc: 0.212 },
};

const X = (s) => String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hx = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || "")); return m ? m[1].toUpperCase() : "000000"; };

// ---------------------------------------------------------------- perakam lukisan jsPDF
function recorder() {
  const ops = [], media = new Map();
  let depth = 0;
  const hook = (pdf) => {
    const page = () => pdf.getCurrentPageInfo().pageNumber;
    const fontKey = () => { const f = pdf.getFont(), n = String(f.fontName || ""), st = String(f.fontStyle || ""); if (n === "Poppins") return "P"; if (n === "Montserrat") return /bold/.test(st) ? "S" : "M"; return /bold/.test(st) ? "HB" : "H"; };
    const wrap = (name, fn) => { const orig = pdf[name].bind(pdf); pdf[name] = (...a) => { if (!depth) { try { fn(...a); } catch (e) { console.warn("rakam", name, e); } } depth++; try { return orig(...a); } finally { depth--; } }; };
    wrap("text", (text, x, y, o = {}) => {
      if (Array.isArray(x)) return; // bentuk lama text(x, y, text) tidak digunakan
      o = o || {}; const fs = pdf.getFontSize(), k = fontKey(), color = hx(pdf.getTextColor());
      let lines = Array.isArray(text) ? text.map(String) : String(text ?? "").split(/\r?\n/);
      if (o.maxWidth && !Array.isArray(text)) lines = pdf.splitTextToSize(String(text), o.maxWidth);
      const step = fs * pdf.getLineHeightFactor() * PT, al = o.align || "left";
      lines.forEach((s, i) => {
        if (!s) return; const w = pdf.getTextWidth(s); let bl = y + i * step;
        if (o.baseline === "top") bl += fs * PT * 0.85; else if (o.baseline === "middle") bl += fs * PT * 0.35; else if (o.baseline === "bottom") bl -= fs * PT * 0.15;
        ops.push({ t: "text", p: page(), s, x: al === "right" ? x - w : al === "center" ? x - w / 2 : x, y: bl, w, fs, k, color, al });
      });
    });
    const shape = (x, y, w, h, style, r = 0) => {
      const st = String(style || "S").toUpperCase(); const fill = /F/.test(st) ? hx(pdf.getFillColor()) : null, stroke = /D|S/.test(st) ? hx(pdf.getDrawColor()) : null;
      if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      ops.push({ t: "rect", p: page(), x, y, w, h, r, fill, stroke, lw: pdf.getLineWidth() });
    };
    wrap("rect", (x, y, w, h, style) => shape(x, y, w, h, style));
    wrap("roundedRect", (x, y, w, h, rx, ry, style) => shape(x, y, w, h, style, Math.min(rx || 0, ry || 0)));
    wrap("line", (x1, y1, x2, y2) => {
      const lw = Math.max(pdf.getLineWidth(), 0.1), c = hx(pdf.getDrawColor()), p = page();
      if (Math.abs(y1 - y2) < 1e-6) ops.push({ t: "rect", p, x: Math.min(x1, x2), y: y1 - lw / 2, w: Math.abs(x2 - x1), h: lw, fill: c });
      else if (Math.abs(x1 - x2) < 1e-6) ops.push({ t: "rect", p, x: x1 - lw / 2, y: Math.min(y1, y2), w: lw, h: Math.abs(y2 - y1), fill: c });
    });
    wrap("addImage", (data, fmt, x, y, w, h) => {
      if (typeof data === "object" && data && !(data instanceof Uint8Array)) ({ imageData: data, x, y, width: w, height: h } = data);
      const m = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(typeof data === "string" ? data : ""); if (!m) return;
      if (!media.has(data)) { const n = media.size + 1, ext = /png/i.test(m[1]) ? "png" : "jpeg"; media.set(data, { id: `rIdImg${n}`, file: `image${n}.${ext}`, b64: m[2] }); }
      ops.push({ t: "img", p: page(), x, y, w, h, im: media.get(data) });
    });
    wrap("link", (x, y, w, h, o = {}) => { if (o && o.url) ops.push({ t: "link", p: page(), x, y, w, h, url: o.url }); });
  };
  return { hook, ops, media };
}

// ---------------------------------------------------------------- kepada XML Word
const SZ = (fs) => Math.max(2, Math.round(fs * 2)); // saiz Word = separuh-poin (integer); lebar diskala supaya sama
const rPr = (k, fs, color) => {
  const f = FONTS[k] || FONTS.M, sz = SZ(fs), sc = Math.round((fs * 2 / sz) * 100);
  return `<w:rPr><w:rFonts w:ascii="${f.name}" w:hAnsi="${f.name}" w:eastAsia="${f.name}" w:cs="${f.name}"/>${f.b ? "<w:b/><w:bCs/>" : '<w:b w:val="0"/><w:bCs w:val="0"/>'}<w:color w:val="${color}"/>${sc !== 100 ? `<w:w w:val="${sc}"/>` : ""}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>`;
};
const run = (g) => `<w:r>${rPr(g.k, g.fs, g.color)}<w:t xml:space="preserve">${X(g.s)}</w:t></w:r>`;
// Teks bersebelahan pada baris sama (cth. "Dijana oleh " + pautan) digabung dalam satu kotak teks
function groupTexts(texts) {
  const out = [];
  texts.forEach((o) => {
    const g = out[out.length - 1];
    if (g && Math.abs(g.y - o.y) < 0.05 && Math.abs(g.x + g.w - o.x) < 0.6 && g.al !== "center" && o.al !== "center") { g.runs.push(o); g.w = o.x + o.w - g.x; g.al = o.al === "right" ? "right" : g.al; return; }
    out.push({ ...o, runs: [o] });
  });
  return out;
}
const hit = (l, o) => o.x < l.x + l.w && o.x + o.w > l.x && o.y > l.y - 1 && o.y - o.fs * PT * 0.7 < l.y + l.h + 1;

function anchor(id, z, x, y, w, h, inner, uri, locks = "") {
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${251658240 + z}" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${E(x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${E(y)}</wp:posOffset></wp:positionV><wp:extent cx="${Math.max(E(w), 1)}" cy="${Math.max(E(h), 1)}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="Objek ${id}"/><wp:cNvGraphicFramePr>${locks}</wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="${uri}">${inner}</a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
}
const WPS = "http://schemas.microsoft.com/office/word/2010/wordprocessingShape", PIC = "http://schemas.openxmlformats.org/drawingml/2006/picture";
const xfrm = (w, h) => `<a:xfrm><a:off x="0" y="0"/><a:ext cx="${Math.max(E(w), 1)}" cy="${Math.max(E(h), 1)}"/></a:xfrm>`;
const alt = (drawing) => `<mc:AlternateContent><mc:Choice Requires="wps">${drawing}</mc:Choice></mc:AlternateContent>`;

function shapeXml(o, id, z) {
  if (o.fill && !o.stroke && !o.r && o.w > 1.5 && o.h > 1.5) o = { ...o, w: o.w + 0.12, h: o.h + 0.12 }; // sel jadual bersebelahan: tindih sedikit, tiada garis putih halus
  const geom = o.r > 0 ? `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${Math.round(Math.min(o.r / Math.max(Math.min(o.w, o.h), 0.01), 0.5) * 100000)}"/></a:avLst></a:prstGeom>` : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>';
  const fill = o.fill ? `<a:solidFill><a:srgbClr val="${o.fill}"/></a:solidFill>` : "<a:noFill/>";
  const ln = o.stroke ? `<a:ln w="${E(o.lw || 0.2)}"><a:solidFill><a:srgbClr val="${o.stroke}"/></a:solidFill></a:ln>` : "<a:ln><a:noFill/></a:ln>";
  const inner = `<wps:wsp><wps:cNvSpPr/><wps:spPr>${xfrm(o.w, o.h)}${geom}${fill}${ln}</wps:spPr><wps:bodyPr rot="0" vert="horz" wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t" anchorCtr="0" upright="1"><a:noAutofit/></wps:bodyPr></wps:wsp>`;
  return alt(anchor(id, z, o.x, o.y, o.w, o.h, inner, WPS));
}
function textXml(g, id, z, linkId) {
  const asc = Math.max(...g.runs.map((r) => (FONTS[r.k] || FONTS.M).asc * r.fs)) * PT, desc = Math.max(...g.runs.map((r) => (FONTS[r.k] || FONTS.M).desc * r.fs)) * PT;
  const slack = g.al === "left" ? g.w * 0.25 + 4 : g.w * 0.1 + 2;
  const w = g.w + slack, x = g.al === "right" ? g.x + g.w - w : g.al === "center" ? g.x + g.w / 2 - w / 2 : g.x, y = g.y - asc, h = asc + desc + 0.3;
  const runs = g.runs.map((r) => { const l = linkId(r); return l ? `<w:hyperlink r:id="${l}" w:history="1">${run(r)}</w:hyperlink>` : run(r); }).join("");
  const p = `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:right="0"/><w:jc w:val="${g.al === "right" ? "right" : g.al === "center" ? "center" : "left"}"/></w:pPr>${runs}</w:p>`;
  const inner = `<wps:wsp><wps:cNvSpPr txBox="1"/><wps:spPr>${xfrm(w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr><wps:txbx><w:txbxContent>${p}</w:txbxContent></wps:txbx><wps:bodyPr rot="0" vert="horz" wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t" anchorCtr="0" upright="1"><a:noAutofit/></wps:bodyPr></wps:wsp>`;
  return alt(anchor(id, z, x, y, w, h, inner, WPS));
}
function imgXml(o, id, z) {
  const inner = `<pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${o.im.file}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${o.im.id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr>${xfrm(o.w, o.h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>`;
  return anchor(id, z, o.x, o.y, o.w, o.h, inner, PIC, '<a:graphicFrameLocks noChangeAspect="1"/>');
}

// ---------------------------------------------------------------- pakej .docx
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
let zipP;
const loadZip = () => (zipP ||= new Promise((res, rej) => {
  if (window.JSZip) return res(window.JSZip);
  const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"; s.onload = () => res(window.JSZip); s.onerror = () => { zipP = null; rej(new Error("JSZip")); }; document.head.append(s);
}));
const guid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase(); return `{${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}}`; };
// Pembenaman fon (ECMA-376 17.8.1): 32 bait pertama fail fon di-XOR dengan kunci GUID (bait diterbalikkan)
function obfuscate(b64, key) {
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const hex = key.replace(/[{}-]/g, ""), kb = []; for (let i = 0; i < 16; i++) kb.push(parseInt(hex.substr(i * 2, 2), 16)); kb.reverse();
  for (let i = 0; i < 32 && i < u.length; i++) u[i] ^= kb[i % 16];
  return u;
}

async function render(rec, title) {
  const fonts = await loadFonts().catch(() => null);
  const pages = Math.max(1, ...rec.ops.map((o) => o.p)); const links = []; let id = 1, z = 1, body = "";
  const linkId = (r) => { const l = rec.ops.find((o) => o.t === "link" && o.p === r.p && hit(o, r)); if (!l) return null; let i = links.indexOf(l.url); if (i < 0) { links.push(l.url); i = links.length - 1; } return `rIdLink${i + 1}`; };
  for (let p = 1; p <= pages; p++) {
    const seq = []; let buf = [];
    const flush = () => { if (buf.length) { groupTexts(buf).forEach((g) => seq.push({ t: "tg", g })); buf = []; } };
    rec.ops.filter((o) => o.p === p).forEach((o) => { if (o.t === "text") buf.push(o); else if (o.t !== "link") { flush(); seq.push(o); } });
    flush();
    const xml = seq.map((o) => (o.t === "tg" ? textXml(o.g, id++, z++, linkId) : o.t === "img" ? imgXml(o, id++, z++) : shapeXml(o, id++, z++))).join("");
    body += `<w:p><w:pPr>${p > 1 ? "<w:pageBreakBefore/>" : ""}<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr>${xml}</w:p>`;
  }
  const JSZip = await loadZip(); const zip = new JSZip(); const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  // fon dibenam (sama dengan fon PDF)
  const emb = fonts ? [["Poppins", "Bold", fonts.poppins], ["Montserrat", "Regular", fonts.montserrat], ...(fonts.semi ? [["Montserrat SemiBold", "Regular", fonts.semi]] : [])]
    .map(([name, kind, b64], i) => ({ name, kind, key: guid(), file: `font${i + 1}.odttf`, rid: `rIdFont${i + 1}`, b64 })) : [];
  emb.forEach((f) => zip.file(`word/fonts/${f.file}`, obfuscate(f.b64, f.key)));
  const media = [...rec.media.values()];
  zip.file("[Content_Types].xml", `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`);
  zip.file("_rels/.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`);
  zip.file("docProps/core.xml", `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(title)}</dc:title><dc:creator>Genius Digital</dc:creator><cp:lastModifiedBy>Genius Digital</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`);
  zip.file("docProps/app.xml", `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Microsoft Office Word</Application><DocSecurity>0</DocSecurity><Pages>${pages}</Pages><Company>Genius Digital</Company></Properties>`);
  zip.file("word/styles.xml", `${HEAD}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Montserrat" w:hAnsi="Montserrat" w:eastAsia="Montserrat" w:cs="Montserrat"/><w:color w:val="1E293B"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:lang w:val="ms-MY" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:u w:val="none"/></w:rPr></w:style></w:styles>`);
  zip.file("word/settings.xml", `${HEAD}<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${emb.length ? "<w:embedTrueTypeFonts/>" : ""}<w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  zip.file("word/fontTable.xml", `${HEAD}<w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${emb.map((f) => `<w:font w:name="${f.name}"><w:charset w:val="00"/><w:family w:val="auto"/><w:pitch w:val="variable"/><w:embed${f.kind} r:id="${f.rid}" w:fontKey="${f.key}"/></w:font>`).join("")}<w:font w:name="Arial"><w:charset w:val="00"/><w:family w:val="swiss"/><w:pitch w:val="variable"/></w:font></w:fonts>`);
  zip.file("word/_rels/fontTable.xml.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${emb.map((f) => `<Relationship Id="${f.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/${f.file}"/>`).join("")}</Relationships>`);
  zip.file("word/_rels/document.xml.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdFontTable" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>${media.map((m) => `<Relationship Id="${m.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.file}"/>`).join("")}${links.map((u, i) => `<Relationship Id="rIdLink${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${X(u)}" TargetMode="External"/>`).join("")}</Relationships>`);
  media.forEach((m) => zip.file(`word/media/${m.file}`, m.b64, { base64: true }));
  zip.file("word/document.xml", `${HEAD}<w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="283" w:right="283" w:bottom="283" w:left="283" w:header="0" w:footer="0" w:gutter="0"/><w:cols w:space="708"/></w:sectPr></w:body></w:document>`);
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" });
}

// ================================================================ SYARIKAT -> PELANGGAN
export async function buildSalesDocx(type, doc, company = {}, opts = {}) {
  const rec = recorder();
  await buildPdf(type, doc, company, { ...opts, pdf: undefined, hook: rec.hook });
  return render(rec, `${EN[type] || ""} ${doc.number || ""}`);
}
// ================================================================ PEMBEKAL -> SYARIKAT
export async function buildSupplierDocx(type, doc) {
  const rec = recorder();
  await buildSupplierPdf(type, doc, { hook: rec.hook });
  return render(rec, `${EN[type] || ""} ${doc.number || ""}`);
}
