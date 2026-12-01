# Kod pemasangan aplikasi (PWA) - dikongsi oleh index.html dan admin.html, dibezakan oleh parameter.
CSS = '''<style id="pcI-css">
:root .pcI-btn{display:none;align-items:center;justify-content:center;gap:.5rem;font-weight:600;font-size:13px;line-height:1;padding:.72rem 1.15rem;border-radius:999px;border:1.5px solid #7a1018;color:#7a1018;background:#fff;cursor:pointer;white-space:nowrap;transition:background .2s,color .2s}
:root .pcI-btn:hover{background:#7a1018;color:#fff}
:root .pcI-btn:focus-visible{outline:2px solid #c99e3e;outline-offset:2px}
:root .pcI-btn--icon{width:44px;height:44px;padding:0}
:root .pcI-btn--block{width:100%;padding:.95rem 1rem;font-size:14px}
:root .pcI-btn--dark{background:transparent;border-color:rgba(255,255,255,.4);color:#fff}
:root .pcI-btn--dark:hover{background:#fff;color:#7a1018}
.pcI-li{display:none}
html.pcI-show .pcI-btn{display:inline-flex}
html.pcI-show .pcI-li{display:list-item}
html.pcI-show .pcI-btn.pcI-xs{display:none}
@media (max-width:639px){html.pcI-show .pcI-btn.pcI-sm{display:none}html.pcI-show .pcI-btn.pcI-xs{display:inline-flex}}
:root .pcI-link{color:inherit;background:none;border:0;padding:0;font:inherit;cursor:pointer}
:root .pcI-link:hover{color:#d4a64a}
#pcI-modal{position:fixed;inset:0;z-index:2147483000;display:none;align-items:flex-end;justify-content:center;background:rgba(20,4,6,.55);padding:16px}
#pcI-modal.on{display:flex}
@media (min-width:640px){#pcI-modal{align-items:center}}
#pcI-modal .pcI-card{background:#fff;color:#2a1416;width:100%;max-width:420px;border-radius:20px;padding:22px 20px 18px;box-shadow:0 20px 60px rgba(0,0,0,.35);font-family:inherit}
#pcI-modal .pcI-head{display:flex;gap:12px;align-items:center;margin-bottom:12px}
#pcI-modal .pcI-head img{width:52px;height:52px;border-radius:12px;border:1px solid #eadfd3}
#pcI-modal h3{margin:0;font-size:17px;font-weight:700;color:#4a000a}
#pcI-modal .pcI-sub{margin:2px 0 0;font-size:12px;color:#7a6a68}
#pcI-modal ol{list-style:decimal;margin:8px 0 14px;padding-left:20px;font-size:14px;line-height:1.6}
#pcI-modal li{margin:4px 0}
#pcI-modal b{color:#7a1018}
#pcI-modal .pcI-close{width:100%;padding:12px;border:0;border-radius:12px;background:#7a1018;color:#fff;font-weight:600;font-size:14px;cursor:pointer}
@media (prefers-reduced-motion:no-preference){#pcI-modal.on .pcI-card{animation:pcIup .25s ease-out}@keyframes pcIup{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}}
</style>'''

def js(name, sw, scope, icon, url):
    return '''<div id="pcI-modal" role="dialog" aria-modal="true" aria-labelledby="pcI-title"><div class="pcI-card">
  <div class="pcI-head"><img src="%(icon)s" alt=""><div><h3 id="pcI-title">Pasang aplikasi %(name)s</h3><p class="pcI-sub">%(url)s</p></div></div>
  <div id="pcI-body"></div><button type="button" class="pcI-close" onclick="document.getElementById('pcI-modal').classList.remove('on')">Faham</button></div></div>
<script>
/* Aplikasi (PWA) "%(name)s": manifest, ikon dan skop sendiri, berasingan daripada aplikasi satu lagi. */
(function () {
    var NAME = %(jname)s, root = document.documentElement, deferred = null, ua = navigator.userAgent;
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    var iOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(%(jsw)s, { scope: %(jscope)s }).catch(function () {});
    if (!standalone) root.classList.add('pcI-show');
    addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; if (!standalone) root.classList.add('pcI-show'); });
    addEventListener('appinstalled', function () { deferred = null; root.classList.remove('pcI-show'); show('done'); });
    var STEPS = {
        ios: '<ol><li>Buka <b>%(url)s</b> dalam <b>Safari</b>.</li><li>Tekan butang <b>Kongsi</b> (kotak dengan anak panah ke atas).</li><li>Pilih <b>Tambah ke Skrin Utama</b> (Add to Home Screen).</li><li>Tekan <b>Tambah</b>. Ikon <b>' + NAME + '</b> akan muncul di skrin telefon.</li></ol>',
        android: '<ol><li>Buka <b>%(url)s</b> dalam <b>Chrome</b>.</li><li>Tekan menu <b>&#8942;</b> (tiga titik) di atas kanan.</li><li>Pilih <b>Pasang aplikasi</b> atau <b>Tambah ke skrin utama</b>.</li><li>Tekan <b>Pasang</b>.</li></ol>',
        desktop: '<ol><li>Buka <b>%(url)s</b> dalam <b>Chrome</b> atau <b>Edge</b>.</li><li>Tekan ikon <b>Pasang</b> di hujung kanan bar alamat, atau menu <b>&#8942;</b> &rarr; <b>Pasang ' + NAME + '</b>.</li><li>Tekan <b>Pasang</b>.</li></ol>',
        done: '<p style="font-size:14px;line-height:1.6;margin:6px 0 14px">Aplikasi <b>' + NAME + '</b> sudah dipasang. Buka melalui ikonnya di skrin utama atau desktop.</p>'
    };
    function show(kind) { document.getElementById('pcI-body').innerHTML = STEPS[kind]; document.getElementById('pcI-modal').classList.add('on'); }
    document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-pc-install]'); if (!b) return;
        e.preventDefault();
        if (deferred) { var d = deferred; deferred = null; d.prompt(); return; }
        show(iOS ? 'ios' : /android/i.test(ua) ? 'android' : 'desktop');
    });
    document.getElementById('pcI-modal').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('on'); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') document.getElementById('pcI-modal').classList.remove('on'); });
})();
</script>''' % dict(name=name, url=url, icon=icon, jname=repr(name).replace("'", '"'), jsw='"%s"' % sw, jscope='"%s"' % scope)
