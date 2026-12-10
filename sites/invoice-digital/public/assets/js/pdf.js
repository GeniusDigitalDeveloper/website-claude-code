// Penjana PDF sebenar (vektor, A4) dengan jsPDF + AutoTable: jadual boleh bersambung ke halaman seterusnya,
// pengepala jadual diulang, tiada teks terpotong. 8 templat. Untuk invois, sebut harga dan resit.
//
// Fon: tajuk & teks tebal = Poppins Bold; teks biasa/sub (kelabu) = Montserrat. Dibenamkan dalam PDF (jatuh ke Helvetica jika fail fon gagal dimuat).
// Susun atur (semua jenis dokumen):
//  - Kanan atas: tajuk dokumen + NOMBOR SIRI (hitam, tebal) + TARIKH dokumen.
//  - Kiri atas: logo (pilihan), nama syarikat, NO. PENDAFTARAN (penuh, hitam tebal, tepat di bawah nama), alamat, telefon/e-mel.
//  - Di atas garisan footer: KIRI = kod QR (atas) + maklumat bank; KANAN = tandatangan + cop (boleh bertindih).
//    QR/bank/tandatangan/cop semuanya pilihan; saiz logo/QR/tandatangan/cop boleh dilaraskan (company.*Scale atau doc.imgScale.*).
// Beberapa dokumen boleh digabung dalam satu PDF (opts.pdf) untuk cetak pukal.
import { t, getLang } from "./i18n.js";
import { calc, money, fmtDate, num, invoiceStatus, quotationStatus, payOf, caseAddr, download } from "./util.js";

const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Gagal muat " + src)); document.head.append(s); });
let libsP;
export function loadPdfLibs() {
  if (window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API.autoTable) return Promise.resolve();
  return (libsP ||= (async () => {
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js");
  })());
}
// Fon TTF (disajikan dari hosting sendiri, dicache oleh service worker) -> base64 untuk jsPDF
let fontsP;
export function loadFonts() {
  return (fontsP ||= (async () => {
    try {
      const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = new Uint8Array(await r.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
      const [poppins, montserrat, semi] = await Promise.all([get("/assets/fonts/Poppins-Bold.ttf"), get("/assets/fonts/Montserrat-Regular.ttf"), get("/assets/fonts/Montserrat-SemiBold.ttf").catch(() => null)]);
      return { poppins, montserrat, semi };
    } catch (e) { console.warn("fon PDF tidak dapat dimuat, guna Helvetica", e); fontsP = null; return null; }
  })());
}
// Keserasian Microsoft Word / Acrobat: jsPDF 2.5.1 menulis CIDSystemInfo "/Ordering (Identity-H)" (tidak sah, sepatutnya "Identity").
// Output dibetulkan di peringkat bait; panjang rentetan dikekalkan supaya jadual xref kekal tepat.
export function fixPdfOutput(pdf) {
  if (pdf.__fixed) return pdf; pdf.__fixed = true;
  const raw = pdf.output.bind(pdf);
  const bin = () => raw().split("/Ordering (Identity-H)").join("/Ordering (Identity)  ");
  const ab = () => { const s = bin(), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u.buffer; };
  const blob = () => new Blob([ab()], { type: "application/pdf" });
  pdf.output = (type, o) => {
    if (!type) return bin();
    if (type === "arraybuffer") return ab();
    if (type === "blob") return blob();
    if (type === "bloburl" || type === "bloburi") return URL.createObjectURL(blob());
    if (type === "datauristring" || type === "dataurlstring") return `data:application/pdf;filename=${(o && o.filename) || "generated.pdf"};base64,${btoa(bin())}`;
    return raw(type, o);
  };
  pdf.save = (name) => { download(blob(), name || "document.pdf"); return pdf; };
  return pdf;
}
export function registerFonts(pdf, f) {
  if (!f) return { head: "helvetica", body: "helvetica" };
  fixPdfOutput(pdf);
  if (!pdf.__fontsReg) { pdf.addFileToVFS("Poppins-Bold.ttf", f.poppins); pdf.addFont("Poppins-Bold.ttf", "Poppins", "bold"); pdf.addFileToVFS("Montserrat-Regular.ttf", f.montserrat); pdf.addFont("Montserrat-Regular.ttf", "Montserrat", "normal"); if (f.semi) { pdf.addFileToVFS("Montserrat-SemiBold.ttf", f.semi); pdf.addFont("Montserrat-SemiBold.ttf", "Montserrat", "bold"); } pdf.__fontsReg = true; }
  return { head: "Poppins", body: "Montserrat", semi: f.semi ? "Montserrat" : "Poppins" };
}

export const TEMPLATES = {
  classic: { band: false, center: false, head: "accent", zebra: false, rule: true },
  minimal: { band: false, center: false, head: "none", zebra: false, rule: true },
  corporate: { band: false, center: false, head: "dark", zebra: true, rule: true, side: true },
  elegant: { band: false, center: true, head: "none", zebra: false, rule: true, double: true },
  ribbon: { band: false, center: false, head: "accent", zebra: false, rule: false, pill: true },
  compact: { band: false, center: false, head: "none", zebra: false, rule: true, small: true },
};
const hex = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); const n = parseInt(m ? m[1] : "2563eb", 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const clean = (s) => String(s ?? "").replace(/[•●▪■◦○►▶✓✔☑➤→]/g, "-").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/[^\u0009\u000A -ÿ€]/g, "?");
const TITLE = { invoice: "pdf_invoice", quotation: "pdf_quotation", receipt: "pdf_receipt" };
// Tulisan BERWARNA dalam PDF sentiasa Bahasa Inggeris (ketetapan pemilik); teks lain ikut bahasa app
const EN_ACCENT = { invoice: "Invoice", quotation: "Quotation", receipt: "Receipt", bank: "Bank Details", billto: "Bill To", note: "Notes", terms: "Terms & Conditions" };
const isImg = (s) => typeof s === "string" && /^data:image\/(png|jpeg|webp)/.test(s);
export const SCALE_MIN = 40, SCALE_MAX = 180;

