#!/usr/bin/env python3
"""Tukar pautan '#seksyen' kepada laluan bersih '/seksyen' (laman awam) + kemas kini pautan kongsi berita (admin)."""
import os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def rep(s, old, new, count=1):
    assert s.count(old) == count, (old[:80], s.count(old)); return s.replace(old, new)

# ================= index.html =================
p = os.path.join(root, 'index.html'); s = open(p, encoding='utf-8').read()

# 1) Pautan statik dalam HTML
HREF = {'#utama': '/utama', '#mengenai': '/mengenai-kami', '#bidang-teras': '/bidang-teras', '#jejak-kejayaan': '/alumni',
        '#berita': '/berita', '#galeri': '/galeri', '#kos-operasi': '/sumbangan', '#hubungi': '/hubungi'}
for h, path in HREF.items():
    s = s.replace('href="%s"' % h, 'href="%s"' % path)
s = s.replace('href="https://itd.interactivelink.site/borangcamar"', 'href="/borang"')

# 2) Berita: URL /berita/<id> (bukan #berita-<id>)
s = rep(s, "try { history.replaceState(null, '', '#berita-' + n.id); } catch (e) {}",
        "if (window.pcRoute) window.pcRoute.set('/berita/' + encodeURIComponent(n.id));")
s = rep(s, "const url = location.origin + location.pathname + '#berita-' + n.id;",
        "const url = location.origin + '/berita/' + encodeURIComponent(n.id);")
s = rep(s, """            if (id === 'newsReader' && location.hash.startsWith('#berita-')) {
                try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
            }
""", "")
# 3) Sumbangan: /sumbangan/kewangan atau /sumbangan/peralatan-makanan
s = rep(s, "try { history.replaceState(null, '', '#sumbangan-' + (tab === 'barangan' ? 'barangan' : 'kewangan')); } catch (e) {}",
        "if (window.pcRoute) window.pcRoute.set(tab === 'barangan' ? '/sumbangan/peralatan-makanan' : '/sumbangan/kewangan');")
s = rep(s, """            if (location.hash === '#sumbangan-barangan') window.goDonation('barangan');
            else if (location.hash === '#sumbangan-kewangan') window.goDonation('kewangan');
""", "")
# 4) Butang Borang Kemasukan -> /borang (laluan ini membuka borang sebenar dari tetapan admin)
s = rep(s, "qsa('.js-borang-link').forEach(e => e.href = bu);", "qsa('.js-borang-link').forEach(e => e.href = '/borang');")

