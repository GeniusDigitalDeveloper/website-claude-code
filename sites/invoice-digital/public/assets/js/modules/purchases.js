// PEMBELIAN: dokumen daripada pembekal / orang lain KEPADA syarikat (aliran terbalik daripada jualan), untuk simpanan syarikat.
//  - Sebut Harga Pembekal (pakej manual + add-on + diskaun RM)
//  - Invois Pembekal (boleh ambil daripada sebut harga pembekal; status bayaran + deposit -> baki)
//  - Resit Pembekal (bayaran syarikat kepada pembekal; berkali-kali sehingga baki habis)
// "Daripada" (pembekal) dan "Kepada" (lalai: maklumat syarikat di Profil) boleh diedit.
import { t, getLang } from "../i18n.js";
import { esc, $, $$, money, num, round2, calc, fmtDate, todayMY, toast, setBusy, confirmBox, debounce, fitImage, ADDR_CASES, addDays } from "../util.js";
import { listAll, listLive, getOne, update, createNumbered, logActivity, docRef, colRef } from "../db.js";
import { F, db } from "../firebase.js";
import { errMsg } from "../auth.js";
import { ico, empty, loading } from "./ui.js";
import { previewPdf, chooseFormat, wordDownload } from "./actions.js";
import { buildSupplierPdf, SP_COLORS, SP_DEFAULT } from "../pdf-supplier.js";
import { METHODS } from "./receipts.js";

export const PSUBS = [["quotations", "quote"], ["invoices", "doc"], ["receipts", "receipt"]];
const CFG = {
  quotations: { col: "pquotations", kind: "pquotation", fmt: "PQ-{YYYY}-{NNNN}", pdf: "quotation" },
  invoices: { col: "pinvoices", kind: "pinvoice", fmt: "PI-{YYYY}-{NNNN}", pdf: "invoice" },
  receipts: { col: "preceipts", kind: "preceipt", fmt: "PR-{YYYY}-{NNNN}", pdf: "receipt" },
};
const PAYS = ["unpaid", "deposit", "paid"];
const lt = (label, req, opt) => `<span class="lt">${label}${req ? ` <span class="req">*</span>` : ""}${opt ? ` <em class="opt">(${t("if_needed")})</em>` : ""}</span>`;

// ---- pihak "Daripada" (pembekal) & "Kepada" (syarikat)
const partyHtml = (p, pre, title, withBank) => `<section class="card form"><h2>${title}</h2>
  ${withBank ? `<div class="img-box p-logo"><span class="lbl">${t("p_logo")} <em class="opt">(${t("if_needed")})</em></span><div class="img-prev wide" id="pLogoPv">${p.logo ? `<img alt="" src="${esc(p.logo)}">` : `<span>${t("no_logo")}</span>`}</div>
   <div class="inline-actions"><label class="btn ghost sm file">${t("upload_img")}<input type="file" id="pLogoF" accept="image/png,image/jpeg,image/webp" hidden></label><button type="button" class="btn ghost sm" id="pLogoRm">${t("remove")}</button></div></div>` : ""}
  <div class="grid2"><label>${lt(t("f_name"), true)}<input name="${pre}name" maxlength="120" value="${esc(p.name)}"></label>
   <label>${lt(t("f_company"), false, true)}<input name="${pre}company" maxlength="120" value="${esc(p.company)}"></label></div>
  <label>${lt(t("f_address"), false, true)}<textarea name="${pre}address" rows="2" maxlength="300">${esc(p.address)}</textarea></label>
  <div class="grid3"><label>${lt(t("f_phone"), false, true)}<input name="${pre}phone" maxlength="30" inputmode="tel" value="${esc(p.phone)}"></label>
   <label>${lt(t("f_email"), false, true)}<input name="${pre}email" type="email" maxlength="120" value="${esc(p.email)}"></label>
   <label>${lt(t("f_regno"), false, true)}<input name="${pre}regNo" maxlength="40" value="${esc(p.regNo)}"></label></div>
  ${withBank ? (() => { const b = bankParts(p); return `<fieldset class="p-bank"><legend>${t("p_bank")} <em class="opt">(${t("optional_tag")})</em></legend><div class="grid3">
   <label>${t("p_bank_name")}<input name="${pre}bankName" maxlength="60" placeholder="CIMB Bank" value="${esc(b.name)}"></label>
   <label>${t("p_bank_acc")}<input name="${pre}bankAcc" maxlength="40" inputmode="numeric" placeholder="7643 3435 13" value="${esc(b.acc)}"></label>
   <label>${t("p_bank_holder")}<input name="${pre}bankHolder" maxlength="120" value="${esc(b.holder)}"></label></div></fieldset>`; })() : ""}</section>`;
// Bank pembekal: Nama Bank, No. Akaun, Atas Nama. Rekod lama (satu kotak teks) dipecahkan automatik.
const bankParts = (p) => { if (p.bankName || p.bankAcc || p.bankHolder) return { name: p.bankName || "", acc: p.bankAcc || "", holder: p.bankHolder || "" };
  const line = String(p.bank || "").split(/\n/).map((x) => x.trim()).filter(Boolean)[0] || ""; const m = line.match(/^(.*?)[\s:(\-]*(\d[\d\s-]{4,}\d)\)?[\s\-—]*(.*)$/);
  return m ? { name: (m[1] || "").replace(/[:\-\s]+$/, ""), acc: m[2].trim(), holder: (m[3] || "").trim() } : { name: line, acc: "", holder: "" }; };
