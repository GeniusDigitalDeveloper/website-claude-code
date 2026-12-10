// Penjana fail Microsoft Word (.docx) sebenar (Office Open XML) — boleh dibuka, diedit dan disimpan semula dalam Word / Google Docs / LibreOffice.
// Susun atur ikut PDF: jadual Word sebenar (teks boleh diedit), warna tema, logo / QR / tandatangan / cop sebagai imej.
//  - buildSalesDocx(type, doc, company, opts): Syarikat -> Pelanggan (Sebut Harga / Invois / Resit)
//  - buildSupplierDocx(type, doc): Pembekal -> Syarikat (Sebut Harga / Invois / Resit Pembekal)
import { t, getLang } from "./i18n.js";
import { calc, money, fmtDate, num, caseAddr, invoiceStatus, payOf } from "./util.js";
import { webpToPng } from "./pdf.js";
import { SP_DEFAULT } from "./pdf-supplier.js";

const EN = { invoice: "Invoice", quotation: "Quotation", receipt: "Receipt" };
const W_PAGE = 11906, H_PAGE = 16838, MAR = 794, CW = W_PAGE - MAR * 2; // A4, margin 14 mm (dxa)
const MM = 56.7, EMU = 36000; // 1 mm = 56.7 dxa = 36000 EMU
const DARK = "1E293B", GREY = "64748B", LINE = "E2E8F0", WHITE = "FFFFFF";

// ---------------------------------------------------------------- pembantu XML
const X = (s) => String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hx = (c) => String(c || "").replace("#", "").toUpperCase();
const soft = (c, k = 0.1) => { const h = hx(c); return [0, 2, 4].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k + 255 * (1 - k)).toString(16).padStart(2, "0")).join("").toUpperCase(); };
const rpr = (o) => `<w:rPr>${o.b ? "<w:b/><w:bCs/>" : ""}${o.i ? "<w:i/><w:iCs/>" : ""}${o.color ? `<w:color w:val="${hx(o.color)}"/>` : ""}<w:sz w:val="${Math.round((o.sz || 9) * 2)}"/><w:szCs w:val="${Math.round((o.sz || 9) * 2)}"/>${o.u ? '<w:u w:val="single"/>' : ""}</w:rPr>`;
// Teks (baris baharu -> <w:br/>)
const R = (text, o = {}) => String(text ?? "").split("\n").map((ln, i) => `<w:r>${rpr(o)}${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${X(ln)}</w:t></w:r>`).join("");
const TAB = (o = {}) => `<w:r>${rpr(o)}<w:tab/></w:r>`;
const bd = (side, color, sz = 6) => `<w:${side} w:val="single" w:sz="${sz}" w:space="1" w:color="${hx(color)}"/>`;
// Perenggan: o.jc (left|center|right), o.before/o.after (pt), o.top/o.bottom (warna garisan), o.tabs [[jenis, pos]], o.keep
const P = (runs = "", o = {}) => {
  const pb = o.top || o.bottom ? `<w:pBdr>${o.top ? bd("top", o.top, o.topSz || 6) : ""}${o.bottom ? bd("bottom", o.bottom, o.bottomSz || 6) : ""}</w:pBdr>` : "";
  const tabs = o.tabs ? `<w:tabs>${o.tabs.map(([v, pos]) => `<w:tab w:val="${v}" w:pos="${Math.round(pos)}"/>`).join("")}</w:tabs>` : "";
  return `<w:p><w:pPr>${o.keep ? "<w:keepNext/>" : ""}${pb}${tabs}<w:spacing w:before="${Math.round((o.before || 0) * 20)}" w:after="${Math.round((o.after ?? 0) * 20)}" w:line="${o.line || 252}" w:lineRule="auto"/>${o.jc ? `<w:jc w:val="${o.jc === "right" ? "right" : o.jc === "center" ? "center" : "left"}"/>` : ""}</w:pPr>${runs}</w:p>`;
};
const NONE = `<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/>`;
// Sel jadual: o.w (dxa), o.fill, o.bt/o.bb/o.bl/o.br (warna garisan), o.v (top|center|bottom), o.span, o.mar (dxa)
const C = (content, o = {}) => {
  const b = o.bt || o.bb || o.bl || o.br ? `<w:tcBorders>${o.bt ? bd("top", o.bt, o.btSz || 6) : ""}${o.bl ? bd("left", o.bl, o.blSz || 6) : ""}${o.bb ? bd("bottom", o.bb, o.bbSz || 6) : ""}${o.br ? bd("right", o.br, o.brSz || 6) : ""}</w:tcBorders>` : "";
  const mar = o.mar != null ? `<w:tcMar><w:top w:w="${o.mar}" w:type="dxa"/><w:left w:w="${o.mar}" w:type="dxa"/><w:bottom w:w="${o.mar}" w:type="dxa"/><w:right w:w="${o.mar}" w:type="dxa"/></w:tcMar>` : "";
  return `<w:tc><w:tcPr><w:tcW w:w="${Math.round(o.w)}" w:type="dxa"/>${o.span ? `<w:gridSpan w:val="${o.span}"/>` : ""}${b}${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${hx(o.fill)}"/>` : ""}${mar}<w:vAlign w:val="${o.v || "top"}"/></w:tcPr>${content || P()}</w:tc>`;
};
// Jadual: rows = [[sel, ...]] (rentetan <w:tc>), widths dxa; o.jc, o.pad (dxa kiri/kanan), o.vpad
const TBL = (rows, widths, o = {}) => {
  const tw = widths.reduce((a, b) => a + b, 0);
  return `<w:tbl><w:tblPr><w:tblW w:w="${Math.round(tw)}" w:type="dxa"/>${o.jc ? `<w:jc w:val="${o.jc}"/>` : ""}<w:tblBorders>${NONE}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="${o.vpad ?? 0}" w:type="dxa"/><w:left w:w="${o.pad ?? 0}" w:type="dxa"/><w:bottom w:w="${o.vpad ?? 0}" w:type="dxa"/><w:right w:w="${o.pad ?? 0}" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000" w:firstRow="0" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="1" w:noVBand="1"/></w:tblPr>
