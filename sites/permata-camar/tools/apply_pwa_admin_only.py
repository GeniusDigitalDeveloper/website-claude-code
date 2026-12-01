#!/usr/bin/env python3
"""Laman awam: tiada butang pasang untuk pelawat; aplikasi awam hanya dipasang melalui admin (?pasang=1).
Admin: butang 'Pasang Aplikasi Awam' + pautan Laman Awam ke domain sendiri. Dijalankan sekali (idempoten untuk semakan)."""
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---------- index.html ----------
p = os.path.join(root, 'index.html'); s = open(p, encoding='utf-8').read()
a = s.index('<script>\n/* Aplikasi (PWA) "Permata Camar"'); b = s.index('</script>', a) + len('</script>')
NEW = '''<script>
/* Aplikasi awam "Permata Camar": TIADA untuk pelawat biasa. Hanya aktif bila dibuka dari panel admin (?pasang=1)
   atau bila aplikasi yang sudah dipasang dibuka (?app=awam / mod aplikasi). */
(function () {
    var NAME = "Permata Camar", root = document.documentElement, deferred = null, ua = navigator.userAgent, q = location.search;
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    var PASANG = /[?&]pasang=1/.test(q);
    if (!PASANG && !standalone && !/[?&]app=awam/.test(q)) return;
    var l = document.createElement('link'); l.rel = 'manifest'; l.href = '/app/awam.webmanifest'; document.head.appendChild(l);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register("/sw-awam.js", { scope: "/" }).catch(function () {});
    if (!PASANG || standalone) return;
    var iOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    root.classList.add('pcI-show');
    var bar = document.createElement('div'); bar.id = 'pcI-bar';
    bar.innerHTML = '<img src="/app/awam-192.png" alt=""><div class="t"><b>Pasang Permata Camar</b><span>Aplikasi laman awam</span></div>' +
        '<button type="button" data-pc-install class="pcI-btn"><i class="fa-solid fa-download"></i> Pasang</button><button type="button" class="x" aria-label="Tutup">&times;</button>';
    document.body.appendChild(bar);
    var closeBar = function () { if (bar.parentNode) bar.parentNode.removeChild(bar); };
    bar.querySelector('.x').onclick = closeBar;
    addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
    addEventListener('appinstalled', function () { deferred = null; show('done'); closeBar(); });
    var STEPS = {
        ios: '<ol><li>Buka <b>permatacamar.org/?pasang=1</b> dalam <b>Safari</b>.</li><li>Tekan butang <b>Kongsi</b> (kotak dengan anak panah ke atas).</li><li>Pilih <b>Tambah ke Skrin Utama</b>.</li><li>Tekan <b>Tambah</b>.</li></ol>',
        android: '<ol><li>Buka <b>permatacamar.org/?pasang=1</b> dalam <b>Chrome</b>.</li><li>Tekan menu <b>&#8942;</b> (tiga titik).</li><li>Pilih <b>Pasang aplikasi</b> atau <b>Tambah ke skrin utama</b>.</li></ol>',
        desktop: '<ol><li>Buka <b>permatacamar.org/?pasang=1</b> dalam <b>Chrome</b> atau <b>Edge</b>.</li><li>Tekan ikon <b>Pasang</b> di hujung bar alamat, atau menu <b>&#8942;</b> &rarr; <b>Pasang ' + NAME + '</b>.</li></ol>',
        done: '<p style="font-size:14px;line-height:1.6;margin:6px 0 14px">Aplikasi <b>' + NAME + '</b> sudah dipasang.</p>'
    };
    function show(kind) { document.getElementById('pcI-body').innerHTML = STEPS[kind]; document.getElementById('pcI-modal').classList.add('on'); }
    document.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('[data-pc-install]'); if (!btn) return;
        e.preventDefault();
        if (deferred) { var d = deferred; deferred = null; d.prompt(); return; }
        show(iOS ? 'ios' : /android/i.test(ua) ? 'android' : 'desktop');
    });
    var modal = document.getElementById('pcI-modal');
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.toggle('on', false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.classList.toggle('on', false); });
})();
</script>'''
s = s[:a] + NEW + s[b:]
BAR_CSS = '''#pcI-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:2147482000;width:min(560px,calc(100% - 32px));display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #eadfd3;border-radius:18px;padding:12px 12px 12px 14px;box-shadow:0 14px 40px rgba(40,6,10,.25);font-family:inherit}
#pcI-bar img{width:44px;height:44px;border-radius:10px;border:1px solid #eadfd3;flex:none}
#pcI-bar .t{flex:1;min-width:0;display:grid;gap:2px;color:#2a1416}#pcI-bar .t b{font-size:14px;color:#4a000a}#pcI-bar .t span{font-size:12px;color:#7a6a68}
#pcI-bar .x{flex:none;width:32px;height:32px;border:0;border-radius:50%;background:#f3ece6;color:#4a000a;font-size:20px;line-height:1;cursor:pointer}
'''
a = s.index('<style id="pcI-css">'); b = s.index('</style>', a)
s = s[:b] + BAR_CSS + s[b:]
assert 'data-pc-install class="pcI-btn pcI-sm"' not in s and 'rel="manifest"' not in s
open(p, 'w', encoding='utf-8').write(s)

# ---------- admin.html ----------
p = os.path.join(root, 'admin.html'); s = open(p, encoding='utf-8').read()
old = '                    <a id="adminPublicLink"'
add = '                    <a href="/?pasang=1" target="_blank" rel="noopener" class="pcA-pub" aria-label="Pasang aplikasi laman awam Permata Camar"><i class="fa-solid fa-globe"></i><span class="pcA-txt"> Pasang Aplikasi Awam</span></a>\n'
assert s.count(old) == 1; s = s.replace(old, add + old, 1)
A_CSS = ''':root .pcA-pub{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;font-weight:600;font-size:13px;line-height:1;padding:.72rem 1.15rem;border-radius:999px;border:1.5px solid #b8892a;color:#7a5a12;background:#fffaf0;text-decoration:none;white-space:nowrap}
:root .pcA-pub:hover{background:#b8892a;color:#fff}
:root .pcA-pub:focus-visible{outline:2px solid #c99e3e;outline-offset:2px}
@media (max-width:639px){:root .pcA-pub{width:44px;height:44px;padding:0}:root .pcA-pub .pcA-txt{display:none}}
'''
a = s.index('<style id="pcI-css">'); b = s.index('</style>', a)
s = s[:b] + A_CSS + s[b:]
# Pautan "Laman Awam": hosting lama interactivelink tidak digunakan lagi; laman awam kini di domain yang sama.
old_r = 'window.refreshPublicLink = function() { const u = window.appState && window.appState.publicSiteUrl;'
new_r = "window.refreshPublicLink = function() { let u = window.appState && window.appState.publicSiteUrl; if (!u || /interactivelink\\.site/i.test(u)) u = location.origin + '/';"
assert s.count(old_r) == 1; s = s.replace(old_r, new_r, 1)
for i in ('backPublicLink', 'adminPublicLink'):
    o = '<a id="%s" href="https://itd.interactivelink.site/permatacamar"' % i
    assert s.count(o) == 1; s = s.replace(o, '<a id="%s" href="/"' % i, 1)
open(p, 'w', encoding='utf-8').write(s)
print('index + admin dikemas kini')