const readParty = (f, pre, withBank) => { const o = {}; ["name", "company", "address", "phone", "email", "regNo"].concat(withBank ? ["bankName", "bankAcc", "bankHolder"] : []).forEach((k) => (o[k] = (f[pre + k] && f[pre + k].value.trim()) || ""));
  if (withBank) o.bank = [o.bankName, o.bankAcc].filter(Boolean).join(" ") + (o.bankHolder ? " — " + o.bankHolder : ""); return o; };
const myCompany = (c) => ({ name: c.name || "", company: "", address: c.address || "", phone: c.phone || "", email: c.email || "", regNo: c.regNo || "" });
const colorHtml = (cur) => { cur = /^#[0-9a-f]{6}$/i.test(cur || "") ? cur : SP_DEFAULT; return `<div class="sp-color"><span class="lbl">${t("sp_color")}</span><input type="hidden" name="color" value="${cur}"><div class="sp-sw" role="radiogroup" aria-label="${esc(t("sp_color"))}">${SP_COLORS.map(([c, k]) => `<button type="button" class="sw ${c.toLowerCase() === cur.toLowerCase() ? "on" : ""}" data-c="${c}" role="radio" aria-checked="${c.toLowerCase() === cur.toLowerCase()}" title="${esc(t(k))}" aria-label="${esc(t(k))}" style="--c:${c}"><i></i><span>${t(k)}</span></button>`).join("")}<label class="sw custom" title="${esc(t("sp_c_custom"))}"><input type="color" value="${cur}" aria-label="${esc(t("sp_c_custom"))}"><span>${t("sp_c_custom")}</span></label></div></div>`; };
const caseHtml = (cur) => `<label class="sp-case">${t("addr_case")}<select name="addrCase">${ADDR_CASES.map((m) => `<option value="${m}" ${m === (cur === "upper" ? "upper" : "title") ? "selected" : ""}>${t("addr_" + m)}</option>`).join("")}</select></label>`;
const bindColor = (root) => { const hid = root.querySelector("[name=color]"); if (!hid) return; const set = (c) => { hid.value = c; root.querySelectorAll(".sp-sw .sw[data-c]").forEach((b) => { const on = b.dataset.c.toLowerCase() === c.toLowerCase(); b.classList.toggle("on", on); b.setAttribute("aria-checked", on); }); hid.dispatchEvent(new Event("input", { bubbles: true })); };
  root.querySelectorAll(".sp-sw .sw[data-c]").forEach((b) => (b.onclick = () => set(b.dataset.c))); const ci = root.querySelector(".sp-sw input[type=color]"); if (ci) ci.oninput = () => set(ci.value); };
const fromName = (d) => (d.from && (d.from.company || d.from.name)) || "-";

// ---- PDF: pengeluar = pembekal (Daripada), "Kepada" = syarikat
function pdfFor(type, d) { return buildSupplierPdf(CFG[type].pdf, d); }

// ================================================================ SENARAI
export async function render(el, ctx, sub, id, act) {
  sub = CFG[sub] ? sub : "quotations";
  if (id === "new") return sub === "receipts" ? receiptForm(el, ctx, null, new URLSearchParams(location.hash.split("?")[1] || "").get("copy")) : docForm(el, ctx, sub, null);
  if (id && act === "edit") return sub === "receipts" ? receiptForm(el, ctx, id, null) : docForm(el, ctx, sub, id);
  return list(el, ctx, sub);
}

function list(el, ctx, sub) {
  const C = CFG[sub], isInv = sub === "invoices", isRec = sub === "receipts"; let rows = [], mounted = false, company = {};
  ctx.getCompany().then((c) => (company = c || {})).catch(() => {});
  let invMap = {}; // resit tiada pakej sendiri -> ambil daripada invois pembekal
  const pkgOf = (r) => { const src = isRec ? invMap[r.invoiceId] || {} : r; const k = src.pkg || {}; return { name: k.name || "", text: k.text || "" }; };
  const pkgCell = (r) => { const k = pkgOf(r); return k.name || k.text ? `<div class="pk-w">${k.name ? `<b class="pk-n">${esc(k.name)}</b>` : ""}${k.text ? `<span class="pk-t">${esc(k.text)}</span>` : ""}</div>` : "-"; };
  if (isRec) listAll(ctx.uid, "pinvoices").then((a) => { invMap = Object.fromEntries(a.map((x) => [x.id, x])); if (mounted) draw(); }).catch(() => {});
  el.innerHTML = loading();
  const mount = () => {
    el.innerHTML = `<div class="page-h"><div><h1>${t("p_sub_" + sub)}</h1><p class="sub">${t("p_desc_" + sub)}</p></div></div>
    <div class="card"><div class="toolbar"><div class="search">${ico("search")}<input id="q" type="search" placeholder="${esc(t("search_ph"))}" aria-label="${esc(t("search_ph"))}"></div></div>
     <div class="q-new in-card"><a class="btn primary" href="#/app/purchases/${sub}/new">${ico("plus")}${t("p_new_" + sub)}</a></div><div id="tbl" class="scrollbox"></div></div>`;
    $("#q", el).oninput = debounce(draw, 150);
    el.onclick = async (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return; const r = rows.find((x) => x.id === b.dataset.id); if (!r) return;
      if (b.dataset.a === "pdf") { // pilih Word / PDF / Kedua-dua
        const fmt = await chooseFormat(r.number); if (!fmt) return;
        if (fmt === "pdf" || fmt === "both") { setBusy(b, true); try { (await pdfFor(sub, r, company)).save(`${r.number}.pdf`); toast(t("pdf_done")); } catch (x) { console.error(x); toast(t("pdf_fail"), "err"); } setBusy(b, false); }
        if (fmt === "word" || fmt === "both") await wordDownload(async () => (await import("../docx.js")).buildSupplierDocx(CFG[sub].pdf, r), `${r.number}.docx`, b);
      }
      if (b.dataset.a === "view") { try { await previewPdf(() => pdfFor(sub, r, company)); } catch (x) { console.error(x); toast(t("pdf_fail"), "err"); } }
      if (b.dataset.a === "del") { if (!(await confirmBox(t("delete"), t("p_del_confirm", { n: r.number }), t("delete")))) return; try { await removeDoc(ctx, sub, r); toast(t("deleted")); } catch (x) { toast(errMsg(x), "err"); } }
      if (b.dataset.a === "copy") { // salinan = dokumen berasingan dengan nombor baharu
        if (isRec) return ctx.nav(`#/app/purchases/receipts/new?copy=${r.id}`);
        setBusy(b, true); try { const n = await duplicateDoc(ctx, sub, r); toast(t("copied_n", { n: n.number })); ctx.nav(`#/app/purchases/${sub}/${n.id}/edit`); } catch (x) { console.error(x); toast(errMsg(x), "err"); setBusy(b, false); }
      }
    };
  };
  const draw = () => {
    const q = (($("#q", el) || {}).value || "").toLowerCase();
    const shown = rows.filter((r) => !q || [r.number, r.from && r.from.name, r.from && r.from.company, r.invoiceNumber, pkgOf(r).name, pkgOf(r).text].join(" ").toLowerCase().includes(q))
      .sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
    $("#tbl", el).innerHTML = shown.length ? `<table class="tbl"><thead><tr><th class="idx">${t("col_index")}</th><th class="c">${t("col_docno")}</th><th class="pk-col">${t("col_pkg")}</th><th class="c">${t("f_phone")}</th><th class="c">${t("col_date_gen")}</th>${isRec ? `<th class="c">${t("col_invref")}</th>` : ""}${isInv || isRec ? `<th class="c">${t("f_status")}</th>` : ""}<th class="r">${t(isRec ? "col_amount" : "col_total")}</th><th></th></tr></thead><tbody>${shown.map((r, i) => {
      const tot = isRec ? num(r.amount) : calc(r).total, ps = isRec ? r.payStatus || "deposit" : isInv ? payStatusOf(r) : "";
      return `<tr><td class="idx" data-l="${t("col_index")}">${i + 1}</td><td class="c" data-l="${t("col_docno")}"><b>${esc(r.number)}</b></td><td class="pk-col" data-l="${t("col_pkg")}">${pkgCell(r)}</td><td class="c nw" data-l="${t("f_phone")}">${esc((r.from && r.from.phone) || "-")}</td><td class="c nw" data-l="${t("col_date_gen")}">${fmtDate(r.date, getLang())}</td>
        ${isRec ? `<td class="c" data-l="${t("col_invref")}">${esc(r.invoiceNumber || "-")}</td>` : ""}${ps ? `<td class="c" data-l="${t("f_status")}"><span class="badge b-${ps}">${esc(t("ps_" + ps))}</span></td>` : ""}
        <td class="r tot-red" data-l="${t(isRec ? "col_amount" : "col_total")}"><b>${money(tot)}</b></td>
        <td class="acts"><a class="icon-btn" href="#/app/purchases/${sub}/${r.id}/edit" aria-label="${t("act_edit")}" title="${t("act_edit")}">${ico("edit")}</a><button class="icon-btn" data-a="copy" data-id="${r.id}" aria-label="${t("act_copy")}" title="${t("act_copy")}">${ico("copy")}</button><button class="icon-btn" data-a="view" data-id="${r.id}" aria-label="${t("act_preview")}" title="${t("act_preview")}">${ico("eye")}</button><button class="icon-btn" data-a="pdf" data-id="${r.id}" aria-label="${t("act_download")}" title="${t("act_download")}">${ico("download")}</button><button class="icon-btn danger" data-a="del" data-id="${r.id}" aria-label="${t("delete")}" title="${t("delete")}">${ico("trash")}</button></td></tr>`;
    }).join("")}</tbody></table>` : empty(sub === "quotations" ? "quote" : sub === "invoices" ? "doc" : "receipt", t("p_empty"));
  };
  ctx.live(listLive(ctx.uid, C.col, (r) => { rows = r; if (!mounted) { mounted = true; mount(); } draw(); }, (e) => { if (!mounted) el.innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; }));
}
// Salin sebut harga / invois pembekal -> dokumen baharu (nombor baharu). Tarikh = hari ini (boleh diubah), bayaran invois bermula semula.
async function duplicateDoc(ctx, sub, src) {
  const C = CFG[sub]; const { id, number, createdAt, updatedAt, ownerUid, fromQuotationId, fromQuotationNumber, ...rest } = src; const today = todayMY();
  const data = { ...rest, date: today };
  if (sub === "invoices") { Object.assign(data, { depositPaid: 0, payStatus: "unpaid", receiptsPaid: 0, receiptCount: 0 });
    data.dueDate = src.dueDate && src.date ? addDays(today, Math.max(0, Math.round((Date.parse(src.dueDate) - Date.parse(src.date)) / 864e5))) : ""; }
  const s = await ctx.getSettings(); const fmt = (s.numberFormat && s.numberFormat[C.kind]) || C.fmt;
  const r = await createNumbered(ctx.uid, C.kind, fmt, null, () => ({ data })); logActivity(ctx.user, C.kind, r.number); return r;
}
export const payStatusOf = (inv) => { const c = calc(inv); if (c.total > 0 && c.balance <= 0.004) return "paid"; if (c.paidTotal > 0.004) return "deposit"; return "unpaid"; };

async function removeDoc(ctx, sub, r) {
  if (sub === "invoices") { // padam invois + semua resitnya
    const rs = await F.getDocs(F.query(colRef(ctx.uid, "preceipts"), F.where("invoiceId", "==", r.id)));
    const b = F.writeBatch(db); rs.docs.forEach((x) => b.delete(x.ref)); b.delete(docRef(ctx.uid, "pinvoices", r.id)); return b.commit();
  }
  if (sub === "receipts" && r.invoiceId) { // padam resit -> baki invois dipulihkan
    const iref = docRef(ctx.uid, "pinvoices", r.invoiceId), rref = docRef(ctx.uid, "preceipts", r.id);
    return F.runTransaction(db, async (tx) => { const s = await tx.get(iref); tx.delete(rref); if (s.exists()) { const inv = s.data(); tx.update(iref, { receiptsPaid: round2(Math.max(num(inv.receiptsPaid) - num(r.amount), 0)), updatedAt: F.serverTimestamp() }); } });
  }
  return F.deleteDoc(docRef(ctx.uid, CFG[sub].col, r.id));
}

// ================================================================ BORANG SEBUT HARGA / INVOIS PEMBEKAL
async function docForm(el, ctx, sub, id) {
  const C = CFG[sub], isInv = sub === "invoices"; el.innerHTML = loading();
  let doc = null, company = {}, quos = [];
  try { [company, doc, quos] = await Promise.all([ctx.getCompany(), id ? getOne(ctx.uid, C.col, id) : null, isInv && !id ? listAll(ctx.uid, "pquotations") : []]); company = company || {}; }
  catch (e) { el.innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; return; }
  if (id && !doc) { el.innerHTML = empty("doc", t("not_found")); return; }
  const d = doc || { from: {}, to: myCompany(company), pkg: { name: "", price: "", text: "" }, addons: [], docDiscount: 0, terms: "" };
  let addons = (d.addons || []).map((a) => ({ ...a }));
  let pLogo = (d.from && d.from.logo) || "";
  const back = `#/app/purchases/${sub}`;
  el.innerHTML = `<div class="page-h"><div><h1>${doc ? esc(doc.number) : t("p_new_" + sub)}</h1><p class="sub">${t("p_desc_" + sub)}</p></div><a class="btn ghost" href="${back}">${t("back")}</a></div>
  <form id="f" class="doc-form" novalidate>
   ${isInv && !doc && quos.length ? `<section class="card form"><label>${lt(t("p_pick_q"), false, true)}<select name="fromQ"><option value="">${t("p_pick_none")}</option>${quos.map((q) => `<option value="${q.id}">${esc(fromName(q))} — ${esc(q.number)} — ${money(calc(q).total)}</option>`).join("")}</select></label></section>` : ""}
   <div id="parties">${partyHtml(d.from || {}, "f_", t("p_from"), true)}${partyHtml(d.to || {}, "t_", t("p_to"), false)}</div>
   <section class="card form"><h2>${t("sec_dates")}</h2><div class="grid2"><label>${lt(t(isInv ? "sp_date_i" : "f_date_q"), true)}<input name="date" type="date" required value="${esc(d.date || todayMY())}"></label>
    ${isInv ? `<label>${lt(t("sp_due"), false, true)}<input name="dueDate" type="date" value="${esc(d.dueDate)}"></label>` : ""}</div></section>
   <section class="card form"><h2>${t("p_pkg")}</h2>
    <div class="grid2"><label>${lt(t("qi_pkg_name"), true)}<input name="pkName" maxlength="120" value="${esc((d.pkg || {}).name)}"></label>
     <label>${lt(t("qi_pkg_price"), true)}<input name="pkPrice" type="number" min="0" step="0.01" inputmode="decimal" value="${(d.pkg || {}).price === "" || (d.pkg || {}).price == null ? "" : num(d.pkg.price)}" placeholder="0.00"></label></div>
    <label>${lt(t("qi_contents"), false, true)}<textarea name="pkText" rows="5" maxlength="4000" placeholder="${esc(t("qi_text_ph"))}">${esc((d.pkg || {}).text)}</textarea></label>
   </section>
   <section class="card form"><h2>${t("ao_title")}</h2>
    <div class="qi-edit"><div id="aoRows"></div><button type="button" class="btn ghost sm" id="aoAdd">${ico("plus")}${t("ao_add")}</button></div>
    <div class="ao-sum" id="aoSum"></div>
    <div class="grid2 ao-disc"><label>${t("f_disc_rm")}<input name="disc" type="number" min="0" step="0.01" inputmode="decimal" value="${num(d.docDiscount) || ""}" placeholder="0.00"></label><div class="ao-after"><span>${t("f_after_disc_lbl")}</span><b id="aoAfter"></b></div></div>
   </section>
   ${isInv ? `<section class="card form"><h2>${t("f_paystatus")}</h2><div class="grid2"><label>${t("f_paystatus")}<select name="ps">${PAYS.map((s) => `<option value="${s}" ${doc && s === payStatusOf(doc) ? "selected" : ""}>${t("ps_" + s)}</option>`).join("")}</select></label>
     <label id="depW">${t("f_deposit_amt")}<input name="dep" type="number" min="0" step="0.01" inputmode="decimal" value="${doc && num(doc.depositPaid) ? num(doc.depositPaid) : ""}" placeholder="0.00"></label></div><div id="pays" class="iv-pay"></div><p class="muted">${t("p_bal_note")}</p></section>` : ""}
   <section class="card form">
    <label>${lt(t("pdf_terms"), false, true)}<textarea name="terms" rows="4" maxlength="2000">${esc(d.terms)}</textarea></label>${caseHtml(d.addrCase || company.addrCase)}${colorHtml(d.color)}</section>
   <p class="err" id="err" role="alert"></p>
   <div class="form-f sticky"><a class="btn ghost" href="${back}">${t("cancel")}</a><button class="btn ghost" type="button" id="prev">${ico("eye")}${t("preview_draft")}</button><button class="btn primary" type="submit">${ico("check")}${t("save")}</button></div>
  </form>`;
  const f = $("#f", el), aoRows = $("#aoRows", el);
  const readAo = () => aoRows.querySelectorAll(".ao-row").forEach((r, k) => { addons[k].name = r.querySelector("[data-k=name]").value; addons[k].price = r.querySelector("[data-k=price]").value; });
  const drawAo = () => { aoRows.innerHTML = addons.length ? addons.map((a, k) => `<div class="qi-row ao-row"><span class="qi-no">${k + 1}</span><label class="qi-name">${t("ao_name")}<input data-k="name" maxlength="150" value="${esc(a.name)}"></label><label class="qi-price">${t("qi_price")}<input data-k="price" type="number" min="0" step="0.01" inputmode="decimal" value="${a.price === "" ? "" : num(a.price)}"></label><button type="button" class="icon-btn danger" data-aodel="${k}" aria-label="${esc(t("delete"))}">${ico("trash")}</button></div>`).join("") : `<p class="muted qi-none">${t("ao_none")}</p>`; };
  const items = () => { const out = []; const pn = f.pkName.value.trim(); if (pn) out.push({ name: pn, desc: f.pkText.value.trim(), contentsText: f.pkText.value.trim(), qty: 1, price: round2(num(f.pkPrice.value)), discount: 0 }); addons.filter((a) => String(a.name).trim()).forEach((a) => out.push({ name: String(a.name).trim(), desc: "", qty: 1, price: round2(num(a.price)), discount: 0, addon: true })); return out; };
  const sub2 = () => round2(items().reduce((s, i) => s + num(i.price), 0));
  const disc = () => Math.min(round2(Math.max(num(f.disc.value), 0)), sub2());
  const total = () => round2(sub2() - disc());
  const depVal = () => { if (!isInv) return 0; const st = f.ps.value; const rc = doc ? num(doc.receiptsPaid) : 0; return st === "paid" ? Math.max(round2(total() - rc), 0) : st === "deposit" ? round2(num(f.dep.value)) : 0; };
  const draw = () => {
    $("#aoSum", el).innerHTML = `<div><span>${t("qs_pkg_price")}</span><b>${money(round2(num(f.pkPrice.value)))}</b></div><div><span>${t("ao_total")}</span><b>${money(round2(addons.reduce((s, a) => s + (String(a.name).trim() ? num(a.price) : 0), 0)))}</b></div><div class="ao-grand"><span>${t("ao_grand")}</span><b>${money(sub2())}</b></div>`;
    $("#aoAfter", el).textContent = money(total());
    if (isInv) { $("#depW", el).hidden = f.ps.value !== "deposit"; const rc = doc ? num(doc.receiptsPaid) : 0, bal = round2(Math.max(total() - depVal() - rc, 0));
      $("#pays", el).innerHTML = `<div><span>${t("qe_total")}</span><b>${money(total())}</b></div><div><span>${t("pdf_deposit_paid")}</span><b>- ${money(depVal())}</b></div>${rc ? `<div><span>${t("pdf_paid")}</span><b>- ${money(rc)}</b></div>` : ""}<div class="iv-bal"><span>${t("pdf_balance")}</span><b>${money(bal)}</b></div>`; }
  };
  f.addEventListener("input", (e) => { if (e.target.closest("#aoRows")) readAo(); draw(); });
  f.addEventListener("change", draw);
  aoRows.addEventListener("click", (e) => { const b = e.target.closest("[data-aodel]"); if (!b) return; readAo(); addons.splice(+b.dataset.aodel, 1); drawAo(); draw(); });
  $("#aoAdd", el).onclick = () => { readAo(); addons.push({ name: "", price: "" }); drawAo(); const ins = aoRows.querySelectorAll("[data-k=name]"); ins[ins.length - 1].focus(); };
  if (f.fromQ) f.fromQ.onchange = () => { // ambil maklumat daripada sebut harga pembekal
    const q = quos.find((x) => x.id === f.fromQ.value); if (!q) return;
    $("#parties", el).innerHTML = partyHtml(q.from || {}, "f_", t("p_from"), true) + partyHtml(q.to || {}, "t_", t("p_to"), false); pLogo = (q.from && q.from.logo) || ""; bindLogo();
    f.pkName.value = (q.pkg || {}).name || ""; f.pkPrice.value = (q.pkg || {}).price || ""; f.pkText.value = (q.pkg || {}).text || ""; f.disc.value = num(q.docDiscount) || ""; f.terms.value = q.terms || ""; if (q.addrCase) f.addrCase.value = q.addrCase; if (q.color) { const b = el.querySelector(`.sp-sw .sw[data-c="${q.color}"]`); if (b) b.click(); else { f.color.value = q.color; } }
    addons = (q.addons || []).map((a) => ({ ...a })); drawAo(); draw();
  };
  // Logo pembekal: muat naik berkualiti tinggi (bentuk asal, tidak pecah)
  const bindLogo = () => {
    const fi = $("#pLogoF", el), rm = $("#pLogoRm", el); if (!fi) return;
    fi.onchange = async (e) => { const file = e.target.files[0]; e.target.value = ""; if (!file) return; if (file.size > 12e6) return toast(t("err_file"), "err");
      try { pLogo = await fitImage(file, 600, 180000); $("#pLogoPv", el).innerHTML = `<img alt="" src="${pLogo}">`; } catch { toast(t("err_file"), "err"); } };
    rm.onclick = () => { pLogo = ""; $("#pLogoPv", el).innerHTML = `<span>${t("no_logo")}</span>`; };
  };
  bindLogo(); bindColor(el);
  drawAo(); draw();
  const build = () => {
    readAo();
    const data = { date: f.date.value || todayMY(), from: { ...readParty(f, "f_", true), logo: pLogo }, to: readParty(f, "t_", false), pkg: { name: f.pkName.value.trim(), price: round2(num(f.pkPrice.value)), text: f.pkText.value.trim() },
      addons: addons.filter((a) => String(a.name).trim()).map((a) => ({ name: String(a.name).trim(), price: round2(num(a.price)) })), items: items(), docDiscount: disc(), taxRate: 0, terms: f.terms.value.trim(),
      color: f.color.value, addrCase: f.addrCase.value, ...(isInv ? { dueDate: f.dueDate.value || "" } : {}) };
    if (isInv) Object.assign(data, { depositPaid: depVal(), payStatus: f.ps.value, receiptsPaid: doc ? num(doc.receiptsPaid) : 0, receiptCount: doc ? num(doc.receiptCount) : 0, ...(doc ? {} : f.fromQ && f.fromQ.value ? { fromQuotationId: f.fromQ.value, fromQuotationNumber: (quos.find((x) => x.id === f.fromQ.value) || {}).number || "" } : {}) });
    return data;
  };
  $("#prev", el).onclick = async (e) => { const btn = e.currentTarget; setBusy(btn, true); try { await previewPdf(() => pdfFor(sub, { ...build(), number: doc ? doc.number : "PRATONTON" }, company)); } catch (x) { console.error(x); toast(t("pdf_fail"), "err"); } setBusy(btn, false); };
  f.onsubmit = async (e) => {
    e.preventDefault(); const err = $("#err", el); err.textContent = ""; const btn = $("button[type=submit]", f);
    const fail = (m, n) => { err.textContent = m; n && n.focus(); };
    if (!f.f_name.value.trim()) return fail(t("p_err_from"), f.f_name);
    if (!f.t_name.value.trim()) return fail(t("p_err_to"), f.t_name);
    if (!f.date.value) return fail(t("err_required"), f.date);
    if (isInv && f.dueDate.value && f.dueDate.value < f.date.value) return fail(t("err_due"), f.dueDate);
    if (!f.pkName.value.trim()) return fail(t("qi_err_name"), f.pkName);
    if (!(num(f.pkPrice.value) > 0)) return fail(t("qi_err_price"), f.pkPrice);
    readAo(); if (addons.some((a) => String(a.name).trim() && (a.price === "" || num(a.price) < 0))) return fail(t("ao_err"));
    if (num(f.disc.value) > sub2() + 0.005) return fail(t("ao_err_disc"), f.disc);
    if (isInv && f.ps.value === "deposit") { const dv = num(f.dep.value), room = round2(total() - (doc ? num(doc.receiptsPaid) : 0)); if (!(dv > 0) || dv > room + 0.005) return fail(t("err_deposit"), f.dep); }
    setBusy(btn, true);
    try {
      const data = build(); let rid = id;
      if (doc) await update(ctx.uid, C.col, id, data);
      else { const s = await ctx.getSettings(); const fmt = (s.numberFormat && s.numberFormat[C.kind]) || C.fmt; const r = await createNumbered(ctx.uid, C.kind, fmt, null, () => ({ data })); rid = r.id; logActivity(ctx.user, C.kind, r.number); }
      toast(t("saved")); ctx.nav(`#/app/purchases/${sub}`); return rid;
    } catch (x) { console.error(x); err.textContent = errMsg(x); setBusy(btn, false); }
  };
}

// ================================================================ BORANG RESIT PEMBEKAL (bayaran syarikat kepada pembekal)
async function receiptForm(el, ctx, editId, copyId) {
  el.innerHTML = loading(); let invs = [], company = {}, rec = null, src = null;
  try {
    [invs, company, rec, src] = await Promise.all([listAll(ctx.uid, "pinvoices"), ctx.getCompany(), editId ? getOne(ctx.uid, "preceipts", editId) : null, copyId ? getOne(ctx.uid, "preceipts", copyId) : null]);
    company = company || {};
    if (editId && !rec) { el.innerHTML = empty("receipt", t("not_found")); return; }
    invs = invs.filter((i) => (rec && i.id === rec.invoiceId) || calc(i).balance > 0.004).sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
  } catch (e) { el.innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; return; }
  const back = "#/app/purchases/receipts", base = rec || src;
  const mine = (i) => (rec && i.id === rec.invoiceId ? num(rec.amount) : 0); // resit yang sedang diedit tidak dikira sebagai "sudah dibayar"
  const room = (i) => round2(calc(i).balance + mine(i)); // jumlah maksimum yang boleh dibayar oleh resit ini
  const preInv = base && invs.some((i) => i.id === base.invoiceId) ? base.invoiceId : invs[0] && invs[0].id;
  const srcGone = src && !invs.some((i) => i.id === src.invoiceId);
  el.innerHTML = `<div class="page-h"><div><h1>${rec ? esc(rec.number) : t("p_new_receipts")}</h1><p class="sub">${src ? t("copy_of", { n: esc(src.number) }) : t("p_desc_receipts")}</p></div><a class="btn ghost" href="${back}">${t("back")}</a></div>
  <form class="card form" id="f" novalidate>${invs.length ? `${srcGone ? `<p class="note-red">${t("copy_inv_paid", { n: esc(src.invoiceNumber || "") })}</p>` : ""}
   <label>${lt(t("p_pick_inv"), true)}<select name="inv" ${rec ? "disabled" : ""}>${invs.map((i) => `<option value="${i.id}" ${i.id === preInv ? "selected" : ""}>${esc(fromName(i))}${i.from && i.from.phone ? " · " + esc(i.from.phone) : ""} — ${esc(i.number)} (${t("pdf_balance")} ${money(room(i))})</option>`).join("")}</select></label>
   <div id="pinfo" class="iv-pay"></div>
   <div class="grid2"><label>${lt(t("f_amount") + " (RM)", true)}<input name="amount" type="number" min="0.01" step="0.01" inputmode="decimal"></label><label>${lt(t("f_date_r"), true)}<input name="date" type="date" required value="${esc(rec ? rec.date : todayMY())}"></label></div>
   <div class="grid2"><label>${t("f_paystatus")}<select name="ps">${["deposit", "paid"].map((s) => `<option value="${s}" ${base && base.payStatus === s ? "selected" : ""}>${t("ps_" + s)}</option>`).join("")}</select></label>
    <label>${t("pdf_method")}<select name="method">${METHODS.map((m) => `<option value="${m}" ${base && base.method === m ? "selected" : ""}>${t("pm_" + m)}</option>`).join("")}</select></label></div>
   <label>${lt(t("pdf_note"), false, true)}<textarea name="note" rows="2" maxlength="500">${esc(base ? base.note : "")}</textarea></label>
   ${caseHtml((base && base.addrCase) || (invs[0] && invs[0].addrCase) || company.addrCase)}${colorHtml((base && base.color) || (invs[0] && invs[0].color))}
   <p class="err" id="err" role="alert"></p>
   <div class="form-f"><a class="btn ghost" href="${back}">${t("cancel")}</a><button class="btn ghost" type="button" id="prev">${ico("eye")}${t("preview_draft")}</button><button class="btn primary" type="submit">${ico("check")}${t("save")}</button></div>` : empty("receipt", t("p_no_inv"), `<a class="btn primary" href="#/app/purchases/invoices/new">${t("p_new_invoices")}</a>`)}</form>`;
  if (!invs.length) return;
  const f = $("#f", el); let touched = !!rec;
  const cur = () => invs.find((i) => i.id === f.inv.value);
  const autoPs = () => { if (touched) return; const i = cur(); if (i) f.ps.value = num(f.amount.value) >= room(i) - 0.004 ? "paid" : "deposit"; };
  const info = () => { const i = cur(); if (!i) return; const c = calc(i);
    $("#pinfo", el).innerHTML = `<div><span>${t("qe_total")}</span><b>${money(c.total)}</b></div><div><span>${t("pdf_deposit_paid")}</span><b>- ${money(c.depositPaid)}</b></div><div><span>${t("pdf_paid")}</span><b>- ${money(round2(c.paidReceipts - mine(i)))}</b></div><div class="iv-bal"><span>${t("pdf_balance")}</span><b>${money(room(i))}</b></div>`; };
  const setAmount = (v) => { const i = cur(); if (!i) return; f.amount.max = room(i).toFixed(2); f.amount.value = round2(v).toFixed(2); };
  const first = cur(); setAmount(rec ? num(rec.amount) : src && !srcGone ? Math.min(num(src.amount), room(first)) : room(first)); info(); autoPs();
  bindColor(el);
  f.inv.onchange = () => { const i = cur(); setAmount(room(i)); info(); autoPs(); if (i && i.color) { const b = el.querySelector(`.sp-sw .sw[data-c="${i.color}"]`); if (b) b.click(); else f.color.value = i.color; } if (i && i.addrCase) f.addrCase.value = i.addrCase; };
  f.amount.oninput = autoPs; f.ps.onchange = () => (touched = true);
  const draft = () => { const i = cur(), c = calc(i), amt = round2(num(f.amount.value)), paid = round2(c.paidTotal - mine(i) + amt);
    return { date: f.date.value || todayMY(), amount: amt, method: f.method.value, note: f.note.value.trim(), payStatus: f.ps.value, invoiceId: i.id, invoiceNumber: i.number, from: i.from || {}, to: i.to || {},
      invoiceTotal: c.total, paidToDate: paid, balanceAfter: round2(Math.max(c.total - paid, 0)), seq: rec ? num(rec.seq) || 1 : (num(i.receiptCount) || 0) + 1, color: f.color.value, addrCase: f.addrCase.value }; };
  $("#prev", el).onclick = async (e) => { const btn = e.currentTarget; setBusy(btn, true); try { await previewPdf(() => pdfFor("receipts", { ...draft(), number: rec ? rec.number : "PRATONTON" }, company)); } catch (x) { console.error(x); toast(t("pdf_fail"), "err"); } setBusy(btn, false); };
  f.onsubmit = async (e) => {
    e.preventDefault(); const err = $("#err", el); err.textContent = ""; const btn = $("button[type=submit]", f); const i = cur();
    const amt = round2(num(f.amount.value)); if (!(amt > 0) || amt > room(i) + 0.005) { err.textContent = t("err_amount"); return f.amount.focus(); }
    if (!f.date.value) { err.textContent = t("err_required"); return f.date.focus(); }
    setBusy(btn, true);
    try {
      const iref = docRef(ctx.uid, "pinvoices", i.id);
      if (rec) { // edit resit: baki invois dilaras dalam transaksi yang sama
        const rref = docRef(ctx.uid, "preceipts", rec.id);
        await F.runTransaction(db, async (tx) => {
          const is = await tx.get(iref), rs = await tx.get(rref); if (!rs.exists()) throw new Error("nf"); const old = rs.data();
          const d = draft(), patch = { date: d.date, amount: amt, method: d.method, note: d.note, payStatus: d.payStatus, color: d.color, addrCase: d.addrCase, updatedAt: F.serverTimestamp() };
          if (is.exists()) { const inv = is.data(), c = calc(inv), paid = round2(num(inv.receiptsPaid) - num(old.amount) + amt);
            if (paid < -0.005 || paid + c.depositPaid > c.total + 0.005) throw new Error("amount");
            const bal = round2(Math.max(c.total - c.depositPaid - paid, 0));
            tx.update(iref, { receiptsPaid: Math.max(paid, 0), payStatus: bal <= 0.004 ? "paid" : paid + c.depositPaid > 0.004 ? "deposit" : "unpaid", updatedAt: F.serverTimestamp() });
            Object.assign(patch, { invoiceTotal: c.total, paidToDate: round2(c.depositPaid + paid), balanceAfter: bal }); }
          tx.update(rref, patch);
        });
        toast(t("saved")); return ctx.nav(back);
      }
      const s = await ctx.getSettings(); const fmt = (s.numberFormat && s.numberFormat.preceipt) || CFG.receipts.fmt;
      const r = await createNumbered(ctx.uid, "preceipt", fmt, async (tx) => { const snap = await tx.get(iref); if (!snap.exists()) throw new Error("inv"); return snap.data(); }, (inv) => {
        const c = calc(inv); if (amt > c.balance + 0.005) throw new Error("amount");
        const paid = round2(num(inv.receiptsPaid) + amt), balanceAfter = round2(Math.max(c.total - c.depositPaid - paid, 0)), seq = (num(inv.receiptCount) || 0) + 1;
        return { data: { ...draft(), invoiceTotal: c.total, paidToDate: round2(c.depositPaid + paid), balanceAfter, seq },
          writes: [(tx) => tx.update(iref, { receiptsPaid: paid, receiptCount: seq, payStatus: balanceAfter <= 0.004 ? "paid" : "deposit", updatedAt: F.serverTimestamp() })] };
      });
      logActivity(ctx.user, "preceipt", r.number); toast(t("saved")); ctx.nav(back);
    } catch (x) { console.error(x); err.textContent = x.message === "amount" ? t("err_amount") : errMsg(x); setBusy(btn, false); }
  };
}
