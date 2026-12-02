#!/usr/bin/env python3
"""Kemas kini automatik: halaman/aplikasi yang sedang dibuka muat semula sendiri bila versi baharu dideploy.
Versi: '__PC_BUILD__' dalam kod sumber digantikan oleh tools/deploy.sh semasa deploy (+ hosting/public/version.json)."""
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rep(s, old, new, count=1):
    assert s.count(old) == count, (old[:90], s.count(old)); return s.replace(old, new)

CORE = r'''<style>
#pcUpd{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top,0px));transform:translate(-50%,-140%);z-index:2147483500;display:flex;align-items:center;gap:12px;
  background:#2d0005;color:#fff;border-radius:999px;padding:8px 8px 8px 16px;box-shadow:0 16px 40px rgba(0,0,0,.3);font:600 13px/1.2 Poppins,system-ui,sans-serif;
  transition:transform .5s cubic-bezier(.32,.72,0,1);max-width:calc(100% - 24px)}
#pcUpd.on{transform:translate(-50%,0)}
#pcUpd button{border:0;border-radius:999px;background:#d4af37;color:#2d0005;font:700 12px Poppins,system-ui,sans-serif;padding:8px 14px;cursor:pointer;white-space:nowrap}
@media (prefers-reduced-motion:reduce){#pcUpd{transition:none}}
</style>
<script>
/* ===== Kemas kini automatik (tanpa Shift+F5): semak versi setiap 20 saat dan bila halaman/aplikasi dibuka semula.
   Versi baharu -> muat semula sendiri, kekal di bahagian yang sama. Ditangguh jika pengguna sedang mengisi borang. ===== */
(function () {
    var BUILD = '__PC_BUILD__';
    if (BUILD === '__PC_' + 'BUILD__' || location.protocol !== 'https:') return;   // salinan tempatan / ujian
    var pending = false, bar = null;
    function busy() { return typeof window.pcBusy === 'function' ? !!window.pcBusy() : false; }
    function showBar() {
        if (bar) return;
        bar = document.createElement('div'); bar.id = 'pcUpd'; bar.setAttribute('role', 'status');
        bar.innerHTML = '<span>Versi baharu sistem tersedia</span><button type="button">Kemas kini sekarang</button>';
        bar.querySelector('button').onclick = function () { reloadNow(); };
        document.body.appendChild(bar); requestAnimationFrame(function () { bar.classList.add('on'); });
    }
    function reloadNow() {
        try { sessionStorage.setItem('pcRestore', JSON.stringify({ p: location.pathname, y: Math.round(scrollY), t: Date.now() })); } catch (e) {}
        location.reload();
    }
    function tryReload() { if (!pending) return; if (busy()) showBar(); else reloadNow(); }
    function check() {
        if (pending) return tryReload();
        fetch('/version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) { if (d && d.v && d.v !== BUILD) { pending = true; tryReload(); } }).catch(function () {});
    }
    window.pcCheckUpdate = check;
    setInterval(check, 20000);
    setTimeout(check, 5000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    addEventListener('focus', check); addEventListener('online', check); addEventListener('pageshow', function (e) { if (e.persisted) check(); });
})();
</script>
'''

# ---------------- index.html
p = os.path.join(root, 'index.html'); s = open(p, encoding='utf-8').read()
PUB_BUSY = r'''<script>
/* Laman awam "sibuk" = pelawat sedang mengisi borang (jangan muat semula sehingga selesai). */
window.pcBusy = function () {
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    var open = window.modalStack || [];
    if (['lawatanModal', 'pertanyaanModal', 'sumbanganModal'].some(function (m) { return open.indexOf(m) >= 0; })) return true;
    return [].some.call(document.querySelectorAll('.kp-i'), function (el) { return el.tagName !== 'SELECT' && String(el.value || '').trim(); });
};
</script>
'''
s = rep(s, '<script>\n/* ===== Laluan bersih', PUB_BUSY + CORE + '<script>\n/* ===== Laluan bersih')
# Penghala: pulihkan kedudukan selepas muat semula automatik
s = rep(s, '''    function start() {
        var p = norm(location.pathname), h = (location.hash || '').slice(1);''',
    '''    function start() {
        var p = norm(location.pathname), h = (location.hash || '').slice(1), rs = null;
        try { rs = JSON.parse(sessionStorage.getItem('pcRestore') || 'null'); sessionStorage.removeItem('pcRestore'); } catch (e) {}
        if (rs && norm(rs.p) === p && Date.now() - rs.t < 60000) {   // selepas kemas kini automatik: kekal di kedudukan yang sama
            if (P2M[p] || /^\\/berita\\/./.test(p) || /^\\/bidang-teras\\/t/.test(p)) run(p, false, true);
            touched = true;
            [0, 400, 1200, 2500].forEach(function (ms) { setTimeout(function () { window.scrollTo(0, rs.y); }, ms); });
            return;
        }''')
open(p, 'w', encoding='utf-8').write(s)

# ---------------- admin.html
p = os.path.join(root, 'admin.html'); s = open(p, encoding='utf-8').read()
ADM_BUSY = r'''<script>
/* Admin "sibuk" = ada suntingan belum disimpan atau sedang menaip. Kemas kini automatik ditangguh dan bar "Versi baharu" dipaparkan. */
(function () {
    var dirty = false;
    document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('#dashboardWrap, main, .tab-panel') && !/search|Search/.test(e.target.id || '')) dirty = true; }, true);
    document.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('main, .tab-panel') && e.target.type !== 'file' && !/search|Search/.test(e.target.id || '')) dirty = true; }, true);
    function clean() { dirty = false; setTimeout(function () { if (window.pcCheckUpdate) window.pcCheckUpdate(); }, 1500); }
    function wrap(name) { var f = window[name]; if (typeof f !== 'function' || f.__pcw) return; var g = function () { var r = f.apply(this, arguments); clean(); return r; }; g.__pcw = true; window[name] = g; }
    function hook() { ['syncAllToFirebase', 'fastSaveKey'].forEach(wrap); }
    hook(); setTimeout(hook, 1500); setTimeout(hook, 5000);
    window.pcBusy = function () {
        var a = document.activeElement;
        return dirty || !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'file') || !!(a && a.isContentEditable);
    };
    // Kekal di tab yang sama selepas muat semula
    var sw = window.switchTab;
    if (typeof sw === 'function') window.switchTab = function (t) { try { sessionStorage.setItem('pcTab', t); } catch (e) {} return sw.apply(this, arguments); };
    var ul = window.unlockDashboard;
    if (typeof ul === 'function') window.unlockDashboard = function () {
        var r = ul.apply(this, arguments), t = null;
        try { t = sessionStorage.getItem('pcTab'); } catch (e) {}
        if (t) setTimeout(function () { try { window.switchTab(t); } catch (e) {} }, 50);
        return r;
    };
})();
</script>
'''
anchor = '<div id="pcI-modal" role="dialog"'
s = rep(s, anchor, ADM_BUSY + CORE + anchor)
open(p, 'w', encoding='utf-8').write(s)
print('kemas kini automatik dipasang')
