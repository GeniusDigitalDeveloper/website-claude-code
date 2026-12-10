const { app, BrowserWindow, powerSaveBlocker, Menu, shell, ipcMain, safeStorage, Tray, screen, nativeImage } = require("electron");
const fs = require("fs");
const path = require("path");
const cfg = require("./app-config.json");

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required"); // azan/nada boleh berbunyi tanpa klik
if (!app.requestSingleInstanceLock()) app.quit();

let win;
function create() {
  win = new BrowserWindow({
    width: 1280, height: 800, backgroundColor: cfg.kiosk ? "#0f172a" : "#f1f5f9", title: cfg.name, autoHideMenuBar: true,
    fullscreen: cfg.kiosk, kiosk: cfg.kiosk, icon: __dirname + "/build/icon.png",
    webPreferences: { backgroundThrottling: false, preload: path.join(__dirname, "preload.js"), contextIsolation: true },
  });
  Menu.setApplicationMenu(null);
  // TV: bila ditutup, aplikasi kekal berjalan di latar (ikon tray) supaya peringatan azan tetap berbunyi
  win.on("close", (e) => { if (cfg.id === "tv" && !app.isQuitting) { e.preventDefault(); win.hide(); } });
  const load = () => win.loadURL(cfg.url).catch(() => setTimeout(load, 15000)); // cuba semula jika tiada internet
  load();
  win.webContents.on("did-fail-load", () => setTimeout(load, 15000));
  win.webContents.setWindowOpenHandler(({ url }) => { if (!url.startsWith("https://solat-digital-my.web.app")) shell.openExternal(url); return { action: url.startsWith("https://solat-digital-my.web.app") ? "allow" : "deny" }; });
  if (cfg.kiosk) {
    // TV: tidak tidur, tidak tertutup sendiri; pulih jika beku
    powerSaveBlocker.start("prevent-display-sleep"); // skrin tak padam
    powerSaveBlocker.start("prevent-app-suspension"); // sistem tak tidur
    win.on("unresponsive", () => win.reload());
    win.webContents.on("render-process-gone", () => win.reload());
    setInterval(() => { if (!win.isDestroyed() && !win.isFullScreen()) win.setFullScreen(true); }, 60000);
  }
}
// Peti simpanan: hanya aplikasi Admin Owner (cfg.id === "admin")
const vaultFile = () => path.join(app.getPath("userData"), "vault.bin");
ipcMain.handle("vault:get", () => { if (cfg.id !== "admin" || !safeStorage.isEncryptionAvailable()) return null; try { return JSON.parse(safeStorage.decryptString(fs.readFileSync(vaultFile()))); } catch { return null; } });
ipcMain.handle("vault:set", (_e, e, p) => { if (cfg.id !== "admin" || !safeStorage.isEncryptionAvailable()) return; try { fs.writeFileSync(vaultFile(), safeStorage.encryptString(JSON.stringify({ e: String(e), p: String(p) }))); } catch {} });

app.whenReady().then(() => {
  create();
  if (cfg.kiosk && app.isPackaged) app.setLoginItemSettings({ openAtLogin: true }); // bermula sendiri bila Windows dihidupkan
  if (cfg.id === "tv") { setupTray(); startReminders(); }
  if (app.isPackaged) setupUpdater();
});
app.on("second-instance", () => { if (win) { if (!win.isVisible()) win.show(); if (win.isMinimized()) win.restore(); win.focus(); } });
app.on("window-all-closed", () => { if (cfg.id !== "tv" || app.isQuitting) app.quit(); });
app.on("before-quit", () => { app.isQuitting = true; });

