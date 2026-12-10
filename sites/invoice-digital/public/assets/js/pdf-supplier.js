// PDF dokumen PEMBEKAL -> SYARIKAT (Sebut Harga / Invois / Resit Pembekal) - reka bentuk tersendiri:
//  Kiri atas: tajuk besar ungu + No./Tarikh/Tarikh Akhir/Nama/Bank.  Kanan atas: logo pembekal (PNG/JPEG).
//  Dua kotak ungu lembut: "Dibilkan Oleh" (pembekal) & "Dibilkan Kepada" (syarikat).  Jadual item kepala ungu.
//  Jumlah (MYR) di kanan.  "Untuk sebarang pertanyaan..." di bawah, di atas footer, dipisahkan garisan.
// (Dokumen syarikat -> pelanggan kekal guna pdf.js / reka bentuk asal.)
import { t } from "./i18n.js";
import { calc, money, fmtDate, num, caseAddr } from "./util.js";
import { loadPdfLibs, loadFonts, registerFonts, webpToPng } from "./pdf.js";
import { getLang } from "./i18n.js";

const DARK = [17, 24, 39], GREY = [100, 116, 139], LINE = [203, 213, 225];
const clean = (s) => String(s ?? "").replace(/[•●▪■◦○►▶✓✔☑➤→]/g, "-").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/[^\u0009\u000A -ÿ€]/g, "?");
const isImg = (s) => typeof s === "string" && /^data:image\/(png|jpeg)/.test(s);

export const SP_DEFAULT = "#5b2bb5";
export const SP_COLORS = [["#5b2bb5", "sp_c_purple"], ["#800020", "sp_c_maroon"], ["#1d4ed8", "sp_c_blue"], ["#047857", "sp_c_green"], ["#c2410c", "sp_c_orange"], ["#be185d", "sp_c_pink"], ["#111827", "sp_c_black"]];
// Pisah teks bank kepada nama bank + nombor akaun (cth "CIMB Bank 7643 3435 13" -> ["CIMB Bank", "7643 3435 13"])
function splitBank(txt) {
  const line = String(txt || "").split(/\n/).map((x) => x.trim()).filter(Boolean)[0] || "";
  const m = line.match(/^(.*?)[\s:(\-]*(\d[\d\s-]{4,}\d)\)?\s*(.*)$/);
  if (m) return [(m[1] || "Bank").replace(/[:\-\s]+$/, "") || "Bank", m[2].trim()];
  return line ? ["Bank", line] : null;
}