// Imej WebP (sandaran bila PNG terlalu besar) ditukar ke PNG sebelum dimasukkan ke PDF - tiada kehilangan bentuk/ketajaman
const pngCache = new Map();
export function webpToPng(src) {
  if (typeof src !== "string" || !src.startsWith("data:image/webp")) return Promise.resolve(src);
  if (pngCache.has(src)) return pngCache.get(src);
  const p = new Promise((res) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0); res(c.toDataURL("image/png")); }; im.onerror = () => res(""); im.src = src; });
  pngCache.set(src, p); return p;
}
export async function buildPdf(type, doc, company = {}, opts = {}) {
  { const k = ["logo", "bankQr", "signature", "stamp"]; const v = await Promise.all(k.map((x) => webpToPng(company && company[x]))); company = { ...(company || {}) }; k.forEach((x, i) => (company[x] = v[i])); }
  await loadPdfLibs(); const fonts = await loadFonts();
  const { jsPDF } = window.jspdf;
  const pdf = opts.pdf || new jsPDF({ unit: "mm", format: "a4", compress: true });
  if (opts.pdf) pdf.addPage(); // dokumen seterusnya dalam PDF gabungan bermula pada halaman baharu
  if (opts.hook) opts.hook(pdf); // cth. perakam lukisan untuk penjana Word (docx.js)
  const startPage = pdf.getNumberOfPages();
  const FN = registerFonts(pdf, fonts);
  const T = TEMPLATES[opts.template] || TEMPLATES[company.template] || TEMPLATES.classic;
  const accent = hex(opts.color || company.color || "#2563eb");
  const dark = [30, 41, 59], grey = [100, 116, 139], white = [255, 255, 255], black = [0, 0, 0];
  const W = 210, H = 297, M = 14, side = T.side ? 6 : 0, L = M + side, R = W - M;
  const setB = () => pdf.setFont(FN.head, "bold");   // tajuk & teks tebal: Poppins Bold
  const setN = () => pdf.setFont(FN.body, "normal"); // teks biasa / sub kelabu: Montserrat
  const txt = (s, x, y, o = {}) => pdf.text(clean(s), x, y, o);
  const setC = (c) => pdf.setTextColor(c[0], c[1], c[2]);
  const scale = (k) => { const v = num(doc.imgScale && doc.imgScale[k]) || num(company[k + "Scale"]) || 100; return Math.min(Math.max(v, SCALE_MIN), SCALE_MAX) / 100; };
  // Letak imej mengikut nisbah asal dalam kotak maxW x maxH; ax/ay = jangkar (left|center|right / top|middle|bottom)
  const fit = (src, x, y, maxW, maxH, ax = "left", ay = "top") => {
    try {
      const p = pdf.getImageProperties(src); const r = Math.min(maxW / p.width, maxH / p.height); const w = p.width * r, h = p.height * r;
      pdf.addImage(src, p.fileType || "PNG", ax === "center" ? x - w / 2 : ax === "right" ? x - w : x, ay === "bottom" ? y - h : ay === "middle" ? y - h / 2 : y, w, h); return { w, h };
    } catch (e) { console.warn("imej", e); return null; }
  };

  // ---------------- Kawasan bawah (di atas garisan footer): dikira DAHULU supaya kandungan tidak memasukinya
  // Susunan (dari atas ke bawah):
  //   1) Tengah: COP (kiri) | TANDATANGAN (kanan) - dua bahagian berasingan, tidak bertindih, setiap satu dengan garisan & kapsyen
  //   2) Kiri: Maklumat Bank, dengan kod QR di SEBELAH KANAN maklumat bank
  const bank = (company.bank || "").trim(), hasQr = isImg(company.bankQr), hasSig = isImg(company.signature), hasChop = isImg(company.stamp);
  const sQr = scale("qr"), sSig = scale("sig"), sStamp = scale("stamp"), sLogo = scale("logo");
  const QR = 30 * sQr, sigW = 48 * sSig, sigH = 20 * sSig, stW = 30 * sStamp, stH = 26 * sStamp;
  const BANK_FS = 10.5, BANK_LH = 5.4, LBL_FS = 9.5;
  const BOTTOM = H - 19, BASE = BOTTOM - 2.6; // baseline baris terakhir maklumat bank
  // (2) Maklumat bank + QR
  setN(); pdf.setFontSize(BANK_FS);
  const QR_CX = W / 2; // QR di tengah-tengah halaman
  const bankMaxW = hasQr ? R - L - QR - 12 : R - L; // teks bank tidak dipotong; QR beralih ke kanan hanya jika perlu
  const bankLines = bank ? pdf.splitTextToSize(clean(bank), bankMaxW) : [];
  const bankTextW = bankLines.reduce((m, l) => Math.max(m, pdf.getTextWidth(l)), 0);
  setB(); pdf.setFontSize(LBL_FS); const lblW = bank ? pdf.getTextWidth(t("pdf_bank")) : 0;
  const hasBankRow = !!(bank || hasQr);
  const firstBase = BASE - Math.max(bankLines.length - 1, 0) * BANK_LH, labelBase = firstBase - 7;
  // QR: tengah halaman (mendatar) & tengah blok maklumat bank (menegak); dianjak ke kanan hanya jika teks bank terlalu lebar
  const qrX = Math.max(QR_CX - QR / 2, bank ? L + Math.max(bankTextW, lblW) + 6 : L);
  const blockMid = bank ? ((labelBase - 4) + (BASE + 1.5)) / 2 : BASE - QR / 2;
  const qrBottom = Math.min(blockMid + QR / 2, H - 18.5), qrTop = qrBottom - QR;
  const bankTop = hasBankRow ? Math.min(bank ? labelBase - 4 : 1e9, hasQr ? qrTop - 1 : 1e9) : BOTTOM;
  // (1) Cop | Tandatangan di tengah
  const COLW = 64, GAP = 18, cols = hasChop ? 2 : 1;
  const rowW = cols * COLW + (cols - 1) * GAP, rowX = W / 2 - rowW / 2;
  const sLineY = hasBankRow ? bankTop - 18 : BASE - 4.6, capY = sLineY + 4.6; // jarak lebih besar antara cop/tandatangan dan maklumat bank (ruang untuk QR)
  const imgH = Math.max(hasChop ? stH : 0, hasSig ? sigH : 0, 12);
  const TOP = sLineY - imgH - 2, LIMIT = TOP - 4; // kandungan mesti berhenti sebelum LIMIT
  const bottomBlock = () => {
    // Cop (kiri) dan Tandatangan (kanan)
    const colsDef = (hasChop ? [{ img: company.stamp, w: stW, h: stH, cap: t("f_stamp") }] : []).concat([{ img: hasSig ? company.signature : "", w: sigW, h: sigH, cap: t("f_signature") }]);
    colsDef.forEach((c, i) => {
      const x0 = rowX + i * (COLW + GAP), cx = x0 + COLW / 2;
      if (c.img) fit(c.img, cx, sLineY - 1, Math.min(c.w, COLW), c.h, "center", "bottom");
      pdf.setDrawColor(...grey); pdf.setLineWidth(0.3); pdf.line(x0, sLineY, x0 + COLW, sLineY);
      setN(); pdf.setFontSize(9); setC(grey); txt(c.cap, cx, capY, { align: "center" });
    });
    // Maklumat bank (kiri) + QR (kanan maklumat bank)
    if (bank) {
      setB(); pdf.setFontSize(LBL_FS); setC(accent); txt(EN_ACCENT.bank, L, labelBase);
      // Nombor akaun (jujukan digit) separa tebal; nama bank & teks lain biasa
      const semi = () => pdf.setFont(FN.semi || FN.body, "bold");
      bankLines.forEach((ln, i) => {
        const yy = firstBase + i * BANK_LH; let x = L; pdf.setFontSize(BANK_FS); setC(dark);
        const parts = ln.split(/(\d[\d\s-]{4,}\d)/);
        parts.forEach((part, k) => { if (!part) return; k % 2 ? semi() : setN(); pdf.setFontSize(BANK_FS); txt(part, x, yy); x += pdf.getTextWidth(part); });
      });
    }
    if (hasQr) { fit(company.bankQr, qrX, qrTop, QR, QR); setN(); pdf.setFontSize(7); setC(grey); txt(t("pdf_scan"), qrX + QR / 2, qrBottom + 3, { align: "center" }); }
  };

  let y = 14;
  if (T.side) { pdf.setFillColor(...accent); pdf.rect(0, 0, 6, H, "F"); }

  // ---------------- Pengepala kiri: logo + nama syarikat + NO. PENDAFTARAN + alamat + telefon/e-mel
  // Ukur dahulu (supaya jalur berwarna cukup tinggi), kemudian lukis.
  let logoW = 0, logoH = 0; const logoSrc = isImg(company.logo) ? company.logo : "";
  if (logoSrc) { try { const p = pdf.getImageProperties(logoSrc); const r = Math.min((46 * sLogo) / p.width, (18 * sLogo) / p.height); logoW = p.width * r; logoH = p.height * r; } catch { /* abaikan */ } }
  const nameX = T.center ? W / 2 : L + (logoW ? logoW + 4 : 0);
  const al = T.center ? { align: "center" } : {};
  const maxTxtW = T.center ? 150 : Math.max(R - nameX - 62, 50); // ruang kiri; kanan dikhaskan untuk tajuk + nombor siri + tarikh
  const yTop = T.center && logoW ? y + logoH + 2 : y;
  setB(); pdf.setFontSize(14);
  const nameLines = pdf.splitTextToSize(clean(company.name || ""), maxTxtW);
  const rawLines = [];
  if (company.regNo) rawLines.push({ s: `${t("pdf_regno")}: ${company.regNo}`, bold: true }); // tepat di bawah nama syarikat, ditulis penuh, hitam tebal
  if (company.address) rawLines.push({ s: caseAddr(company.address, company.addrCase) });
  // Hubungan: "Tel: nombor" dan garis "|" TEBAL hitam (sama seperti No. Pendaftaran); e-mel teks biasa. Jika tak muat sebaris, e-mel turun baris baharu.
  const contactSegs = []; if (company.phone) contactSegs.push({ s: `${t("pdf_tel")} ${company.phone}`, bold: false }); if (company.phone && company.email) contactSegs.push({ s: "   |   ", bold: false }); if (company.email) contactSegs.push({ s: company.email, bold: false });
  if (contactSegs.length) rawLines.push({ segs: contactSegs });
  if (company.website) rawLines.push({ s: company.website });
  const detail = []; pdf.setFontSize(8.5);
  const segW = (segs) => segs.reduce((w, g) => { g.bold ? setB() : setN(); pdf.setFontSize(8.5); return w + pdf.getTextWidth(clean(g.s)); }, 0);
  // Baris yang jatuh di bawah kawasan tajuk/nombor siri/tarikh (kanan atas) boleh guna lebar penuh; baris di sebelah kawasan itu dihadkan.
  let yy = yTop + 4 + (nameLines.length - 1) * 6 + 5; const widthAt = () => (T.center || yy >= 38 ? Math.max(R - nameX, 50) : maxTxtW); const pushed = (n) => { yy += 4 * n; };
  rawLines.forEach((l) => {
    if (l.segs) { // baris hubungan bersegmen
      if (segW(l.segs) <= widthAt() || l.segs.length === 1) { detail.push({ segs: l.segs }); pushed(1); }
      else { const tel = l.segs.filter((g) => g.bold && g.s.trim() !== "|"), mail = l.segs.filter((g) => !g.bold); if (tel.length) { detail.push({ segs: tel }); pushed(1); } if (mail.length) { detail.push({ segs: mail }); pushed(1); } }
      return;
    }
    l.bold ? setB() : setN(); pdf.splitTextToSize(clean(l.s), widthAt()).forEach((p) => { detail.push({ s: p, bold: l.bold }); pushed(1); });
  });
  const textBottom = yTop + 4 + (nameLines.length - 1) * 6 + 5 + detail.length * 4;
  const bandH = T.band ? Math.max(T.bandH || 34, textBottom + 5, y + logoH + 4) : 0;
  if (T.band) { pdf.setFillColor(...accent); pdf.rect(0, 0, W, bandH, "F"); }
  if (logoSrc) fit(logoSrc, T.center ? W / 2 : L, y - 2, 46 * sLogo, 18 * sLogo, T.center ? "center" : "left");
  if (T.center && logoW) y += logoH + 2;
  setB(); pdf.setFontSize(14); setC(T.band ? white : dark);
  nameLines.forEach((ln, i) => txt(ln, nameX, y + 4 + i * 6, al));
  let cy = y + 4 + (nameLines.length - 1) * 6 + 5;
  pdf.setFontSize(8.5);
  detail.forEach((l) => {
    if (l.segs) { let x = T.center ? nameX - segW(l.segs) / 2 : nameX; l.segs.forEach((g) => { g.bold ? (setB(), setC(T.band ? white : black)) : (setN(), setC(T.band ? [235, 245, 255] : grey)); pdf.setFontSize(8.5); txt(g.s, x, cy); x += pdf.getTextWidth(clean(g.s)); }); cy += 4; return; }
    if (l.bold) { setB(); setC(T.band ? white : black); } else { setN(); setC(T.band ? [235, 245, 255] : grey); } pdf.setFontSize(8.5); txt(l.s, nameX, cy, al); cy += 4;
  });

  // ---------------- Pengepala kanan: TAJUK + NOMBOR SIRI (hitam tebal) + TARIKH (satu baris dengan pengepala)
  const title = EN_ACCENT[type].toUpperCase(), serial = String(doc.number || ""), dateTxt = `${t("pdf_date")}: ${fmtDate(doc.date, getLang())}`;
  const y0 = 14;
  const serialAt = (x, yy, align, onBand) => {
    setB(); pdf.setFontSize(11);
    if (onBand) { const w = pdf.getTextWidth(clean(serial)) + 7; pdf.setFillColor(...white); pdf.roundedRect(x - w, yy - 5.2, w, 7.4, 1.6, 1.6, "F"); }
    setC(black); txt(serial, onBand ? x - 3.5 : x, yy, { align: onBand ? "right" : align });
  };
  if (T.center) {
    y = Math.max(cy, y + 14) + 4; setB(); pdf.setFontSize(20); setC(accent); txt(title, W / 2, y, { align: "center" });
    serialAt(W / 2, y + 7.5, "center", false); setN(); pdf.setFontSize(8.5); setC(grey); txt(dateTxt, W / 2, y + 13, { align: "center" }); y += 14;
  } else if (T.pill) {
    pdf.setFillColor(...accent); pdf.roundedRect(R - 52, y0 - 2, 52, 12, 6, 6, "F"); setB(); pdf.setFontSize(13); setC(white); txt(title, R - 26, y0 + 6.2, { align: "center" });
    serialAt(R, y0 + 16, "right", false); setN(); pdf.setFontSize(8.5); setC(grey); txt(dateTxt, R, y0 + 21.5, { align: "right" }); y = Math.max(cy, y0 + 25) + 2;
  } else if (T.band) {
    const ty = bandH / 2 - 5; setB(); pdf.setFontSize(20); setC(white); txt(title, R, ty, { align: "right" });
    serialAt(R, ty + 8.5, "right", true); setN(); pdf.setFontSize(8.5); setC(white); txt(dateTxt, R, ty + 15, { align: "right" }); y = bandH + 4;
  } else {
    const ty = y0 + 6; setB(); pdf.setFontSize(20); setC(accent); txt(title, R, ty, { align: "right" });
    serialAt(R, ty + 8, "right", false); setN(); pdf.setFontSize(8.5); setC(grey); txt(dateTxt, R, ty + 13.5, { align: "right" }); y = Math.max(cy, y0 + 24) + 2;
  }
  if (T.rule) { pdf.setDrawColor(...accent); pdf.setLineWidth(T.double ? 0.2 : 0.5); pdf.line(L, y, R, y); if (T.double) pdf.line(L, y + 1.2, R, y + 1.2); }
  y += 7;

  // ---------------- Pelanggan (kiri) + meta (kanan)
  const status = type === "invoice" ? invoiceStatus(doc) : type === "quotation" ? quotationStatus(doc) : "";
  const meta = type === "receipt"
    ? [[t("pdf_invref"), doc.invoiceNumber || "-"], [t("pdf_status"), t("ps_" + payOf("receipt", doc))]]
    : type === "invoice"
      ? [[t("pdf_status"), status === "cancelled" ? t("st_cancelled") : t("ps_" + payOf("invoice", doc))], ...(doc.dueDate ? [[t("sp_due"), fmtDate(doc.dueDate, getLang())]] : [])]
      : [[t("pdf_status"), t("ps_" + payOf("quotation", doc))]]; // sebut harga: status bayaran yang dipilih (Belum Dibayar / Deposit / Selesai)
  const cust = doc.customer || {};
  setB(); pdf.setFontSize(9); setC(accent); txt(EN_ACCENT.billto, L, y);
  setB(); pdf.setFontSize(10.5); setC(dark); txt(cust.name || doc.customerName || "-", L, y + 5);
  setN(); pdf.setFontSize(8.5); setC(grey); let by = y + 9.5;
  [cust.company, cust.regNo && `${t("pdf_regno")}: ${cust.regNo}`, cust.address && caseAddr(cust.address, company.addrCase), [cust.phone, cust.email].filter(Boolean).join("   |   ")].filter(Boolean)
    .forEach((ln) => pdf.splitTextToSize(clean(ln), 90).forEach((p) => { txt(p, L, by); by += 4; }));
  let my = y;
  meta.forEach(([k, v]) => { setN(); pdf.setFontSize(8.5); setC(grey); txt(k, 124, my); setB(); pdf.setFontSize(9); setC(dark); txt(String(v ?? "-"), R, my, { align: "right" }); my += 5.5; });
  y = Math.max(by, my) + 6;

  // ---------------- Resit
  if (type === "receipt") {
    pdf.setFillColor(...accent.map((c) => 255 - (255 - c) * 0.1)); pdf.setDrawColor(...accent); pdf.roundedRect(L, y, R - L, 26, 2, 2, "FD");
    setN(); pdf.setFontSize(9); setC(grey); txt(t("pdf_amount_paid"), L + 6, y + 8);
    setB(); pdf.setFontSize(22); setC(accent); txt(money(doc.amount), L + 6, y + 19);
    pdf.setFontSize(9); setC(dark); setN(); txt(t("pdf_method") + ": " + t("pm_" + doc.method), R - 6, y + 15, { align: "right" });
    y += 34;
    const rows = [];
    if (doc.invoiceTotal != null) rows.push([t("pdf_invoice_total"), money(doc.invoiceTotal)], [t("pdf_paid_to_date"), money(doc.paidToDate)]);
    rows.push([t("pdf_balance_after"), money(doc.balanceAfter), true]);
    rows.forEach(([k, v, strong]) => {
      if (strong) { pdf.setFillColor(...accent); pdf.roundedRect(104, y - 4.6, R - 104, 7.4, 1.2, 1.2, "F"); setB(); pdf.setFontSize(10); setC(white); }
      else { setN(); pdf.setFontSize(9); setC(dark); }
      txt(k, 107, y); txt(v, R - 3, y, { align: "right" }); y += 6.8;
    });
    y += 3;
    if (doc.note) { setB(); pdf.setFontSize(9); setC(accent); txt(EN_ACCENT.note, L, y); setN(); pdf.setFontSize(9); setC(dark); y += 5; pdf.splitTextToSize(clean(doc.note), R - L).forEach((p) => { if (y > LIMIT) { pdf.addPage(); y = 18; } txt(p, L, y); y += 4.5; }); }
    if (y > LIMIT) { pdf.addPage(); y = 18; }
    bottomBlock(); footer(); return pdf;
  }

  // ---------------- Jadual item (tidak memasuki kawasan bawah)
  const c = calc(doc);
  const head = [["#", t("pdf_desc"), t("pdf_qty"), t("pdf_price"), t("pdf_disc"), t("pdf_amount")]];
  const body = c.items.map((i, k) => [k + 1, clean(i.name + (i.desc ? "\n" + i.desc : "")), num(i.qty), money(i.price).replace("RM ", ""), num(i.discount) ? num(i.discount) + "%" : "-", money(i.amount).replace("RM ", "")]);
  const headFill = T.head === "accent" ? accent : T.head === "dark" ? dark : white;
  const headText = T.head === "none" ? dark : white;
  pdf.autoTable({
    startY: y, head, body, theme: "plain", margin: { left: L, right: M, top: 16, bottom: H - LIMIT },
    styles: { font: FN.body, fontStyle: "normal", fontSize: T.small ? 8 : 9, cellPadding: T.small ? { top: 1.6, bottom: 1.6, left: 2, right: 2 } : { top: 2.6, bottom: 2.6, left: 2.5, right: 2.5 }, textColor: dark, overflow: "linebreak", lineColor: [226, 232, 240], lineWidth: { bottom: 0.2 } },
    headStyles: { font: FN.head, fillColor: headFill, textColor: headText, fontStyle: "bold", fontSize: 8, lineWidth: T.head === "none" ? { bottom: 0.6 } : 0, lineColor: accent },
    alternateRowStyles: T.zebra ? { fillColor: [247, 249, 252] } : {},
    columnStyles: { 0: { cellWidth: 9, halign: "center" }, 1: { cellWidth: "auto" }, 2: { cellWidth: 20, halign: "right" }, 3: { cellWidth: 27, halign: "right" }, 4: { cellWidth: 15, halign: "right" }, 5: { cellWidth: 28, halign: "right" } },
    didParseCell: (d) => { if (d.section === "head" && [2, 3, 4, 5].includes(d.column.index)) d.cell.styles.halign = "right"; if (d.section === "head" && d.column.index === 0) d.cell.styles.halign = "center"; },
  });
  y = pdf.lastAutoTable.finalY + 6;

  // ---------------- Jumlah. Deposit = jumlah diminta (maklumat); Baki = jumlah - semua resit.
  const rows = [[t("pdf_subtotal"), money(c.subtotal)]];
  if (c.docDiscount) rows.push([t("pdf_discount"), "- " + money(c.docDiscount)]);
  if (c.taxRate) rows.push([`${doc.taxName || t("pdf_tax")} (${c.taxRate}%)`, money(c.tax)]);
  rows.push([t("pdf_total"), money(c.total), true]);
  if (type === "invoice") {
    if (c.depositPaid) rows.push([t("pdf_deposit_paid"), "- " + money(c.depositPaid)]);
    if (c.paidReceipts) rows.push([t("pdf_paid"), "- " + money(c.paidReceipts)]);
    if (c.paidTotal) rows.push([t("pdf_balance"), money(c.balance), true]);
  }
  if (y + rows.length * 6.8 + 4 > LIMIT) { pdf.addPage(); y = 18; }
  rows.forEach(([k, v, strong]) => {
    if (strong) { pdf.setFillColor(...accent); pdf.roundedRect(118, y - 4.6, R - 118, 7.4, 1.2, 1.2, "F"); setB(); pdf.setFontSize(10); setC(white); }
    else { setN(); pdf.setFontSize(9); setC(dark); }
    txt(k, 121, y); txt(v, R - 3, y, { align: "right" }); y += 6.8;
  });
  y += 3;

  // ---------------- Nota & terma (mengalir; berhenti sebelum kawasan bawah)
  const block = (label, text) => {
    if (!text) return;
    setN(); pdf.setFontSize(8.5); const ls = pdf.splitTextToSize(clean(text), R - L);
    if (y + 11 > LIMIT) { pdf.addPage(); y = 18; }
    setB(); pdf.setFontSize(9); setC(accent); txt(label, L, y); y += 5;
    setN(); pdf.setFontSize(8.5); setC(dark);
    ls.forEach((p) => { if (y > LIMIT) { pdf.addPage(); y = 18; } txt(p, L, y); y += 4.2; }); y += 3;
  };
  block(EN_ACCENT.note, doc.note);
  block(EN_ACCENT.terms, doc.terms);
  if (y > LIMIT) { pdf.addPage(); y = 18; }
  bottomBlock(); footer(); return pdf;

  function footer() {
    const n = pdf.getNumberOfPages(), total = n - startPage + 1;
    for (let i = startPage; i <= n; i++) {
      pdf.setPage(i); pdf.setDrawColor(226, 232, 240); pdf.setLineWidth(0.2); pdf.line(L, H - 14, R, H - 14);
      setN(); pdf.setFontSize(7.5); setC(grey);
      txt(`${t("pdf_page")} ${i - startPage + 1}/${total}`, R, H - 9.5, { align: "right" });
      // Tengah: "Dijana oleh geniusdigital.space" (pautan boleh klik)
      const pre = t("pdf_generated") + " ", site = "https://geniusdigital.space", url = "https://geniusdigital.space";
      const w1 = pdf.getTextWidth(pre); setB(); pdf.setFontSize(7.5); const w2 = pdf.getTextWidth(site); const x0 = W / 2 - (w1 + w2) / 2;
      setN(); pdf.setFontSize(7.5); setC(grey); txt(pre, x0, H - 9.5);
      setB(); pdf.setFontSize(7.5); setC(accent); txt(site, x0 + w1, H - 9.5); pdf.link(x0 + w1, H - 12.3, w2, 3.8, { url });
    }
  }
}