/* ===== Latar belakang (TV): ikon tray, peringatan sebelum azan, kemas kini automatik ===== */
let tray = null;
function setupTray() {
  try {
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "build", "icon.png")).resize({ width: 16, height: 16 }));
    tray.setToolTip(cfg.name + " (berjalan di latar)");
    const show = () => { if (win) { win.show(); win.focus(); } };
    tray.setContextMenu(Menu.buildFromTemplate([{ label: "Buka Solat Digital (TV)", click: show }, { type: "separator" }, { label: "Keluar sepenuhnya", click: () => { app.isQuitting = true; app.quit(); } }]));
    tray.on("click", show);
  } catch {}
}
const bgFile = () => path.join(app.getPath("userData"), "bg.json");
let bg = {}; try { bg = JSON.parse(fs.readFileSync(bgFile(), "utf8")); } catch {}
ipcMain.on("sd:sched", (_e, o) => {
  if (!o || typeof o !== "object") return;
  bg = { zone: String(o.zone || bg.zone || "SGR01").slice(0, 8), preMin: Math.max(0, Math.min(30, +o.preMin || 0)), ringtone: ["chime", "bell", "beep", "off"].includes(o.ringtone) ? o.ringtone : "chime", ringRepeat: Math.max(1, Math.min(5, +o.ringRepeat || 1)), volume: Math.max(5, Math.min(100, +o.volume || 100)), notifOff: !!o.notifOff, plan: o.plan === "full" ? "full" : "demo", jumaatTime: /^\d{1,2}:\d{2}/.test(o.jumaatTime || "") ? String(o.jumaatTime) : "", name: String(o.name || "").slice(0, 80) };
  try { fs.writeFileSync(bgFile(), JSON.stringify(bg)); } catch {}
});
const NAMES = { fajr: "Subuh", dhuhr: "Zuhur", asr: "Asar", maghrib: "Maghrib", isha: "Isyak" };
const klParts = () => { const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "long" }).formatToParts(new Date()); const g = (t) => f.find((x) => x.type === t).value; return { day: `${g("year")}-${g("month")}-${g("day")}`, sec: +g("hour") * 3600 + +g("minute") * 60 + +g("second"), fri: g("weekday") === "Friday" }; };
const toSec = (t) => { const [h, m, s = 0] = String(t).split(":").map(Number); return h * 3600 + m * 60 + s; };
let timesCache = { key: "", t: null };
async function loadTimes(zone, day) {
  const key = zone + "_" + day; if (timesCache.key === key && timesCache.t) return timesCache.t;
  try {
    const r = await fetch("https://www.e-solat.gov.my/index.php?r=esolatApi/TakwimSolat&period=today&zone=" + zone, { cache: "no-store" }); const j = await r.json(); const t = j.prayerTime && j.prayerTime[0];
    if (t) { timesCache = { key, t: { fajr: t.fajr, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha } }; try { fs.writeFileSync(path.join(app.getPath("userData"), "times.json"), JSON.stringify({ key, t: timesCache.t })); } catch {} return timesCache.t; }
  } catch {}
  try { const c = JSON.parse(fs.readFileSync(path.join(app.getPath("userData"), "times.json"), "utf8")); if (c.key === key) { timesCache = c; return c.t; } } catch {}
  return null;
}
const shown = new Set(); let overlay = null;
function showOverlay(label, endsAtMs) {
  if (overlay && !overlay.isDestroyed()) overlay.close();
  const wa = screen.getPrimaryDisplay().workArea; const w = 400, h = 118;
  overlay = new BrowserWindow({ width: w, height: h, x: wa.x + 16, y: wa.y + wa.height - h - 16, frame: false, transparent: true, resizable: false, movable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, show: false, webPreferences: { backgroundThrottling: false, contextIsolation: true } });
  overlay.setAlwaysOnTop(true, "screen-saver");
  const html = `<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:transparent;font-family:Segoe UI,Arial,sans-serif;overflow:hidden}.c{margin:6px;padding:14px 18px;border-radius:20px;color:#fff;background:linear-gradient(160deg,rgba(30,58,110,.92),rgba(12,22,48,.92));border:1px solid rgba(255,255,255,.35);box-shadow:0 10px 30px rgba(0,0,0,.45)}small{display:block;font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.85}b{display:block;font-size:20px;margin-top:2px}.t{font-size:34px;font-weight:800;font-variant-numeric:tabular-nums;color:#fcd34d}</style><div class=c><small>Peringatan azan</small><b>${label}</b><div class=t id=t>--:--</div></div><script>const end=${endsAtMs};const el=document.getElementById('t');function tick(){let s=Math.max(0,Math.round((end-Date.now())/1000));el.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}tick();setInterval(tick,500);
function note(c,f,t,d,v,ty){const o=c.createOscillator(),g=c.createGain();o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.05)}
window.ring=function(kind,rep,vol){if(kind==='off')return;const c=new AudioContext();c.resume();const v=Math.max(.05,Math.min(1,vol/100))*.35;let t=c.currentTime+.05;for(let r=0;r<rep;r++){if(kind==='chime'){[659,880,1319,1760].forEach((f,i)=>note(c,f,t+i*.3,1.6,v,'sine'));t+=3.2}else if(kind==='bell'){[523,1046,1568].forEach((f,i)=>note(c,f,t,3.2-i*.7,v/(i+1),'triangle'));t+=3.8}else{for(let i=0;i<3;i++)note(c,880,t+i*.35,.2,v,'square');t+=1.6}}};</script>`;
  overlay.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html)).then(() => { overlay.showInactive(); overlay.webContents.executeJavaScript(`window.ring(${JSON.stringify(bg.ringtone || "chime")},${bg.ringRepeat || 1},${bg.volume || 100})`).catch(() => {}); }).catch(() => {});
  setTimeout(() => { if (overlay && !overlay.isDestroyed()) overlay.close(); }, Math.max(5000, endsAtMs - Date.now() + 4000));
}
function startReminders() {
  setInterval(async () => {
    try {
      if (bg.plan !== "full" || bg.notifOff || !bg.preMin || bg.ringtone === "off") return;
      if (win && !win.isDestroyed() && win.isVisible() && !win.isMinimized()) return; // tetingkap TV sedang dipaparkan: ditangani oleh paparan TV
      const k = klParts(), t = await loadTimes(bg.zone || "SGR01", k.day); if (!t) return;
      const list = Object.keys(NAMES).map((id) => ({ id, label: NAMES[id], sec: toSec(id === "dhuhr" && k.fri && bg.jumaatTime ? bg.jumaatTime : t[id]), name: id === "dhuhr" && k.fri ? "Jumaat" : NAMES[id] }));
      for (const p of list) {
        const left = p.sec - k.sec, key = k.day + p.id;
        if (left > 0 && left <= bg.preMin * 60 && !shown.has(key)) { shown.add(key); showOverlay(`Azan ${p.name} sebentar lagi`, Date.now() + left * 1000); }
      }
      if (shown.size > 40) shown.clear();
    } catch {}
  }, 10000);
}
function setupUpdater() {
  let au; try { au = require("electron-updater").autoUpdater; } catch { return; }
  au.channel = cfg.id; au.autoDownload = true; au.autoInstallOnAppQuit = true; au.allowPrerelease = false;
  const check = () => au.checkForUpdates().catch(() => {});
  // Pasang kemas kini senyap pada waktu selamat (bukan dalam lingkungan azan, iqamah dan solat)
  au.on("update-downloaded", () => {
    const tryInstall = async () => {
      try {
        const k = klParts(), t = await loadTimes(bg.zone || "SGR01", k.day); let safe = true;
        if (t) for (const id of Object.keys(NAMES)) { const d = k.sec - toSec(t[id]); if (d > -15 * 60 && d < 40 * 60) safe = false; }
        if (safe) { app.isQuitting = true; au.quitAndInstall(true, true); return; }
      } catch {}
      setTimeout(tryInstall, 5 * 60 * 1000);
    };
    tryInstall();
  });
  setTimeout(check, 30000); setInterval(check, 4 * 60 * 60 * 1000);
}