ROUTER = r'''<script>
/* ===== Laluan bersih (tanpa #): permatacamar.org/berita, /sumbangan/kewangan, /mengenai-kami/sejarah-penubuhan ...
   Firebase Hosting menghantar semua laluan ke index.html; skrip ini memaparkan bahagian/popup yang betul. ===== */
(function () {
    var SEC = { 'utama': '/utama', 'mengenai': '/mengenai-kami', 'bidang-teras': '/bidang-teras', 'jejak-kejayaan': '/alumni',
                'berita': '/berita', 'galeri': '/galeri', 'kos-operasi': '/sumbangan', 'hubungi': '/hubungi' };
    var P2S = { '/': 'utama' }; for (var k in SEC) P2S[SEC[k]] = k;
    var MODAL = { sejarahPenubuhanModal: '/mengenai-kami/sejarah-penubuhan', ajkUtamaModal: '/mengenai-kami/ahli-jawatankuasa',
                  ajkSemasaModal: '/mengenai-kami/carta-organisasi', keteranganLogoModal: '/mengenai-kami/keterangan-logo' };
    var P2M = {}; for (var m in MODAL) P2M[MODAL[m]] = m;
    var DON = { '/sumbangan/kewangan': 'kewangan', '/sumbangan/peralatan-makanan': 'barangan' };
    var BORANG_ASAL = 'https://itd.interactivelink.site/borangcamar';
    var routing = false, newsWant = null, touched = false;

    function norm(p) { try { p = decodeURI(p || '/'); } catch (e) {} p = p.replace(/\/+$/, ''); return p || '/'; }
    function known(p) { return !!(P2S[p] || P2M[p] || DON[p] || p === '/borang' || /^\/berita\/./.test(p) || /^\/bidang-teras\/t[1-6]$/.test(p)); }
    function set(path, replace) {
        if (routing) return; path = norm(path);
        if (norm(location.pathname) === path && !location.hash) return;
        try { history[replace ? 'replaceState' : 'pushState'](null, '', path); } catch (e) {}
    }
    function toSection(id, smooth) {
        var el = document.getElementById(id); if (!el) return;
        if (id === 'utama') window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
        else el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
        if (smooth && el.tagName === 'SECTION') { el.classList.remove('sect-in'); void el.offsetWidth; el.classList.add('sect-in'); setTimeout(function () { el.classList.remove('sect-in'); }, 1400); }
    }
    function closeAll() { (window.modalStack || []).slice().forEach(function (id) { window.closeModal(id); }); }
    function newsList() { var l = window.appState && window.appState.newsCards; return Array.isArray(l) ? l : (l ? Object.keys(l).map(function (x) { return l[x]; }) : []); }
    function tryNews() {
        if (newsWant == null || !window.__pcLast) return;
        var id = newsWant;
        if (newsList().some(function (n) { return n && String(n.id) === id; })) { newsWant = null; routing = true; try { window.openNews(id); } finally { routing = false; } }
        else if (window.__pcLast) { newsWant = null; set('/berita', true); toSection('berita', false); }
    }
    function borang() {
        var ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#fbf7f2;display:grid;place-items:center;font:600 15px Poppins,system-ui,sans-serif;color:#4a000a;text-align:center;padding:24px';
        ov.innerHTML = '<div><img src="/favicon-96.png" alt="" width="64" height="64" style="display:block;margin:0 auto 14px"><div>Membuka Borang Kemasukan…</div></div>';
        document.body.appendChild(ov);
        var t0 = Date.now();
        (function wait() {
            var d = window.__pcLast;
            if (d || Date.now() - t0 > 6000) { var u = d && d.admissionUrl; location.replace(/^https?:\/\//i.test(u || '') ? u : BORANG_ASAL); }
            else setTimeout(wait, 100);
        })();
    }
    function run(path, smooth, initial) {
        path = norm(path); routing = true;
        try {
            if (path === '/borang') return borang();
            if (P2S[path]) { closeAll(); return toSection(P2S[path], smooth); }
            if (P2M[path]) { if (initial) toSection('mengenai', false); else closeAll(); return window.openModal(P2M[path]); }
            if (DON[path]) { closeAll(); return window.goDonation(DON[path]); }
            var mb = path.match(/^\/berita\/(.+)$/);
            if (mb) { if (initial) toSection('berita', false); newsWant = mb[1]; routing = false; return tryNews(); }
            var mt = path.match(/^\/bidang-teras\/t([1-6])$/);
            if (mt) { if (initial) toSection('bidang-teras', false); else closeAll(); return window.openTerasGallery(Number(mt[1])); }
        } finally { routing = false; }
        set('/', true);   // laluan tidak dikenali: kembali ke laman utama
    }

    // Popup: kemas kini URL bila dibuka / ditutup
    var _open = window.openModal, _close = window.closeModal, _teras = window.openTerasGallery;
    var before = null;   // URL sebelum popup dibuka; dipulihkan bila popup ditutup
    function remember() { var p = norm(location.pathname); if (!P2M[p] && !/^\/berita\/./.test(p) && !/^\/bidang-teras\/./.test(p)) before = p; }
    window.openModal = function (id) { if (MODAL[id] || id === 'newsReader' || id === 'terasModal') remember(); _open.apply(this, arguments); if (MODAL[id]) set(MODAL[id]); };
    window.closeModal = function (id) {
        _close.apply(this, arguments);
        var p = norm(location.pathname);
        if (MODAL[id] && p === MODAL[id]) set(before || '/mengenai-kami', true);
        else if (id === 'newsReader' && /^\/berita\/./.test(p)) set(before || '/berita', true);
        else if (id === 'terasModal' && /^\/bidang-teras\/./.test(p)) set(before || '/bidang-teras', true);
    };
    if (_teras) window.openTerasGallery = function (n) { _teras.apply(this, arguments); set('/bidang-teras/t' + n); };
    window.checkNewsDeepLink = tryNews;
    window.pcRoute = { set: set, run: run };

    // Klik pautan dalaman: tukar URL tanpa muat semula laman
    document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a || (a.target && a.target !== '_self') || a.origin !== location.origin) return;
        var p = norm(a.pathname);
        if (!known(p) || p === '/borang') return;
        e.preventDefault(); set(p); run(p, true, false);
    });
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
    addEventListener('popstate', function () { run(location.pathname, true, false); });
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { addEventListener(ev, function () { touched = true; }, { passive: true, once: true }); });

    function start() {
        var p = norm(location.pathname), h = (location.hash || '').slice(1);
        if (h) {   // pautan lama dengan # -> laluan baharu
            var lg = /^berita-/.test(h) ? '/berita/' + h.slice(7) : h === 'sumbangan-barangan' ? '/sumbangan/peralatan-makanan'
                   : h === 'sumbangan-kewangan' ? '/sumbangan/kewangan' : SEC[h] || null;
            if (lg) { try { history.replaceState(null, '', lg); } catch (e) {} p = norm(lg); }
        }
        if (p === '/' || p === '/utama') return;
        run(p, false, true);
        // Ulang tatal selepas kandungan dimuat (susun atur berubah), kecuali pelawat sudah menatal sendiri
        if (P2S[p] || DON[p]) [500, 1300, 2600].forEach(function (ms) { setTimeout(function () { if (!touched) toSection(P2S[p] || 'kos-operasi', false); }, ms); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
</script>
'''
anchor = '<div id="pcI-modal" role="dialog"'
s = rep(s, anchor, ROUTER + anchor)
assert 'href="#utama"' not in s and 'href="#berita"' not in s
open(p, 'w', encoding='utf-8').write(s)

# ================= admin.html: pautan kongsi berita =================
p = os.path.join(root, 'admin.html'); s = open(p, encoding='utf-8').read()
s = rep(s, "const pub = /^https?:\\/\\//i.test(window.appState.publicSiteUrl || '') ? window.appState.publicSiteUrl : 'https://itd.interactivelink.site/permatacamar';\n            const url = pub.split('#')[0] + '#berita-' + n.id;",
        "const url = location.origin + '/berita/' + encodeURIComponent(n.id);")
open(p, 'w', encoding='utf-8').write(s)
print('laluan bersih dipasang')