export const pdfBlob = (pdf) => pdf.output("blob");
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
// Cetak: halaman PDF dilukis sebagai imej A4 tepat (@page size A4, margin 0) supaya hasil cetakan SAMA sebiji dengan pratonton.
// (Mencetak PDF terus melalui pemapar pelayar sering lalai ke saiz kertas Letter dan memotong bahagian bawah/footer.)
let pdfjsP;
const loadPdfjs = () => (pdfjsP ||= (async () => {
  if (!window.pdfjsLib) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  return window.pdfjsLib;
})().catch((e) => { pdfjsP = null; throw e; }));
export async function pdfToImages(pdf, scale = 2.4) {
  const lib = await loadPdfjs();
  const doc = await lib.getDocument({ data: pdf.output("arraybuffer") }).promise; const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i), vp = page.getViewport({ scale });
    const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.95)); out.push(blob ? URL.createObjectURL(blob) : c.toDataURL("image/jpeg", 0.95)); c.width = c.height = 0;
  }
  doc.destroy(); return out;
}
function printPdfViewer(pdf) {
  const url = URL.createObjectURL(pdf.output("blob"));
  if (isIOS()) { window.open(url, "_blank"); return; }
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; f.src = url;
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { window.open(url, "_blank"); } setTimeout(() => { f.remove(); URL.revokeObjectURL(url); }, 60000); };
  document.body.append(f);
}
export async function printPdf(pdf, cached) {
  if (isIOS()) return printPdfViewer(pdf); // iOS tidak membenarkan print() daripada iframe
  let imgs;
  try { imgs = cached && cached.imgs ? cached.imgs : await pdfToImages(pdf); if (cached) cached.imgs = imgs; } catch (e) { console.warn("pdfjs", e); return printPdfViewer(pdf); }
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Cetak</title><style>@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;background:#fff}img{display:block;width:210mm;height:297mm;page-break-after:always;break-after:page}img:last-child{page-break-after:auto;break-after:auto}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${imgs.map((src) => `<img src="${src}" alt="">`).join("")}</body></html>`;
  const f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:hidden";
  document.body.append(f);
  const d = f.contentDocument; d.open(); d.write(html); d.close();
  // Selesai (promise) hanya selepas dialog cetak dibuka -> butang kekal "sibuk" sehingga itu, tiada cetakan berganda
  return new Promise((done) => {
    const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { printPdfViewer(pdf); } setTimeout(() => f.remove(), 60000); done(); };
    const ims = [...d.images]; let left = ims.length;
    if (!left) return go();
    ims.forEach((im) => { if (im.complete) { if (--left === 0) go(); } else im.onload = im.onerror = () => { if (--left === 0) go(); }; });
  });
}
export async function sharePdf(pdf, filename, text) {
  const blob = pdf.output("blob"); const file = new File([blob], filename, { type: "application/pdf" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: filename, text }); return "shared"; } catch (e) { if (e.name === "AbortError") return "cancel"; } }
  return "unsupported";
}
export async function newPdf() { await loadPdfLibs(); const { jsPDF } = window.jspdf; return new jsPDF({ unit: "mm", format: "a4", compress: true }); }

// Pra-muat (semasa app terbiar) supaya klik pertama Pratonton/Cetak/Muat Turun terus pantas
export function warmPdf() {
  return Promise.all([loadPdfLibs().then(() => loadFonts()), loadPdfjs()]).catch((e) => console.warn("pra-muat PDF", e));
}
