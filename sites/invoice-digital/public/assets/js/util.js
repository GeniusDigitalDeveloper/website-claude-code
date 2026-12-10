// Utiliti: DOM, format, masa Malaysia, kiraan dokumen.
export const TZ = "Asia/Kuala_Lumpur";
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Gaya tulisan alamat dalam PDF: "title" (Capitalize Each Word, default) atau "upper" (HURUF BESAR SEMUA).
// Kod yang mengandungi nombor (cth. 2A, SS2/3, B-12-3) ditulis huruf besar.
export const ADDR_CASES = ["title", "upper"];
export const caseAddr = (s, mode) => {
  s = String(s ?? ""); if (mode === "upper") return s.toLocaleUpperCase("ms-MY");
  return s.split(/(\s+)/).map((w) => (!/\p{L}/u.test(w) ? w : /\d/.test(w) ? w.toLocaleUpperCase("ms-MY") : w.toLocaleLowerCase("ms-MY").replace(/(^|[(\/\-.'"])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase("ms-MY")))).join("");
};
export const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const money = (n) => "RM " + round2(num(n)).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Tarikh/masa Malaysia (UTC+8) — tidak bergantung pada zon masa peranti.
function partsMY(d = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const o = {}; p.forEach((x) => (o[x.type] = x.value)); return o;
}
export const todayMY = (d) => { const p = partsMY(d); return `${p.year}-${p.month}-${p.day}`; };
export const monthMY = (d) => todayMY(d).slice(0, 7);
export const yearMY = (d) => todayMY(d).slice(0, 4);
export const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const fmtDate = (iso, lang = "ms") => {
  if (!iso) return "-";
  const d = new Date(iso + "T00:00:00Z");
  return new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-GB", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" }).format(d);
};
export const fmtTs = (ts, lang = "ms") => {
  if (!ts) return "-";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-GB", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" }).format(d);
};

// Kiraan jumlah dokumen
export function calc(doc) {
  const items = (doc.items || []).map((i) => {
    const gross = num(i.qty) * num(i.price);
    const disc = gross * (Math.min(Math.max(num(i.discount), 0), 100) / 100);
    return { ...i, amount: round2(gross - disc) };
  });
  const subtotal = round2(items.reduce((s, i) => s + i.amount, 0));
  const docDiscount = round2(Math.min(Math.max(num(doc.docDiscount), 0), subtotal));
  const taxable = round2(subtotal - docDiscount);
  const taxRate = Math.max(num(doc.taxRate), 0);
  const tax = round2(taxable * taxRate / 100);
  const total = round2(taxable + tax);
  const deposit = round2(Math.max(num(doc.deposit), 0));
  const paidReceipts = round2(num(doc.receiptsPaid));
  // depositPaid = deposit yang DIBAYAR semasa invois (ditetapkan di borang invois). Baki = jumlah - deposit - semua resit.
  const depositPaid = round2(Math.min(Math.max(num(doc.depositPaid), 0), total));
  const paidTotal = round2(depositPaid + paidReceipts);
  const balance = round2(Math.max(total - paidTotal, 0));
  return { items, subtotal, docDiscount, taxable, tax, taxRate, total, deposit, depositPaid, paidReceipts, paidTotal, balance };
}

// Status invoice berkesan: Overdue ditentukan dari tarikh akhir + baki
export function invoiceStatus(inv) {
  const st = inv.status || "draft";
  if (["draft", "paid", "cancelled"].includes(st)) return st;
  const c = calc(inv);
  if (c.balance > 0.004 && inv.dueDate && inv.dueDate < todayMY()) return "overdue";
  return st;
}
export function quotationStatus(q) {
  const st = q.status || "draft";
  if (["sent", "draft"].includes(st) && q.validUntil && q.validUntil < todayMY() && st !== "draft") return "expired";
  return st;
}

export function debounce(fn, ms = 250) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

// Toast & modal
export function toast(msg, type = "ok") {
  let box = $("#toasts"); if (!box) { box = document.createElement("div"); box.id = "toasts"; box.setAttribute("aria-live", "polite"); document.body.append(box); }
  const t = document.createElement("div"); t.className = "toast " + type; t.textContent = msg; box.append(t);
  setTimeout(() => t.classList.add("out"), 3600); setTimeout(() => t.remove(), 4000);
}
export function modal({ title, body, actions = [], wide = false, locked = false, onOpen }) {
  return new Promise((resolve) => {
    const ov = document.createElement("div"); ov.className = "overlay";
    ov.innerHTML = `<div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-h"><h3>${esc(title)}</h3><button class="icon-btn" data-x aria-label="Tutup">&times;</button></div><div class="modal-b"></div><div class="modal-f"></div></div>`;
    const b = $(".modal-b", ov); typeof body === "string" ? (b.innerHTML = body) : b.append(body);
    const f = $(".modal-f", ov);
    const close = (v) => { ov.remove(); document.removeEventListener("keydown", esck); resolve(v); };
    const esck = (e) => !locked && e.key === "Escape" && close(null);
    document.addEventListener("keydown", esck);
    actions.forEach((a) => { const bt = document.createElement("button"); bt.className = "btn " + (a.cls || "ghost"); bt.textContent = a.label; bt.onclick = async () => { if (a.onClick) { const r = await a.onClick(ov); if (r === false) return; close(r ?? a.value); } else close(a.value); }; f.append(bt); });
    const xb = $("[data-x]", ov); if (locked) xb.remove(); else xb.onclick = () => close(null);
    ov.addEventListener("mousedown", (e) => !locked && e.target === ov && close(null));
    document.body.append(ov); onOpen && onOpen(ov); const first = $("input,select,textarea,button.btn", ov); first && first.focus();
  });
}
export const confirmBox = (title, msg, ok = "OK", cancel = "Batal") => modal({ title, body: `<p>${esc(msg)}</p>`, actions: [{ label: cancel, value: false }, { label: ok, cls: "primary", value: true }] }).then(Boolean);

export function setBusy(btn, busy) { if (!btn) return; btn.disabled = busy; btn.classList.toggle("busy", busy); }
export function readFileAsDataURL(file, maxW = 400, q = 0.85) {
  return fitImage(file, Math.max(maxW, 600), 200000); // berkualiti tinggi, tidak dipecah, PNG/WebP lutsinar dikekalkan
}
export const isHttps = (u) => !u || /^https:\/\//i.test(u);
export const download = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };

// Foto profil: potong tengah jadi segi empat sama, mampat (JPEG) supaya ringan disimpan.
// Foto profil / logo bulat: SELURUH imej dimuatkan (tidak dipotong) di tengah kanvas segi empat lutsinar,
// dikecilkan berkualiti tinggi dan disimpan PNG (tepi licin, latar lutsinar kekal). Jatuh ke saiz lebih kecil jika terlalu besar.
export function readSquareAvatar(file, size = 512, maxBytes = 240000) {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = () => rej(new Error("read"));
    fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error("img")); im.onload = () => {
      const opaque = !/png|webp|gif|svg/.test(file.type);
      for (let S = size; S >= 128; S = Math.round(S * 0.8)) {
        const k = Math.min(S / im.width, S / im.height, 1) || 1, w = im.width * k, h = im.height * k;
        const hq = drawHQ(im, w, h); const c = document.createElement("canvas"); c.width = c.height = Math.round(Math.max(w, h)); const x = c.getContext("2d");
        if (opaque) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
        x.drawImage(hq, Math.round((c.width - hq.width) / 2), Math.round((c.height - hq.height) / 2));
        if (opaque) { const out = c.toDataURL("image/jpeg", 0.92); if (out.length <= maxBytes) return res(out); }
        else { const p1 = c.toDataURL("image/png"); if (p1.length <= maxBytes) return res(p1); const w1 = c.toDataURL("image/webp", 0.95); if (w1.startsWith("data:image/webp") && w1.length <= maxBytes) return res(w1); }
      }
      rej(new Error("size")); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}

// ---- Bayaran berperingkat: satu invois boleh dijana resit BERKALI-KALI sehingga baki habis.
export function applyPayment(inv, amountRaw) {
  const c = calc(inv); const amt = round2(num(amountRaw));
  if (!(amt > 0) || amt > c.balance + 0.005) throw new Error("amount");
  const paid = round2(num(inv.receiptsPaid) + amt); const balanceAfter = round2(Math.max(c.total - c.depositPaid - paid, 0));
  return { amt, paid, balanceAfter, total: c.total, status: balanceAfter <= 0.004 ? "paid" : "partial", seq: (num(inv.receiptCount) || 0) + 1 + (inv.depositReceiptId ? 1 : 0) };
}
// Cadangan jumlah bayaran: bayaran pertama = deposit (jika ada), selepas itu = baki.
export function suggestAmount(inv) {
  const c = calc(inv); if (c.paidReceipts <= 0.004 && c.deposit > 0) return round2(Math.min(c.deposit, c.balance)); return c.balance;
}
// Imej pilihan (logo, QR, tandatangan, cop): kecilkan sehingga muat dalam had bait; PNG kekal lutsinar.
// Kecilkan imej dengan kualiti tinggi: dikecilkan berperingkat (separuh demi separuh) + smoothing "high"
// supaya tepi (terutama logo bulat) kekal licin, tidak bergerigi.
function drawHQ(src, w, h) {
  let cur = src, cw = src.naturalWidth || src.width, ch = src.naturalHeight || src.height;
  while (cw / 2 >= w && ch / 2 >= h) {
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(cw / 2)); c.height = Math.max(1, Math.round(ch / 2));
    const x = c.getContext("2d"); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(cur, 0, 0, c.width, c.height);
    cur = c; cw = c.width; ch = c.height;
  }
  const out = document.createElement("canvas"); out.width = Math.max(1, Math.round(w)); out.height = Math.max(1, Math.round(h));
  const x = out.getContext("2d"); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(cur, 0, 0, out.width, out.height);
  return out;
}
export function fitImage(file, maxDim = 400, maxBytes = 100000) {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = () => rej(new Error("read"));
    fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error("img")); im.onload = () => {
      const png = /png|webp|gif/.test(file.type); let dim = maxDim, q = 0.92;
      for (let i = 0; i < 10; i++) {
        const s = Math.min(1, dim / Math.max(im.width, im.height)); const hq = drawHQ(im, im.width * s, im.height * s);
        let c = hq; if (!png) { c = document.createElement("canvas"); c.width = hq.width; c.height = hq.height; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(hq, 0, 0); }
        if (png) { const p1 = c.toDataURL("image/png"); if (p1.length <= maxBytes) return res(p1); const w1 = c.toDataURL("image/webp", 0.95); if (w1.startsWith("data:image/webp") && w1.length <= maxBytes) return res(w1); }
        else { const out = c.toDataURL("image/jpeg", q); if (out.length <= maxBytes) return res(out); }
        dim = Math.round(dim * 0.85); q = Math.max(0.6, q - 0.06); if (dim < 80) break;
      }
      rej(new Error("size")); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}

// ---- Status bayaran (dipilih pengguna; jika tiada pilihan, dikira automatik)
// Belum Dibayar · Deposit · Bayaran Separa · Selesai · Tertunggak
export const PAY = ["unpaid", "deposit", "paid"]; // Belum Dibayar · Deposit · Selesai
export function payAutoInvoice(inv) {
  const c = calc(inv);
  if (inv.status === "paid" || (c.total > 0 && c.balance <= 0.004)) return "paid";
  if (c.paidTotal > 0.004) return "deposit";
  return "unpaid";
}
export const payAutoReceipt = (r) => (r.invoiceTotal && num(r.balanceAfter) <= 0.004 ? "paid" : "deposit");
export function payOf(type, d) {
  if (d && PAY.includes(d.payStatus)) return d.payStatus;
  return type === "invoice" ? payAutoInvoice(d) : type === "receipt" ? payAutoReceipt(d) : "unpaid";
}