<w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${Math.round(w)}"/>`).join("")}</w:tblGrid>${rows.map((r) => `<w:tr>${o.cant ? "<w:trPr><w:cantSplit/></w:trPr>" : ""}${r.join("")}</w:tr>`).join("")}</w:tbl>`;
};

// ---------------------------------------------------------------- imej
class Media {
  constructor() { this.list = []; }
  async add(src) {
    src = await webpToPng(src); const m = /^data:image\/(png|jpeg|jpg);base64,(.+)$/i.exec(src || ""); if (!m) return null;
    const dim = await new Promise((res) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth || 1, h: im.naturalHeight || 1 }); im.onerror = () => res(null); im.src = src; }); if (!dim) return null;
    const ext = m[1].toLowerCase() === "png" ? "png" : "jpeg", n = this.list.length + 1;
    const item = { id: `rIdImg${n}`, n, file: `image${n}.${ext}`, b64: m[2], ...dim }; this.list.push(item); return item;
  }
}
// Imej dalam baris (nisbah asal dikekalkan dalam kotak maxW x maxH mm)
const IMG = (im, maxW, maxH) => {
  if (!im) return ""; const r = Math.min(maxW / im.w, maxH / im.h); const cx = Math.round(im.w * r * EMU), cy = Math.round(im.h * r * EMU);
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${im.n}" name="Gambar ${im.n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${im.n}" name="${im.file}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${im.id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
};

// ---------------------------------------------------------------- pakej .docx
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
let zipP;
const loadZip = () => (zipP ||= new Promise((res, rej) => {
  if (window.JSZip) return res(window.JSZip);
  const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"; s.onload = () => res(window.JSZip); s.onerror = () => { zipP = null; rej(new Error("JSZip")); }; document.head.append(s);
}));
const FIELD = (code, o) => `<w:r>${rpr(o)}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rpr(o)}<w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r>${rpr(o)}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rpr(o)}<w:t>1</w:t></w:r><w:r>${rpr(o)}<w:fldChar w:fldCharType="end"/></w:r>`;
// Footer: [baris tengah pilihan] + "Dijana oleh https://geniusdigital.space" (pautan) + "Halaman X/Y" di kanan
function footerXml(accent, topNote) {
  const g = { sz: 7.5, color: GREY }, site = "https://geniusdigital.space";
  const link = `<w:hyperlink r:id="rIdLink1" w:history="1">${R(site, { sz: 7.5, b: true, color: accent })}</w:hyperlink>`;
  return `${HEAD}<w:ftr ${NS}>${topNote ? P(R(topNote, { sz: 7, color: GREY }), { jc: "center", top: "CBD5E1", before: 2, after: 2 }) : ""}${P(`${TAB(g)}${R(t("pdf_generated") + " ", g)}${link}${TAB(g)}${R(t("pdf_page") + " ", g)}${FIELD("PAGE", g)}${R("/", g)}${FIELD("NUMPAGES", g)}`, { tabs: [["center", CW / 2], ["right", CW]], top: topNote ? null : LINE, before: 3 })}</w:ftr>`;
}
async function pack(body, media, footer, title) {
  const JSZip = await loadZip(); const z = new JSZip(); const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  z.file("[Content_Types].xml", `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`);
  z.file("_rels/.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`);
  z.file("docProps/core.xml", `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(title)}</dc:title><dc:creator>Genius Digital</dc:creator><cp:lastModifiedBy>Genius Digital</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`);
  z.file("docProps/app.xml", `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Microsoft Office Word</Application><DocSecurity>0</DocSecurity><Company>Genius Digital</Company></Properties>`);
  z.file("word/styles.xml", `${HEAD}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:color w:val="${DARK}"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:lang w:val="ms-MY" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`);
  z.file("word/settings.xml", `${HEAD}<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  z.file("word/_rels/document.xml.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdFooter1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${media.list.map((m) => `<Relationship Id="${m.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.file}"/>`).join("")}</Relationships>`);
  z.file("word/_rels/footer1.xml.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdLink1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://geniusdigital.space" TargetMode="External"/></Relationships>`);
  z.file("word/footer1.xml", footer);
  media.list.forEach((m) => z.file(`word/media/${m.file}`, m.b64, { base64: true }));
  z.file("word/document.xml", `${HEAD}<w:document ${NS}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter1"/><w:pgSz w:w="${W_PAGE}" w:h="${H_PAGE}"/><w:pgMar w:top="794" w:right="${MAR}" w:bottom="1134" w:left="${MAR}" w:header="425" w:footer="397" w:gutter="0"/><w:cols w:space="708"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" });
}
const GAP = (pt = 6) => P("", { after: pt });

// ================================================================ SYARIKAT -> PELANGGAN
export async function buildSalesDocx(type, doc, company = {}, opts = {}) {
  const lang = getLang(), media = new Media(), accent = hx(opts.color || doc.color || company.color || "#2563eb"), c = calc(doc);
  const [logo, qr, sig, stamp] = await Promise.all([company.logo, company.bankQr, company.signature, company.stamp].map((s) => media.add(s)));
  const sc = (k) => Math.min(Math.max(num(doc.imgScale && doc.imgScale[k]) || num(company[k + "Scale"]) || 100, 40), 200) / 100;
  let body = "";
  // ---- pengepala: syarikat (kiri) | TAJUK + nombor + tarikh (kanan)
  const contact = [company.phone && `${t("pdf_tel")} ${company.phone}`, company.email].filter(Boolean).join("   |   ");
  const left = (logo ? P(IMG(logo, 46 * sc("logo"), 18 * sc("logo")), { after: 3 }) : "") + P(R(company.name || "", { b: true, sz: 14 }), { after: 1 })
    + (company.regNo ? P(R(`${t("pdf_regno")}: ${company.regNo}`, { b: true, sz: 8.5, color: "000000" })) : "")
    + (company.address ? P(R(caseAddr(company.address, company.addrCase), { sz: 8.5, color: GREY })) : "")
    + (contact ? P(R(contact, { sz: 8.5, color: GREY })) : "") + (company.website ? P(R(company.website, { sz: 8.5, color: GREY })) : "");
  const right = P(R(EN[type].toUpperCase(), { b: true, sz: 20, color: accent }), { jc: "right" }) + P(R(doc.number || "", { b: true, sz: 11, color: "000000" }), { jc: "right", before: 2 })
    + P(R(`${t("pdf_date")}: ${fmtDate(doc.date, lang)}`, { sz: 8.5, color: GREY }), { jc: "right", before: 2 });
  body += TBL([[C(left, { w: 6318 }), C(right, { w: 4000 })]], [6318, 4000]);
  body += P("", { bottom: accent, bottomSz: 8, after: 8 });
  // ---- Bill To (kiri) | meta (kanan)
  const cust = doc.customer || {};
  const custLines = [cust.company, cust.regNo && `${t("pdf_regno")}: ${cust.regNo}`, cust.address && caseAddr(cust.address, company.addrCase), [cust.phone, cust.email].filter(Boolean).join("   |   ")].filter(Boolean);
  const status = type === "invoice" ? invoiceStatus(doc) : "";
  const meta = type === "receipt" ? [[t("pdf_invref"), doc.invoiceNumber || "-"], [t("pdf_status"), t("ps_" + payOf("receipt", doc))]]
    : type === "invoice" ? [[t("pdf_status"), status === "cancelled" ? t("st_cancelled") : t("ps_" + payOf("invoice", doc))], ...(doc.dueDate ? [[t("sp_due"), fmtDate(doc.dueDate, lang)]] : [])] : [];
  const bill = P(R("Bill To", { b: true, sz: 9, color: accent })) + P(R(cust.name || doc.customerName || "-", { b: true, sz: 10.5 }), { before: 2 }) + custLines.map((l) => P(R(l, { sz: 8.5, color: GREY }))).join("");
  const metaX = meta.map(([k, v]) => P(R(k, { sz: 8.5, color: GREY }) + TAB() + R(String(v ?? "-"), { b: true, sz: 9 }), { tabs: [["right", 4000]], after: 3 })).join("");
  body += TBL([[C(bill, { w: 6318 }), C(metaX || P(), { w: 4000 })]], [6318, 4000]) + GAP(10);

  if (type === "receipt") {
    const box = TBL([[C(P(R(t("pdf_amount_paid"), { sz: 9, color: GREY })) + P(R(money(doc.amount), { b: true, sz: 22, color: accent }), { before: 2 }), { w: 6000, v: "center" }),
      C(P(R(`${t("pdf_method")}: ${t("pm_" + doc.method)}`, { sz: 9 }), { jc: "right" }), { w: 4318, v: "center" })]], [6000, 4318], { pad: 170, vpad: 140 });
    body += TBL([[C(box + P("", { line: 120 }), { w: CW, fill: soft(accent), bt: accent, bb: accent, bl: accent, br: accent })]], [CW]) + GAP(10);
    const rows = []; if (doc.invoiceTotal != null) rows.push([t("pdf_invoice_total"), money(doc.invoiceTotal)], [t("pdf_paid_to_date"), money(doc.paidToDate)]);
    rows.push([t("pdf_balance_after"), money(doc.balanceAfter), true]);
    body += totals(rows, accent, 5100) + GAP(8);
    if (doc.note) body += P(R("Notes", { b: true, sz: 9, color: accent }), { keep: true }) + P(R(doc.note, { sz: 9 }), { before: 2, after: 6 });
  } else {
    // ---- jadual item
    const wd = [510, 0, 1134, 1531, 850, 1588]; wd[1] = CW - wd.reduce((a, b) => a + b, 0);
    const hd = ["#", t("pdf_desc"), t("pdf_qty"), t("pdf_price"), t("pdf_disc"), t("pdf_amount")];
    const al = ["center", "left", "right", "right", "right", "right"];
    const rows = [hd.map((h, i) => C(P(R(h, { b: true, sz: 8, color: WHITE }), { jc: al[i] }), { w: wd[i], fill: accent, v: "center" }))];
    c.items.forEach((it, k) => {
      const v = [String(k + 1), null, String(num(it.qty)), money(it.price).replace("RM ", ""), num(it.discount) ? num(it.discount) + "%" : "-", money(it.amount).replace("RM ", "")];
      rows.push(v.map((x, i) => C(i === 1 ? P(R(it.name || "", { sz: 9 })) + (it.desc ? P(R(it.desc, { sz: 8, color: GREY })) : "") : P(R(x, { sz: 9 }), { jc: al[i] }), { w: wd[i], bb: LINE })));
    });
    body += TBL(rows, wd, { pad: 85, vpad: 70, cant: true }) + GAP(8);
    const tr = [[t("pdf_subtotal"), money(c.subtotal)]];
    if (c.docDiscount) tr.push([t("pdf_discount"), "- " + money(c.docDiscount)]);
    if (c.taxRate) tr.push([`${doc.taxName || t("pdf_tax")} (${c.taxRate}%)`, money(c.tax)]);
    tr.push([t("pdf_total"), money(c.total), true]);
    if (type === "invoice") { if (c.depositPaid) tr.push([t("pdf_deposit_paid"), "- " + money(c.depositPaid)]); if (c.paidReceipts) tr.push([t("pdf_paid"), "- " + money(c.paidReceipts)]); if (c.paidTotal) tr.push([t("pdf_balance"), money(c.balance), true]); }
    body += totals(tr, accent, 4400) + GAP(8);
    if (doc.note) body += P(R("Notes", { b: true, sz: 9, color: accent }), { keep: true }) + P(R(doc.note, { sz: 8.5 }), { before: 2, after: 6 });
    if (doc.terms) body += P(R("Terms & Conditions", { b: true, sz: 9, color: accent }), { keep: true }) + P(R(doc.terms, { sz: 8.5 }), { before: 2, after: 6 });
  }
  // ---- cop | tandatangan
  const cols = (stamp ? [{ im: stamp, w: 30 * sc("stamp"), h: 26 * sc("stamp"), cap: t("f_stamp") }] : []).concat([{ im: sig, w: 48 * sc("sig"), h: 20 * sc("sig"), cap: t("f_signature") }]);
  const cw = 3630, gw = 1020; const cells = [], widths = [];
  cols.forEach((x, i) => { if (i) { cells.push(C(P(), { w: gw })); widths.push(gw); }
    cells.push(C(P(x.im ? IMG(x.im, Math.min(x.w, 64), x.h) : "", { jc: "center", after: 2 }) + P(R(x.cap, { sz: 9, color: GREY }), { jc: "center", top: GREY, before: 2 }), { w: cw, v: "bottom" })); widths.push(cw); });
  body += GAP(16) + TBL([cells], widths, { jc: "center" }) + GAP(10);
  // ---- maklumat bank + QR
  const bank = String(company.bank || "").trim();
  if (bank || qr) {
    const bl = (bank ? P(R("Bank Details", { b: true, sz: 9.5, color: accent }), { after: 3 }) + P(R(bank, { sz: 10.5 })) : "");
    body += TBL([[C(bl || P(), { w: qr ? 6818 : CW, v: "center" }), ...(qr ? [C(P(IMG(qr, 30 * sc("qr"), 30 * sc("qr")), { jc: "center" }) + P(R(t("pdf_scan"), { sz: 7, color: GREY }), { jc: "center", before: 2 }), { w: 3500, v: "center" })] : [])]], qr ? [6818, 3500] : [CW]);
  }
  body += P();
  return pack(body, media, footerXml(accent, ""), `${EN[type]} ${doc.number || ""}`);
}
// Jadual jumlah di kanan; baris "kuat" berlatar warna tema, teks putih
function totals(rows, accent, width) {
  const w1 = Math.round(width * 0.55), w2 = width - w1;
  return TBL(rows.map(([k, v, strong]) => [C(P(R(k, { sz: strong ? 10 : 9, b: !!strong, color: strong ? WHITE : DARK })), { w: w1, fill: strong ? accent : null, v: "center" }),
    C(P(R(v, { sz: strong ? 10 : 9, b: !!strong, color: strong ? WHITE : DARK }), { jc: "right" }), { w: w2, fill: strong ? accent : null, v: "center" })]), [w1, w2], { jc: "right", pad: 100, vpad: 60 });
}

// ================================================================ PEMBEKAL -> SYARIKAT
export async function buildSupplierDocx(type, doc) {
  const lang = getLang(), media = new Media(), fr = doc.from || {}, to = doc.to || {};
  const accent = hx(/^#[0-9a-f]{6}$/i.test(doc.color || "") ? doc.color : SP_DEFAULT), SOFT = soft(accent);
  const logo = await media.add(fr.logo);
  let body = "";
  // ---- tajuk + baris maklumat (kiri) | logo (kanan)
  const rows = [[t(type === "quotation" ? "sp_no_q" : type === "invoice" ? "sp_no_i" : "sp_no_r"), doc.number || "-"]];
  rows.push([t(type === "invoice" ? "sp_date_i" : "sp_date"), fmtDate(doc.date, lang)]);
  if (type === "invoice" && doc.dueDate) rows.push([t("sp_due"), fmtDate(doc.dueDate, lang)]);
  if (type === "receipt" && doc.invoiceNumber) rows.push([t("sp_ref"), doc.invoiceNumber]);
  const structured = fr.bankName || fr.bankAcc || fr.bankHolder; const holder = structured ? fr.bankHolder : "";
  if (holder || fr.name) rows.push([t("sp_name"), holder || fr.name]);
  if (structured) { if (fr.bankAcc || fr.bankName) rows.push([(fr.bankName || "Bank") + " :", fr.bankAcc || "-"]); }
  else { const line = String(fr.bank || "").split(/\n/).map((x) => x.trim()).filter(Boolean)[0] || ""; const m = line.match(/^(.*?)[\s:(\-]*(\d[\d\s-]{4,}\d)\)?\s*(.*)$/); if (m) rows.push([((m[1] || "Bank").replace(/[:\-\s]+$/, "") || "Bank") + " :", m[2].trim()]); else if (line) rows.push(["Bank :", line]); }
  const tabPos = Math.min(Math.max(30, ...rows.map(([k]) => String(k).length * 1.75 + 5)), 60) * MM;
  const left = P(R(EN[type], { sz: 24, color: accent }), { after: 8 }) + rows.map(([k, v]) => P(R(k, { sz: 8.5, color: GREY }) + TAB() + R(String(v), { b: true, sz: 9 }), { tabs: [["left", tabPos]], after: 4 })).join("");
  body += TBL([[C(left, { w: 7118 }), C(logo ? P(IMG(logo, 32, 32), { jc: "right" }) : P(), { w: 3200 })]], [7118, 3200]) + GAP(10);
  // ---- dua kotak: Billed By | Billed To
  const lines = (p, isFrom) => {
    let x = P(R(p.company || p.name || "-", { b: true, sz: 8.6 }), { after: 2 });
    if (p.company && p.name && !isFrom) x += P(R(p.name, { sz: 8.6 }), { after: 2 });
    if (p.address) x += P(R(caseAddr(p.address, doc.addrCase), { sz: 8.6 }), { after: 2 });
    [[t("sp_reg"), p.regNo], [t("sp_phone"), p.phone], [t("sp_email"), p.email]].forEach(([k, v]) => { if (v) x += P(R(k + " ", { b: true, sz: 8.6 }) + R(v, { sz: 8.6 }), { after: 2 }); });
    return x;
  };
  const bw = Math.round((CW - 340) / 2);
  const box = (title, p, isFrom) => C(P(R(title, { sz: 13, color: accent }), { after: 6 }) + lines(p, isFrom), { w: bw, fill: SOFT, mar: 230 });
  body += TBL([[box("Billed By", fr, true), C(P(), { w: 340 }), box("Billed To", to, false)]], [bw, 340, bw]) + GAP(12);
  // ---- jadual item
  const wd = [510, 0, 1247, 1588, 1701]; wd[1] = CW - wd.reduce((a, b) => a + b, 0);
  const al = ["left", "left", "center", "center", "center"];
  const head = ["", t("sp_item"), t("sp_qty"), t("sp_rate"), t("sp_amount")];
  const trs = [head.map((h, i) => C(P(R(h, { b: true, sz: 8.6, color: WHITE }), { jc: al[i] }), { w: wd[i], fill: accent, v: "center" }))];
  const items = type === "receipt" ? [{ n: 1, a: t("sp_rec_row", { n: doc.invoiceNumber || "-" }), b: doc.note || "", q: 1, r: money(num(doc.amount)), m: money(num(doc.amount)) }]
    : (doc.items || []).map((i, k) => ({ n: k + 1, a: i.name || "", b: i.desc || "", q: num(i.qty) || 1, r: money(num(i.price)), m: money((num(i.qty) || 1) * num(i.price)) }));
  items.forEach((it) => trs.push([String(it.n), null, String(it.q), it.r, it.m].map((x, i) => C(i === 1 ? P(R(it.a, { sz: 8.6 })) + (it.b ? P(R(it.b, { sz: 8.6 })) : "") : P(R(x, { sz: 8.6 }), { jc: al[i] }), { w: wd[i], fill: SOFT, bb: WHITE, bbSz: 12 }))));
  body += TBL(trs, wd, { pad: 170, vpad: 170, cant: true }) + GAP(10);
  // ---- ringkasan + JUMLAH (MYR)
  const c = calc({ ...doc, taxRate: 0 }); const pre = [], post = []; let bigLabel = t("sp_total"), bigVal = c.total;
  if (type === "receipt") { pre.push([t("pdf_invoice_total"), money(num(doc.invoiceTotal))]); post.push([t("pdf_paid_to_date"), money(num(doc.paidToDate))], [t("pdf_balance"), money(num(doc.balanceAfter))]); bigLabel = t("sp_paid_total"); bigVal = num(doc.amount); }
  else {
    if (c.docDiscount) pre.push([t("pdf_subtotal"), money(c.subtotal)], [t("pdf_discount"), "- " + money(c.docDiscount)]);
    if (type === "invoice" && c.paidTotal) { post.push([t("pdf_deposit_paid"), "- " + money(c.depositPaid)]); if (c.paidReceipts) post.push([t("pdf_paid"), "- " + money(c.paidReceipts)]); post.push([t("pdf_balance"), money(c.balance)]); }
  }
  const tw = 4800, w1 = 2800, w2 = tw - w1;
  const small = ([k, v]) => [C(P(R(k, { sz: 8.8, color: GREY })), { w: w1 }), C(P(R(v, { sz: 8.8 }), { jc: "right" }), { w: w2 })];
  const big = [C(P(R(bigLabel, { b: true, sz: 12 }), { before: 4, after: 4 }), { w: w1, bt: "111827", bb: "111827", btSz: 8, bbSz: 8, v: "center" }), C(P(R(money(bigVal), { b: true, sz: 12.5 }), { jc: "right", before: 4, after: 4 }), { w: w2, bt: "111827", bb: "111827", btSz: 8, bbSz: 8, v: "center" })];
  body += TBL([...pre.map(small), big, ...post.map(small)], [w1, w2], { jc: "right", pad: 60, vpad: 50 }) + GAP(8);
  if (doc.terms) body += P(R("Terms & Conditions", { b: true, sz: 9, color: accent }), { keep: true, before: 4 }) + P(R(doc.terms, { sz: 8.4 }), { before: 2, after: 6 });
  // ---- pertanyaan + garisan panduan (di atas footer)
  if (fr.email || fr.phone) {
    let r = R(t("sp_enq_a") + " ", { sz: 8.8 });
    if (fr.email) r += R(t("sp_enq_email") + " ", { sz: 8.8 }) + R(fr.email, { b: true, sz: 8.8 });
    if (fr.email && fr.phone) r += R(", ", { sz: 8.8 });
    if (fr.phone) r += R(t("sp_enq_call") + " ", { sz: 8.8 }) + R(fr.phone, { b: true, sz: 8.8 });
    body += P(r, { jc: "center", before: 30, after: 4 });
  }
  body += P();
  return pack(body, media, footerXml(accent, t("sp_elec")), `${EN[type]} ${doc.number || ""}`);
}
