// Panel awam: landing, auth, dan aplikasi (dashboard + modul). Routing berasaskan hash: #/ , #/login , #/app/...
import { t, L, getLang, applyI18n, langSwitcher } from "./i18n.js";
import { $, $$, esc, toast, setBusy, modal } from "./util.js";
import { hasPassword, createPassword, setDevicePw, onUser, signIn, signOut, wipeLocal, register, resetPw, googleSignIn, ensureUserDoc, errMsg } from "./auth.js";
import { getAppSettings, getMeta, setMeta } from "./db.js";
import { trackVisit } from "./stats.js";
import { brand, footerHtml, fillFooterStats } from "./shared.js";
import { ico, pwInput, bindEyes } from "./modules/ui.js";
import { avatarInner } from "./modules/avatar.js";
import { bindInstall, registerSW } from "./install.js";
import "./paren.js"; // teks dalam kurungan -> bold italic
import "./fit-tables.js"; // jadual muat semua peranti (kad bila tidak muat)
registerSW();

const root = $("#root");
const S = { user: null, ready: false, settings: {}, company: null, shell: false };

const liveSubs = [];
const stopLive = () => liveSubs.splice(0).forEach((f) => { try { f(); } catch { /* sudah ditutup */ } });

const ctx = {
  get uid() { return S.user.uid; }, get user() { return S.user; },
  nav: (h) => { location.hash = h; },
  getSettings: async () => S.settings,
  getCompany: async (force) => { if (!S.company || force) S.company = await getMeta(S.user.uid, "company"); return S.company; },
  refreshUser: () => renderShellHeader(),
  // Daftarkan pendengar masa nyata (onSnapshot); ditutup automatik bila pengguna berpindah halaman atau log keluar.
  live: (unsub) => { liveSubs.push(unsub); return unsub; },
  logout: async () => { window.addEventListener("unhandledrejection", (e) => e.preventDefault()); await signOut(); await wipeLocal(); location.hash = "#/"; location.reload(); },
  // Simpan profil perniagaan: cache dikemas kini serta-merta (UI/PDF terus guna), tulis pelayan di latar; gagal -> kembalikan.
  saveCompany: async (patch) => {
    const prev = S.company || (await ctx.getCompany()); const merged = { ...prev, ...patch }; S.company = merged; renderShellHeader();
    try { await setMeta(S.user.uid, "company", merged); } catch (e) { S.company = prev; renderShellHeader(); throw e; }
  },
};

// ---------------------------------------------------------------- ROUTER
const parse = () => { const [p, qs] = (location.hash || "#/").slice(1).split("?"); return { segs: p.split("/").filter(Boolean), q: new URLSearchParams(qs || ""), raw: location.hash || "#/" }; };
async function route() {
  if (!S.ready) return;
  const { segs, q, raw } = parse();
  if (segs[0] === "app") {
    if (!S.user) return ctx.nav("#/login?next=" + encodeURIComponent(raw));
    return renderApp(segs.slice(1), q);
  }
  S.shell = false; stopLive();
  if (segs[0] === "login" || segs[0] === "register") { if (S.user) return ctx.nav(q.get("next") || "#/app/dashboard"); return renderAuth(segs[0], q); }
  renderLanding();
}
window.addEventListener("hashchange", () => { route(); });
window.addEventListener("langchange", () => { document.title = brand(S.settings).name; S.shell = false; route(); });