// type: "quotation" | "invoice" | "receipt"; doc: { number, refNo, date, dueDate, from, to, items, docDiscount, depositPaid, receiptsPaid, ... }
export async function buildSupplierPdf(type, doc, opts = {}) {
  await loadPdfLibs(); const fonts = await loadFonts();
  const { jsPDF } = window.jspdf; const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true }); if (opts.hook) opts.hook(pdf);
  const FN = registerFonts(pdf, fonts), W = 210, H = 297, L = 15, R = 195;
  const setN = () => pdf.setFont(FN.body, "normal"), setB = () => pdf.setFont(FN.head, "bold"), setS = () => pdf.setFont(FN.semi || FN.body, "bold");
  const col = (c) => pdf.setTextColor(...c); const txt = (s, x, y, o) => pdf.text(clean(s), x, y, o);
  const fr = doc.from || {}, to = doc.to || {}; const lang = getLang();
  const hex = /^#[0-9a-f]{6}$/i.test(doc.color || "") ? doc.color : SP_DEFAULT; const PURPLE = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const SOFT = PURPLE.map((v) => Math.round(v * 0.1 + 255 * 0.9)); // warna lembut untuk kotak & baris jadual

  // ---- logo pembekal (kanan atas), bentuk asal dikekalkan
  let logo = await webpToPng(fr.logo);
  if (isImg(logo)) { try { const p = pdf.getImageProperties(logo); const k = Math.min(32 / p.width, 32 / p.height); const w = p.width * k, h = p.height * k; pdf.addImage(logo, p.fileType || "PNG", R - w, 12, w, h); } catch (e) { console.warn("logo", e); } }

  // ---- tajuk + baris maklumat (kiri atas)
  setN(); pdf.setFontSize(24); col(PURPLE); txt(type === "quotation" ? "Quotation" : type === "invoice" ? "Invoice" : "Receipt", L, 23); // tulisan berwarna: sentiasa Bahasa Inggeris
  const rows = [[t(type === "quotation" ? "sp_no_q" : type === "invoice" ? "sp_no_i" : "sp_no_r"), doc.number || "-"]]; // satu nombor sahaja: nombor sistem (PQ-/PI-/PR-)
  rows.push([t(type === "invoice" ? "sp_date_i" : "sp_date"), fmtDate(doc.date, lang)]);
  if (type === "invoice" && doc.dueDate) rows.push([t("sp_due"), fmtDate(doc.dueDate, lang)]);
  if (type === "receipt" && doc.invoiceNumber) rows.push([t("sp_ref"), doc.invoiceNumber]);
  const structured = fr.bankName || fr.bankAcc || fr.bankHolder;
  const holder = structured ? fr.bankHolder : ""; if (holder || fr.name) rows.push([t("sp_name"), holder || fr.name]);
  if (structured) { if (fr.bankAcc || fr.bankName) rows.push([(fr.bankName || "Bank") + " :", fr.bankAcc || "-"]); }
  else { const bk = splitBank(fr.bank); if (bk) rows.push([bk[0] + " :", bk[1]]); }
  setN(); pdf.setFontSize(8.5); const vx = L + Math.min(Math.max(30, ...rows.map(([k]) => pdf.getTextWidth(clean(k)) + 5)), 60); // nilai sejajar; label panjang (cth. nama bank) tidak bertindih
  let y = 34; rows.forEach(([k, v]) => { setN(); pdf.setFontSize(8.5); col(GREY); txt(k, L, y); setB(); pdf.setFontSize(9); col(DARK); txt(String(v), vx, y); y += 6.2; });
  y = Math.max(y + 3, 50);

  // ---- dua kotak: Dibilkan Oleh / Dibilkan Kepada
  const bw = (R - L - 6) / 2, pad = 5;
  const boxLines = (p, isFrom) => {
    const out = []; pdf.setFontSize(8.5);
    setB(); out.push({ s: p.company || p.name || "-", b: true });
    if (p.company && p.name && !isFrom) out.push({ s: p.name });
    setN(); (p.address ? pdf.splitTextToSize(clean(caseAddr(p.address, doc.addrCase)), bw - pad * 2) : []).forEach((l) => out.push({ s: l }));
    if (p.regNo) out.push({ k: t("sp_reg"), s: p.regNo });
    if (p.phone) out.push({ k: t("sp_phone"), s: p.phone });
    if (p.email) out.push({ k: t("sp_email"), s: p.email });
    return out;
  };
  const A = boxLines(fr, true), Bx = boxLines(to, false); const bh = 16 + Math.max(A.length, Bx.length) * 4.6 + 3;
  [["Billed By", A, L], ["Billed To", Bx, L + bw + 6]].forEach(([title, lines, x]) => {
    pdf.setFillColor(...SOFT); pdf.roundedRect(x, y, bw, bh, 2, 2, "F");
    setN(); pdf.setFontSize(13); col(PURPLE); txt(title, x + pad, y + 8);
    let ly = y + 14; lines.forEach((l) => {
      pdf.setFontSize(8.6); col(DARK);
      if (l.k) { setB(); txt(l.k + " ", x + pad, ly); const w = pdf.getTextWidth(clean(l.k + " ")); setN(); txt(l.s, x + pad + w, ly); }
      else { l.b ? setB() : setN(); txt(l.s, x + pad, ly); }
      ly += 4.6;
    });
  });
  y += bh + 8;

  // ---- jadual item
  const FOOT = 34; // ruang bawah untuk pertanyaan + footer
  const body = type === "receipt"
    ? [[1, `${t("sp_rec_row", { n: doc.invoiceNumber || "-" })}${doc.note ? "\n" + doc.note : ""}`, 1, money(num(doc.amount)).replace("RM ", "RM "), money(num(doc.amount))]]
    : (doc.items || []).map((i, k) => [k + 1, [i.name, i.desc].filter(Boolean).join("\n"), num(i.qty) || 1, money(num(i.price)), money((num(i.qty) || 1) * num(i.price))]);
  pdf.autoTable({
    startY: y, margin: { left: L, right: W - R, bottom: FOOT + 4 }, theme: "plain",
    head: [["", t("sp_item"), t("sp_qty"), t("sp_rate"), t("sp_amount")]], body,
    styles: { font: FN.body, fontStyle: "normal", fontSize: 8.6, textColor: DARK, cellPadding: { top: 3, bottom: 3, left: 3, right: 3 }, overflow: "linebreak", fillColor: SOFT, lineColor: [255, 255, 255], lineWidth: { bottom: 0.6 } },
    headStyles: { font: FN.head, fontStyle: "bold", fillColor: PURPLE, textColor: [255, 255, 255], fontSize: 8.6, lineWidth: 0 },
    columnStyles: { 0: { cellWidth: 9, halign: "left" }, 2: { cellWidth: 22, halign: "center" }, 3: { cellWidth: 28, halign: "center" }, 4: { cellWidth: 30, halign: "center" } },
    didParseCell: (d) => { if (d.section === "head" && d.column.index >= 2) d.cell.styles.halign = "center"; },
  });
  y = pdf.lastAutoTable.finalY + 6;

  // ---- ringkasan + JUMLAH (MYR): baris kecil SEBELUM jumlah (subjumlah, diskaun / resit: jumlah invois...), SELEPAS jumlah (deposit, dibayar, baki)
  const c = calc({ ...doc, taxRate: 0 }); let rx = 128;
  const pre = [], post = []; let bigLabel = t("sp_total"), bigVal = c.total;
  if (type === "receipt") { pre.push([t("pdf_invoice_total"), money(num(doc.invoiceTotal))]); post.push([t("pdf_paid_to_date"), money(num(doc.paidToDate))], [t("pdf_balance"), money(num(doc.balanceAfter))]); bigLabel = t("sp_paid_total"); bigVal = num(doc.amount); }
  else {
    if (c.docDiscount) pre.push([t("pdf_subtotal"), money(c.subtotal)], [t("pdf_discount"), "- " + money(c.docDiscount)]);
    if (type === "invoice" && c.paidTotal) { post.push([t("pdf_deposit_paid"), "- " + money(c.depositPaid)]); if (c.paidReceipts) post.push([t("pdf_paid"), "- " + money(c.paidReceipts)]); post.push([t("pdf_balance"), money(c.balance)]); }
  }
  // lebar jumlah besar: pastikan label & nilai tidak bertindih
  setS(); pdf.setFontSize(12); const lw = pdf.getTextWidth(clean(bigLabel)); setB(); pdf.setFontSize(12.5); const vw = pdf.getTextWidth(clean(money(bigVal)));
  rx = Math.min(rx, R - lw - vw - 10);
  if (y + (pre.length + post.length) * 6 + 18 + (type !== "quotation" ? 9 : 0) > H - FOOT) { pdf.addPage(); y = 20; }
  const smallRows = (arr) => arr.forEach(([k, v]) => { setN(); pdf.setFontSize(8.8); col(GREY); txt(k, rx, y); col(DARK); txt(v, R, y, { align: "right" }); y += 6; });
  smallRows(pre);
  pdf.setDrawColor(...DARK); pdf.setLineWidth(0.35); pdf.line(rx, y, R, y);
  setS(); pdf.setFontSize(12); col(DARK); txt(bigLabel, rx + 1, y + 7); setB(); pdf.setFontSize(12.5); txt(money(bigVal), R - 1, y + 7, { align: "right" });
  pdf.line(rx, y + 10.5, R, y + 10.5); y += 17;
  smallRows(post);
  // ---- status bayaran (invois / resit): label + lencana berwarna (Belum Dibayar / Deposit / Selesai)
  if (type !== "quotation") {
    const ps = type === "receipt" ? (["deposit", "paid"].includes(doc.payStatus) ? doc.payStatus : num(doc.balanceAfter) <= 0.004 ? "paid" : "deposit")
      : ["unpaid", "deposit", "paid"].includes(doc.payStatus) ? doc.payStatus : c.total > 0 && c.balance <= 0.004 ? "paid" : c.paidTotal > 0.004 ? "deposit" : "unpaid";
    const PS = { unpaid: [220, 38, 38], deposit: [217, 119, 6], paid: [22, 163, 74] }[ps], lbl = t("ps_" + ps);
    y += 1; setN(); pdf.setFontSize(8.8); col(GREY); txt(t("pdf_status"), rx, y);
    setB(); pdf.setFontSize(8.5); const pw = pdf.getTextWidth(clean(lbl)) + 8; pdf.setFillColor(...PS); pdf.roundedRect(R - pw, y - 4.4, pw, 6.4, 3.2, 3.2, "F");
    col([255, 255, 255]); txt(lbl, R - pw / 2, y, { align: "center" }); y += 8;
  }

  // ---- terma (jika ada)
  if (doc.terms) { y += 2; if (y > H - FOOT - 12) { pdf.addPage(); y = 20; } setB(); pdf.setFontSize(9); col(PURPLE); txt("Terms & Conditions", L, y); y += 5; setN(); pdf.setFontSize(8.4); col(DARK);
    pdf.splitTextToSize(clean(doc.terms), R - L).forEach((l) => { if (y > H - FOOT - 4) { pdf.addPage(); y = 20; } txt(l, L, y); y += 4.2; }); }

  // ---- pertanyaan (di atas footer) + garisan pemisah + footer setiap halaman
  const n = pdf.getNumberOfPages();
  pdf.setPage(n);
  const segs = []; const e = fr.email, ph = fr.phone;
  if (e || ph) {
    segs.push({ s: t("sp_enq_a") + " " });
    if (e) segs.push({ s: t("sp_enq_email") + " " }, { s: e, b: true });
    if (e && ph) segs.push({ s: ", " });
    if (ph) segs.push({ s: t("sp_enq_call") + " " }, { s: ph, b: true });
    let total = 0; segs.forEach((g) => { g.b ? setB() : setN(); pdf.setFontSize(8.8); total += pdf.getTextWidth(clean(g.s)); });
    let x = W / 2 - total / 2; segs.forEach((g) => { g.b ? setB() : setN(); pdf.setFontSize(8.8); col(DARK); txt(g.s, x, H - 27); x += pdf.getTextWidth(clean(g.s)); });
  }
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i); pdf.setDrawColor(...LINE); pdf.setLineWidth(0.3); pdf.line(L, H - 21, R, H - 21);
    setN(); pdf.setFontSize(7); col(GREY); txt(t("sp_elec"), W / 2, H - 16, { align: "center" });
    const pre = t("pdf_generated") + " ", site = "https://geniusdigital.space"; pdf.setFontSize(7.2);
    const w1 = pdf.getTextWidth(pre); setB(); const w2 = pdf.getTextWidth(site); const x0 = W / 2 - (w1 + w2) / 2;
    setN(); col(GREY); txt(pre, x0, H - 11); setB(); col(PURPLE); txt(site, x0 + w1, H - 11); pdf.link(x0 + w1, H - 13.8, w2, 3.8, { url: site });
    setN(); col(GREY); txt(`${t("pdf_page")} ${i}/${n}`, R, H - 11, { align: "right" });
  }
  return pdf;
}