// ---------------------------------------------------------------- LANDING
const FEATURES = [["quote", "feat_quotation"], ["doc", "feat_invoice"], ["receipt", "feat_receipt"], ["users", "feat_customer"], ["box", "feat_product"], ["print", "feat_print"], ["download", "feat_pdf"], ["clock", "feat_history"], ["building", "feat_business"]];
function renderLanding() {
  const b = brand(S.settings), st = S.settings;
  const ann = L(st.announcement);
  root.innerHTML = `${ann ? `<div class="announce" role="status">${esc(ann)}</div>` : ""}
  <header class="topbar"><div class="wrap bar"><a href="#/" class="brand" aria-label="${esc(b.name)}"><img src="${esc(b.logo)}" alt="Genius Digital" width="150" height="25"><span class="app-name">${esc(b.name)}</span></a>
   <nav class="menu" id="menu" aria-label="Menu"><a href="#features" data-sc>${t("menu_features")}</a><a href="#guide" data-sc>${t("menu_guide")}</a><a href="#contact" data-sc>${t("menu_contact")}</a><a href="#" class="menu-install" data-install>${ico("download")}${t("install_app")}</a></nav>
   <div class="bar-r"><div class="lang" id="lang"></div>${S.user ? `<a class="btn primary sm" href="#/app/dashboard">${t("nav_dashboard")}</a>` : `<a class="btn ghost sm hide-s" href="#/login">${t("login")}</a><a class="btn primary sm" href="#/register">${t("start_now")}</a>`}
   <button class="icon-btn burger" id="burger" aria-label="Menu" aria-expanded="false">${ico("menu")}</button></div></div></header>
  <main>
   <section class="hero"><div class="wrap hero-g"><div class="hero-t"><span class="pill">${ico("zap")}${t("hero_pill")}</span><h1>${esc(L(st.heroTitle, t("hero_title")))}</h1><p>${esc(L(st.heroText, t("hero_text")))}</p>
     <div class="cta"><a class="btn primary lg" href="#/app/quotations/new">${ico("quote")}${t("create_quotation")}</a><a class="btn ghost lg" href="#/app/invoices/new">${ico("doc")}${t("create_invoice")}</a><button type="button" class="btn accent lg" data-install>${ico("download")}${t("install_app")}</button></div>
     <ul class="trust"><li>${ico("check")}${t("trust_1")}</li><li>${ico("check")}${t("trust_2")}</li><li>${ico("check")}${t("trust_3")}</li></ul></div>
    <div class="hero-v"><div class="shot"><img src="/assets/img/banner.jpg" alt="${esc(b.name)}" width="1200" height="675" fetchpriority="high"></div><img class="floaty" src="/assets/img/icon.png" alt="" width="120" height="120"></div></div></section>
   <section id="features" class="sec"><div class="wrap"><div class="sec-h"><h2>${t("features_title")}</h2><p>${esc(L(st.intro, t("features_sub")))}</p></div>
    <div class="feat-g">${FEATURES.map(([i, k]) => `<article class="feat"><div class="feat-i">${ico(i)}</div><h3>${t(k)}</h3><p>${t(k + "_d")}</p></article>`).join("")}</div></div></section>
   <section id="guide" class="sec alt"><div class="wrap"><div class="sec-h"><h2>${t("guide_title")}</h2></div><ol class="steps">${[1, 2, 3, 4].map((n) => `<li><span class="n">${n}</span><h3>${t("guide_" + n)}</h3><p>${t("guide_" + n + "_d")}</p></li>`).join("")}</ol></div></section>
   <section id="contact" class="sec"><div class="wrap cta-box"><div><h2>${t("contact_title")}</h2><p>${t("contact_text")}</p>${st.contactEmail ? `<p><a href="mailto:${esc(st.contactEmail)}">${esc(st.contactEmail)}</a></p>` : ""}${st.contactPhone ? `<p><a href="tel:${esc(st.contactPhone.replace(/\s/g, ""))}">${esc(st.contactPhone)}</a></p>` : ""}</div><a class="btn light lg" href="#/register">${t("start_now")}</a></div></section>
  </main>${footerHtml(st)}`;
  langSwitcher($("#lang")); applyI18n(root); fillFooterStats(root); bindInstall(root);
  $("#burger").onclick = (e) => { const m = $("#menu"); const o = m.classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", o); };
  $$("[data-sc]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); $("#menu").classList.remove("open"); const el = document.getElementById(a.getAttribute("href").slice(1)); el && el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }));
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- AUTH
function renderAuth(mode, q) {
  const b = brand(S.settings); const isReg = mode === "register";
  root.innerHTML = `<div class="auth-page"><div class="auth-side"><a href="#/" class="brand"><img src="${esc(b.logo)}" alt="Genius Digital" width="170" height="28"></a><h2>${t("auth_side_title")}</h2><p>${t("auth_side_text")}</p><img class="auth-art" src="/assets/img/icon.png" alt="" width="220" height="220"></div>
  <div class="auth-main"><div class="auth-top"><a href="#/" class="back">← ${t("back_home")}</a><div class="lang" id="lang"></div></div>
  <div class="card auth-card"><h1>${isReg ? t("register") : t("login")}</h1><p class="sub">${isReg ? t("register_sub") : t("login_sub")}</p>
   <button class="btn ghost block" id="gbtn" type="button"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>${t("google")}</button>
   <div class="or"><span>${t("or")}</span></div>
   <form id="af" class="form" novalidate>${isReg ? `<label>${t("f_name")}<input name="name" autocomplete="name" maxlength="80" required></label>` : ""}<label>${t("f_email")}<input name="email" type="email" autocomplete="email" required></label>
    <label>${t("password")}${pwInput("pw", isReg ? "new-password" : "current-password", 'minlength="6" required')}</label>
    <p class="err" id="err" role="alert"></p><button class="btn primary block" type="submit">${isReg ? t("register") : t("login")}</button>
    ${isReg ? "" : `<button class="linkbtn" type="button" id="forgot">${t("forgot")}</button>`}</form>
   <p class="switch">${isReg ? `${t("have_account")} <a href="#/login${q.get("next") ? "?next=" + encodeURIComponent(q.get("next")) : ""}">${t("login")}</a>` : `${t("no_account")} <a href="#/register${q.get("next") ? "?next=" + encodeURIComponent(q.get("next")) : ""}">${t("register")}</a>`}</p></div></div></div>`;
  langSwitcher($("#lang")); applyI18n(root); bindEyes(root);
  const err = $("#err"); const f = $("#af");
  f.onsubmit = async (e) => {
    e.preventDefault(); err.textContent = ""; const btn = $("button[type=submit]", f);
    const email = f.email.value.trim(), pw = f.pw.value; if (!email || !pw) return (err.textContent = t("err_required")); if (isReg && pw.length < 6) return (err.textContent = t("err_weak"));
    setBusy(btn, true);
    try { const cred = isReg ? await register(f.name.value.trim(), email, pw) : await signIn(email, pw); setDevicePw(cred.user.uid, pw); } catch (x) { err.textContent = errMsg(x); setBusy(btn, false); }
  };
  const gb = $("#gbtn");
  gb.onclick = async () => { err.textContent = ""; setBusy(gb, true); try { await googleSignIn(); } catch (x) { console.warn("google", x.code); err.textContent = errMsg(x); setBusy(gb, false); } };
  const fg = $("#forgot"); if (fg) fg.onclick = async () => { const email = f.email.value.trim(); if (!email) return (err.textContent = t("err_email")); try { await resetPw(email); toast(t("reset_sent")); } catch (x) { err.textContent = errMsg(x); } };
}

// ---------------------------------------------------------------- APP SHELL
const NAV = [["dashboard", "home"], ["quotations", "quote"], ["invoices", "doc"], ["receipts", "receipt"], ["purchases", "wallet"], ["customers", "users"], ["profile", "gear"]];
const SUBS = [["business", "building"], ["quoteinfo", "quote"], ["history", "clock"], ["settings", "gear"]]; // sub bagi Profil
const PSUBS = [["quotations", "quote"], ["invoices", "doc"], ["receipts", "receipt"]]; // sub bagi Pembelian (pembekal -> syarikat)
const MOBILE = ["dashboard", "quotations", "invoices", "receipts"];
function renderShell() {
  const b = brand(S.settings);
  root.innerHTML = `<div class="shell"><aside class="side" id="side"><a href="#/" class="brand side-brand"><img src="${esc(b.logo)}" alt="Genius Digital" width="150" height="25"></a><div class="side-app">${esc(b.name)}</div>
   <nav aria-label="Menu utama">${NAV.map(([k, i]) => `<a href="#/app/${k}" data-nav="${k}">${ico(i)}<span>${t("nav_" + k)}</span></a>${k === "profile" ? `<div class="subnav">${SUBS.map(([s, si]) => `<a href="#/app/profile/${s}" data-sub="${s}">${ico(si)}<span>${t("sub_" + s)}</span></a>`).join("")}</div>` : ""}${k === "purchases" ? `<div class="subnav">${PSUBS.map(([s, si]) => `<a href="#/app/purchases/${s}" data-psub="${s}">${ico(si)}<span>${t("p_sub_" + s)}</span></a>`).join("")}</div>` : ""}`).join("")}</nav>
   </aside><div class="scrim" id="scrim"></div>
   <div class="main"><header class="app-top"><button class="icon-btn" id="menuBtn" aria-label="Menu" aria-expanded="false">${ico("menu")}</button><span class="app-top-t" id="topT"></span><div class="top-r"><div class="lang" id="lang"></div><button class="btn logout sm" id="out" aria-label="${t("logout")}">${ico("logout")}<span class="out-t">${t("logout")}</span></button><a class="who" id="who" href="#/app/profile/account" aria-label="${t("nav_profile")}"></a></div></header>
   <div class="view" id="view"></div>${footerHtml(S.settings)}</div>
   <nav class="bottom" aria-label="Navigasi bawah">${MOBILE.map((k) => `<a href="#/app/${k}" data-nav="${k}">${ico(NAV.find((n) => n[0] === k)[1])}<span>${t("nav_" + k)}</span></a>`).join("")}<button type="button" id="moreBtn">${ico("menu")}<span>${t("more")}</span></button></nav></div>`;
  langSwitcher($("#lang")); fillFooterStats(root); renderShellHeader();
  const side = $("#side"), scrim = $("#scrim");
  const tog = (o) => { side.classList.toggle("open", o); scrim.classList.toggle("on", o); $("#menuBtn").setAttribute("aria-expanded", o); };
  $("#menuBtn").onclick = () => tog(!side.classList.contains("open")); $("#moreBtn").onclick = () => tog(true); scrim.onclick = () => tog(false);
  side.addEventListener("click", (e) => e.target.closest("a") && tog(false));
  $("#out").onclick = () => ctx.logout();
  S.shell = true;
}
function renderShellHeader() { const w = $("#who"); if (w && S.user) w.innerHTML = `<span class="avatar">${avatarInner(S.company, S.user)}</span><span class="who-n">${esc(S.user.displayName || S.user.email)}</span>`; }

async function renderApp(segs, q) {
  if (!S.shell || !$("#view")) renderShell();
  const page = segs[0] || "dashboard", sub = segs[1], sub2 = segs[2];
  $$("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === page));
  const curSub = page === "profile" ? (SUBS.some((s) => s[0] === sub) ? sub : "business") : ""; $$("[data-sub]").forEach((a) => a.classList.toggle("on", a.dataset.sub === curSub));
  const curP = page === "purchases" ? (PSUBS.some((s) => s[0] === sub) ? sub : "quotations") : ""; $$("[data-psub]").forEach((a) => a.classList.toggle("on", a.dataset.psub === curP));
  $("#topT").textContent = t("nav_" + page) || "";
  // Setiap laluan dapat bekas baharu: paparan lama yang lewat siap tidak boleh menimpa halaman semasa.
  stopLive(); const view = document.createElement("div"); $("#view").replaceChildren(view); window.scrollTo(0, 0);
  try {
    if (page === "dashboard") return await (await import("./modules/dashboard.js")).render(view, ctx);
    if (page === "invoices" || page === "quotations") {
      const type = page === "invoices" ? "invoice" : "quotation"; const M = await import("./modules/documents.js");
      if (!sub) return M.renderList(view, ctx, type); if (sub === "new") return M.renderEditor(view, ctx, type, null);
      return sub2 === "edit" ? M.renderEditor(view, ctx, type, sub) : M.renderView(view, ctx, type, sub);
    }
    if (page === "receipts") { const M = await import("./modules/receipts.js"); return sub === "new" ? M.renderForm(view, ctx, q) : sub && sub2 === "edit" ? M.renderEdit(view, ctx, sub) : M.renderList(view, ctx); }
    if (page === "purchases") return await (await import("./modules/purchases.js")).render(view, ctx, sub, sub2, segs[3]);
    if (page === "customers") return await (await import("./modules/customers.js")).renderList(view, ctx);
    if (page === "products") return ctx.nav("#/app/profile/quoteinfo"); // menu Produk & Perkhidmatan dibuang; produk diurus di Maklumat Sebut Harga
    if (page === "profile") return await (await import("./modules/profile.js")).render(view, ctx, sub);
    if (page === "company") return ctx.nav("#/app/profile/business");
    if (page === "settings") return ctx.nav("#/app/profile/settings");
    if (page === "history") return ctx.nav("#/app/profile/history");
    ctx.nav("#/app/dashboard");
  } catch (e) { console.error(e); view.innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; }
}

// ---------------------------------------------------------------- KATA LALUAN (pengguna Google)
// Pengguna yang masuk dengan Google mesti mencipta kata laluan (dipautkan ke akaun yang sama) supaya boleh log masuk dengan e-mel + kata laluan juga.
async function askCreatePassword() {
  const body = `<p class="muted">${t("pw_create_text")}</p><form class="form" id="cpf" novalidate><label>${t("pw_new")}${pwInput("nw", "new-password", 'required minlength="8"')}</label><label>${t("pw_confirm")}${pwInput("cf", "new-password", 'required minlength="8"')}</label>
    <p class="err" id="cperr" role="alert"></p></form>`;
  const r = await modal({ title: t("pw_create_title"), body, locked: true, onOpen: (ov) => bindEyes(ov), actions: [
    { label: t("logout"), value: "out" },
    { label: t("save"), cls: "primary", onClick: async (ov) => {
      const f = ov.querySelector("#cpf"), err = ov.querySelector("#cperr"); err.textContent = "";
      if (f.nw.value.length < 8) { err.textContent = t("pw_min"); return false; } if (f.nw.value !== f.cf.value) { err.textContent = t("pw_mismatch"); return false; }
      try { await createPassword(S.user, f.nw.value); setDevicePw(S.user.uid, f.nw.value); return true; }
      catch (x) { err.textContent = errMsg(x); if (x.code === "auth/provider-already-linked") return true; return false; } } }] });
  if (r === "out") { await signOut(); await wipeLocal(); location.hash = "#/"; location.reload(); } else toast(t("pw_updated"));
}

// ---------------------------------------------------------------- INIT
(async function init() {
  S.settings = await getAppSettings(); document.title = brand(S.settings).name + " — Genius Digital";
  trackVisit();
  // Paparkan app serta-merta selepas log masuk; profil pengguna disegerakkan di latar (tidak menyekat UI).
  onUser((u) => {
    S.user = u; S.company = null; S.ready = true; route();
    if (!u) { S.pwAsked = false; stopLive(); return; }
    ctx.getCompany().then(renderShellHeader).catch(() => {}); // foto profil di bar atas
    // Pra-muat pustaka PDF + fon + profil syarikat ketika terbiar -> Pratonton/Cetak/Muat Turun pertama terus pantas
    (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => import("./pdf.js").then((m) => m.warmPdf()).catch(() => {}));
    if (!hasPassword(u) && u.email && !S.pwAsked) { S.pwAsked = true; askCreatePassword(); }
    ensureUserDoc(u, getLang()).then((r) => {
      if (r.disabled) { signOut().then(() => { toast(t("err_disabled"), "err"); ctx.nav("#/login"); }); }
      else renderShellHeader();
    }).catch((e) => { console.error(e); toast(errMsg(e), "err"); });
  });
})();


// ---------------------------------------------------------------- AUTO KEMAS KINI
// Versi laman dicap semasa deploy (meta app-version + /invoice/version.json). Bila versi di pelayan berubah, laman dimuat semula sendiri
// (tidak ketika pengguna sedang menaip/membuka dialog; jika begitu, ia dimuat semula sebaik pengguna berpindah halaman).
let loadedV = (document.querySelector('meta[name="app-version"]') || {}).content || null, updating = false;
if (loadedV === "dev") loadedV = null;
const safeToReload = () => !document.querySelector(".overlay, .doc-form") && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
function applyUpdate() {
  if (updating) return; updating = true;
  if (safeToReload()) { toast(t("update_ready")); setTimeout(() => location.reload(), 1200); }
  else { toast(t("update_pending")); window.addEventListener("hashchange", () => location.reload(), { once: true }); }
}
async function checkVersion() {
  try {
    const r = await fetch("/invoice/version.json?_=" + Date.now(), { cache: "no-store" }); if (!r.ok) return; const { v } = await r.json();
    if (loadedV === null) { loadedV = v; return; } if (v && v !== loadedV) applyUpdate();
  } catch { /* luar talian: abaikan */ }
}
checkVersion(); setInterval(() => { if (!document.hidden) checkVersion(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkVersion(); }); window.addEventListener("online", checkVersion);

