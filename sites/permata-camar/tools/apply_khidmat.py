#!/usr/bin/env python3
"""Kemas kini 2026-12-02 (arahan ustaz):
- Alamat (header, Hubungi, footer) boleh diklik -> Google Maps (pautan baharu)
- Menu baharu "Khidmat Pelanggan": Borang Lawatan (popup), Borang Pertanyaan (popup), Hubungi
- Seksyen Hubungi: talian rasmi + peta sahaja (borang dibuang dari situ)
- Popup "Sumbangan Makanan / Peralatan": FPX, Kod QR & bank, borang barangan (pilihan berbilang)
- Galeri: lalai T1 Tarbiyah, "Semua" di hujung
- Kaligrafi Jawi maroon di bawah "Laman Rasmi Kebajikan"
- Laluan /khidmat-pelanggan/... ; admin: medan pautan FPX + label jenis borang
Semua borang dihantar terus ke WhatsApp admin dan direkod dalam senarai Pertanyaan admin."""
import os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAPS = 'https://maps.app.goo.gl/4KKB2YzNM3j1bEJg8'

def rep(s, old, new, count=1):
    n = s.count(old)
    assert n == count, (old[:90], n)
    return s.replace(old, new)

p = os.path.join(root, 'index.html'); s = open(p, encoding='utf-8').read()

# ---------------------------------------------------------------- CSS
CSS = r'''<style id="kp-css">
/* ===== Khidmat Pelanggan & Sumbangan (popup gaya iOS) ===== */
.kp-kaligrafi{display:block;margin:2px auto 0;width:clamp(220px,58vw,430px);max-width:100%;height:auto;user-select:none;-webkit-user-drag:none}
:root .kp-panel{max-width:640px;padding:0}
.kp-head{position:sticky;top:0;z-index:2;background:rgba(255,255,255,.94);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);padding:22px 22px 16px;border-bottom:1px solid #f1e9dd;display:flex;gap:14px;align-items:flex-start;justify-content:space-between}
.kp-title{font-family:var(--font-head);font-weight:700;color:var(--maroon-dd);font-size:clamp(1.45rem,4vw,1.9rem);line-height:1.15;margin-top:6px}
.kp-sub{font-size:.88rem;color:#6b5b58;margin-top:6px;line-height:1.55}
.kp-note{display:inline-flex;align-items:center;gap:.45rem;margin-top:12px;padding:.42rem .85rem;border-radius:999px;background:#fbf3df;border:1px solid #ecd9a6;color:#8a6a12;font-size:.74rem;font-weight:700;letter-spacing:.04em}
:root .kp-x{width:40px;height:40px;border-radius:50%;background:#f4ede6;color:#4a000a;display:grid;place-items:center;flex:none;cursor:pointer;transition:transform .35s var(--ease),background .2s}
:root .kp-x:hover{background:#ead9cc;transform:rotate(90deg)}
.kp-body{padding:20px 22px 26px;display:grid;gap:16px}
.kp-sec h4{font-weight:700;color:var(--maroon-d);font-size:1rem}.kp-sec p{font-size:.82rem;color:#7a6a68;margin-top:3px;line-height:1.5}
.kp-f{display:grid;gap:6px;min-width:0}
.kp-l{font-size:.78rem;font-weight:600;color:#57534e}
.kp-l .req{color:#dc2626;margin-left:3px}
:root .kp-i{width:100%;padding:.8rem 1rem;border-radius:14px;border:1.5px solid #e7dfd3;background:#fcfaf6;font-size:.92rem;color:#292524;transition:border-color .2s,background .2s,box-shadow .25s}
:root .kp-i:focus{outline:none;background:#fff;border-color:#d4af37;box-shadow:0 0 0 4px rgba(212,175,55,.18)}
:root .kp-i.err{border-color:#dc2626;box-shadow:0 0 0 4px rgba(220,38,38,.12)}
:root textarea.kp-i{resize:vertical;min-height:100px;line-height:1.5}
:root select.kp-i{appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23b08d24' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 1rem center;padding-right:2.4rem}
.kp-row{display:grid;gap:16px}
@media (min-width:560px){.kp-row{grid-template-columns:1fr 1fr}}
.kp-hint{font-size:.74rem;color:#8a7a77}
.kp-hint b{color:var(--maroon-d)}
.kp-reveal{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .45s var(--ease),opacity .3s ease}
.kp-reveal.on{grid-template-rows:1fr;opacity:1}
.kp-reveal>div{overflow:hidden;min-height:0}
.kp-reveal>div>.kp-f{padding-top:2px}
:root .kp-submit{width:100%}
.kp-foot{font-size:.74rem;color:#8a7a77;text-align:center}
.kp-shake{animation:kpShake .42s}
@keyframes kpShake{0%,100%{transform:none}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}
.kp-acc{border:1.5px solid #eee4d6;border-radius:18px;background:#fff;transition:border-color .3s,box-shadow .35s}
.kp-acc.on{border-color:#d4af37;box-shadow:0 16px 34px -20px rgba(74,0,10,.4)}
:root .kp-acc-h{width:100%;display:flex;align-items:center;gap:12px;padding:14px 16px;text-align:left;cursor:pointer;border-radius:18px}
.kp-acc-ic{width:42px;height:42px;border-radius:12px;background:var(--maroon);color:#e6c862;display:grid;place-items:center;flex:none}
.kp-acc-t{flex:1;min-width:0}.kp-acc-t b{display:block;color:var(--maroon-d);font-size:.95rem}.kp-acc-t span{display:block;font-size:.76rem;color:#8a7a77;margin-top:1px}
.kp-acc-ch{color:#b08d24;transition:transform .45s var(--ease)}
.kp-acc.on .kp-acc-ch{transform:rotate(180deg)}
.kp-acc-b{padding:2px 16px 18px;display:grid;gap:14px}
.kp-bank{display:flex;align-items:center;gap:12px;border:1px solid #efe6d8;border-radius:14px;padding:12px;background:#fcfaf6}
.kp-bank .n{flex:1;min-width:0}.kp-bank .n span{display:block;font-size:.68rem;letter-spacing:.16em;text-transform:uppercase;color:#b08d24;font-weight:700}
.kp-bank .n b{display:block;font-family:ui-monospace,Menlo,monospace;font-size:1.05rem;letter-spacing:.06em;color:#292524;word-break:break-all}
:root .kp-copy{width:40px;height:40px;border-radius:12px;background:#f4ede6;color:var(--maroon);display:grid;place-items:center;flex:none;cursor:pointer;transition:background .2s,color .2s,transform .2s}
:root .kp-copy:hover{background:var(--maroon);color:#fff}
.kp-qr{width:190px;max-width:100%;aspect-ratio:1;object-fit:contain;border-radius:16px;border:1px solid #eee;background:#fff;padding:8px;margin:0 auto;display:block}
.kp-cat{display:flex;flex-wrap:wrap;gap:8px}
.kp-items{display:grid;gap:12px}
.kp-grp{border:1.5px dashed #e6d8bf;border-radius:14px;padding:12px;animation:kpIn .45s var(--ease)}
.kp-grp h5{font-size:.8rem;font-weight:700;color:var(--maroon-d);margin-bottom:8px;display:flex;align-items:center;gap:8px}
.kp-grp .chips{display:flex;flex-wrap:wrap;gap:6px}
.kp-count{font-size:.74rem;font-weight:700;color:#8a6a12;background:#fbf3df;border-radius:999px;padding:.2rem .6rem;margin-left:auto}
@keyframes kpIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.chip{transition:background .25s,color .25s,border-color .25s,transform .25s var(--ease)}
.chip:active{transform:scale(.95)}
.kp-map{min-height:420px}
.kp-map iframe{display:block;width:100%;height:100%;min-height:420px;border:0}
@media (prefers-reduced-motion:reduce){.kp-reveal,.kp-acc-ch,.kp-grp,.kp-shake,.chip{transition:none!important;animation:none!important}}
</style>
'''
s = rep(s, '<style id="pcI-css">', CSS + '<style id="pcI-css">')

# ---------------------------------------------------------------- Kaligrafi di hero
s = rep(s, '<span class="eyebrow center">Laman Rasmi Kebajikan</span>\n',
        '<span class="eyebrow center">Laman Rasmi Kebajikan</span>\n'
        '                <img src="/kaligrafi-camar.png" alt="Kompleks Anak Yatim Permata Camar (tulisan Jawi)" class="kp-kaligrafi" width="1400" height="275" decoding="async" fetchpriority="high">\n')

# ---------------------------------------------------------------- Alamat -> Google Maps
s = rep(s, '<span class="hidden lg:inline-flex items-center"><i class="fa-solid fa-location-dot text-gold-500 mr-2"></i><span class="js-address">Kuantan, Pahang</span></span>',
        '<a href="%s" target="_blank" rel="noopener noreferrer" class="js-maps-link hidden lg:inline-flex items-center hover:text-gold-400 transition" title="Buka di Google Maps"><i class="fa-solid fa-location-dot text-gold-500 mr-2"></i><span class="js-address">Kuantan, Pahang</span></a>' % MAPS)
s = rep(s, '<li class="flex gap-3"><i class="fa-solid fa-location-dot text-gold-500 mt-1"></i><span class="js-address">Kuantan, Pahang</span></li>',
        '<li class="flex gap-3"><i class="fa-solid fa-location-dot text-gold-500 mt-1"></i><a href="%s" target="_blank" rel="noopener noreferrer" class="js-maps-link js-address hover:text-gold-400">Kuantan, Pahang</a></li>' % MAPS)
s = s.replace('https://maps.app.goo.gl/ApQmDpPC9U7h6mxi6', MAPS)
s = rep(s, "qsa('.js-maps-link').forEach(e => e.href = s.googleMapsUrl || '%s');" % MAPS,
        "qsa('.js-maps-link').forEach(e => e.href = window.pcMapsUrl());")
s = rep(s, '<a href="${esc(s.googleMapsUrl || \'#\')}"', '<a href="${esc(window.pcMapsUrl())}"')
s = rep(s, '        window.renderContact = function() {',
        "        // Pautan Google Maps rasmi (pautan lama dalam tetapan diganti dengan pautan baharu ustaz)\n"
        "        window.pcMapsUrl = function() { const u = (window.appState || {}).googleMapsUrl || ''; return /^https?:\\/\\//i.test(u) && !/ApQmDpPC9U7h6mxi6/.test(u) ? u : '%s'; };\n"
        "        window.renderContact = function() {" % MAPS)

# ---------------------------------------------------------------- Seksyen Hubungi: talian rasmi + peta
a = s.index('    <section id="hubungi" class="py-20 lg:py-28">')
b = s.index('</section>', a) + len('</section>')
old = s[a:b]
talian_a = old.index('<div class="card p-6 sm:p-8 space-y-5">')
talian_b = old.index('<div class="card overflow-hidden flex-1 min-h-[260px]">')
talian = old[talian_a:talian_b].rstrip()
assert talian.endswith('</div>')
talian = talian.replace('<div class="card p-6 sm:p-8 space-y-5">', '<div class="card p-6 sm:p-8 space-y-5 h-full">', 1)
talian = rep(talian, '<span class="js-address text-stone-800 font-medium">Kuantan, Pahang</span>',
             '<a href="%s" target="_blank" rel="noopener noreferrer" class="js-maps-link js-address text-stone-800 font-medium hover:text-maroon-800">Kuantan, Pahang</a>' % MAPS)
iframe = re.search(r'<iframe[^>]*></iframe>', old).group(0)
iframe = iframe.replace('class="w-full h-full min-h-[260px] border-0"', 'title="Peta lokasi Kompleks Anak Yatim Permata Camar"')
NEW_HUB = '''    <section id="hubungi" class="py-20 lg:py-28">
        <div class="wrap">
            <div class="text-center max-w-2xl mx-auto reveal">
                <span class="eyebrow center">Hubungi Kami</span>
                <h2 class="h-section mt-4">Mari Bertemu & Berinteraksi</h2>
            </div>
            <div class="mt-14 grid lg:grid-cols-12 gap-6 items-stretch">
                <div class="lg:col-span-5 reveal">
                    %s
                </div>
                <div class="lg:col-span-7 reveal">
                    <div class="card overflow-hidden h-full kp-map">%s</div>
                </div>
            </div>
        </div>
    </section>''' % (talian, iframe)
s = s[:a] + NEW_HUB + s[b:]

# ---------------------------------------------------------------- Menu desktop: Khidmat Pelanggan (ganti pautan Hubungi)
DD = '''                <div class="relative has-dd" id="ddKhidmat">
                    <button type="button" onclick="toggleDd(event,'ddKhidmat')" class="nav-link flex items-center gap-1.5" aria-haspopup="true">
                        Khidmat Pelanggan <i class="dd-icon fa-solid fa-chevron-down text-[9px] text-gold-600"></i>
                    </button>
                    <div class="dropdown absolute left-0 top-full pt-4 w-72 z-50">
                        <div class="bg-white rounded-2xl shadow-2xl border border-stone-200 p-2">
                            <button onclick="openModal('lawatanModal'); closeMenuDropdown();" class="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-ivory-100 text-left">
                                <i class="fa-solid fa-calendar-check w-5 text-gold-600"></i><span class="text-sm font-medium text-stone-700">Borang Lawatan</span>
                            </button>
                            <button onclick="openModal('pertanyaanModal'); closeMenuDropdown();" class="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-ivory-100 text-left">
                                <i class="fa-solid fa-comment-dots w-5 text-gold-600"></i><span class="text-sm font-medium text-stone-700">Borang Pertanyaan</span>
                            </button>
                            <a href="/khidmat-pelanggan/hubungi" onclick="closeMenuDropdown();" class="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-ivory-100 text-left">
                                <i class="fa-solid fa-headset w-5 text-gold-600"></i><span class="text-sm font-medium text-stone-700">Hubungi</span>
                            </a>
                        </div>
                    </div>
                </div>'''
s = rep(s, '                <a href="/hubungi" class="nav-link">Hubungi</a>', DD)

# ---------------------------------------------------------------- Menu telefon
s = rep(s, '                        <a href="/hubungi" onclick="toggleDrawer(false)" class="px-3 py-2.5 rounded-lg hover:bg-white/5">Hubungi Kami</a>\n', '')
anchor = '''                <div>
                    <p class="text-[10px] tracking-[.25em] uppercase text-gold-400 font-semibold mb-2">Navigasi</p>'''
DRAW = '''                <div>
                    <p class="text-[10px] tracking-[.25em] uppercase text-gold-400 font-semibold mb-2">Khidmat Pelanggan</p>
                    <div class="grid gap-1 text-sm">
                        <button onclick="toggleDrawer(false); openModal('lawatanModal')" class="text-left px-3 py-2.5 rounded-lg hover:bg-white/5"><i class="fa-solid fa-calendar-check w-6 text-gold-500"></i>Borang Lawatan</button>
                        <button onclick="toggleDrawer(false); openModal('pertanyaanModal')" class="text-left px-3 py-2.5 rounded-lg hover:bg-white/5"><i class="fa-solid fa-comment-dots w-6 text-gold-500"></i>Borang Pertanyaan</button>
                        <a href="/khidmat-pelanggan/hubungi" onclick="toggleDrawer(false)" class="px-3 py-2.5 rounded-lg hover:bg-white/5"><i class="fa-solid fa-headset w-6 text-gold-500"></i>Hubungi</a>
                    </div>
                </div>
'''
s = rep(s, anchor, DRAW + anchor)
s = s.replace('href="/hubungi"', 'href="/khidmat-pelanggan/hubungi"')

# ---------------------------------------------------------------- Popup baharu
def field(fid, label, req=True, kind='input', extra=''):
    star = '<span class="req" aria-hidden="true">*</span>' if req else ''
    attr = ' data-req="1" aria-required="true"' if req else ''
    if kind == 'textarea':
        ctl = '<textarea id="%s" class="kp-i" rows="4"%s %s></textarea>' % (fid, attr, extra)
    else:
        ctl = '<input id="%s" class="kp-i"%s %s>' % (fid, attr, extra)
    return '<div class="kp-f"><label class="kp-l" for="%s">%s%s</label>%s</div>' % (fid, label, star, ctl)

TUJUAN = ['Lawatan Sahaja', 'Program Motivasi', 'Khidmat Komuniti', 'Sukan / Sukaneka', 'Program Ilmiah', 'Sumbangan Dana / Barangan', 'Lain-lain']
HEAD = lambda mid, tid, eyebrow, title, sub, note: '''        <div class="modal-panel kp-panel">
            <div class="kp-head">
                <div class="min-w-0"><span class="eyebrow">%s</span><h3 id="%s" class="kp-title">%s</h3><p class="kp-sub">%s</p>%s</div>
                <button type="button" class="kp-x" data-close="%s" aria-label="Tutup"><i class="fa-solid fa-xmark"></i></button>
            </div>''' % (eyebrow, tid, title, sub, ('<span class="kp-note"><i class="fa-solid fa-globe"></i> %s</span>' % note) if note else '', mid)

MODALS = '''    <!-- POPUP: BORANG LAWATAN -->
    <div id="lawatanModal" class="modal ios" role="dialog" aria-modal="true" aria-labelledby="lawatanTitle">
        <div class="modal-backdrop" data-close="lawatanModal"></div>
%(h1)s
            <form class="kp-body" id="lawatanForm" onsubmit="kpSubmit(event,'lawatan')" novalidate>
                <div class="kp-sec"><h4>Maklumat Permohonan Lawatan</h4><p>Sila lengkapkan butiran di bawah untuk penyelarasan bersama pihak pengurusan Kompleks Anak Yatim Permata Camar.</p></div>
                %(nama)s
                <div class="kp-f"><label class="kp-l" for="lwTujuan">Tujuan Lawatan<span class="req" aria-hidden="true">*</span></label>
                    <select id="lwTujuan" class="kp-i" data-req="1" aria-required="true" onchange="kpTujuan()"><option value="">Pilih tujuan lawatan</option>%(opts)s</select></div>
                <div class="kp-reveal" id="lwLainBox"><div>%(lain)s</div></div>
                %(ket)s
                <div class="kp-f"><label class="kp-l" for="lwTarikh">Tarikh Cadangan<span class="req" aria-hidden="true">*</span></label>
                    <input id="lwTarikh" type="date" lang="ms-MY" class="kp-i" data-req="1" aria-required="true" onchange="kpTarikh()" aria-describedby="lwTarikhInfo">
                    <span class="kp-hint" id="lwTarikhInfo">Kalendar Malaysia, waktu Pahang (GMT+8). Pilih tarikh mulai hari ini.</span></div>
                <div class="kp-row">%(pic)s%(tel)s</div>
                <button type="submit" class="btn btn-wa kp-submit"><i class="fa-brands fa-whatsapp text-lg"></i> Hantar Permohonan</button>
                <p class="kp-foot"><i class="fa-solid fa-lock mr-1"></i> Permohonan dihantar terus ke WhatsApp admin Permata Camar.</p>
            </form>
        </div>
    </div>

    <!-- POPUP: BORANG PERTANYAAN -->
    <div id="pertanyaanModal" class="modal ios" role="dialog" aria-modal="true" aria-labelledby="pertanyaanTitle">
        <div class="modal-backdrop" data-close="pertanyaanModal"></div>
%(h2)s
            <form class="kp-body" id="pertanyaanForm" onsubmit="kpSubmit(event,'pertanyaan')" novalidate>
                <div class="kp-row">%(pqn)s%(pqt)s</div>
                %(pqi)s
                <button type="submit" class="btn btn-wa kp-submit"><i class="fa-brands fa-whatsapp text-lg"></i> Hantar Pertanyaan</button>
                <p class="kp-foot"><i class="fa-solid fa-lock mr-1"></i> Maklumat anda hanya digunakan untuk urusan pertanyaan.</p>
            </form>
        </div>
    </div>

    <!-- POPUP: SUMBANGAN MAKANAN / PERALATAN -->
    <div id="sumbanganModal" class="modal ios" role="dialog" aria-modal="true" aria-labelledby="sumbanganTitle">
        <div class="modal-backdrop" data-close="sumbanganModal"></div>
%(h3)s
            <div class="kp-body">
                <div class="kp-sec"><h4>Saluran Sumbangan Rasmi</h4><p>Pilih saluran yang paling mudah untuk anda.</p></div>
                <div class="kp-acc" data-acc="fpx">
                    <button type="button" class="kp-acc-h" onclick="kpAcc('fpx')" aria-expanded="false" aria-controls="accFpx"><span class="kp-acc-ic"><i class="fa-solid fa-globe"></i></span><span class="kp-acc-t"><b>Maklumat FPX</b><span>Bayaran dalam talian melalui perbankan internet</span></span><i class="fa-solid fa-chevron-down kp-acc-ch"></i></button>
                    <div class="kp-reveal" id="accFpx"><div><div class="kp-acc-b">
                        <p class="kp-hint">Sumbangan kewangan secara selamat melalui FPX (perbankan internet semua bank utama Malaysia).</p>
                        <a id="kpFpxBtn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-maroon kp-submit"><i class="fa-solid fa-lock text-gold-400"></i> Teruskan ke Pembayaran FPX</a>
                        <p class="kp-hint" id="kpFpxNone" hidden>Pautan pembayaran FPX akan disediakan tidak lama lagi. Sementara itu, sila gunakan Kod QR atau akaun bank di bawah.</p>
                    </div></div></div>
                </div>
                <div class="kp-acc" data-acc="bank">
                    <button type="button" class="kp-acc-h" onclick="kpAcc('bank')" aria-expanded="false" aria-controls="accBank"><span class="kp-acc-ic"><i class="fa-solid fa-qrcode"></i></span><span class="kp-acc-t"><b>Kod QR &amp; Akaun Bank</b><span>Imbas QR atau pindahan terus ke akaun rasmi</span></span><i class="fa-solid fa-chevron-down kp-acc-ch"></i></button>
                    <div class="kp-reveal" id="accBank"><div><div class="kp-acc-b">
                        <img id="kpQr" class="kp-qr" alt="Kod QR sumbangan Permata Camar" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
                        <div id="kpBanks" class="grid gap-2"></div>
                    </div></div></div>
                </div>
                <div class="kp-acc" data-acc="barang">
                    <button type="button" class="kp-acc-h" onclick="kpAcc('barang')" aria-expanded="false" aria-controls="accBarang"><span class="kp-acc-ic"><i class="fa-solid fa-box-open"></i></span><span class="kp-acc-t"><b>Sumbangan Barangan</b><span>Makanan, peralatan &amp; keperluan harian</span></span><i class="fa-solid fa-chevron-down kp-acc-ch"></i></button>
                    <div class="kp-reveal" id="accBarang"><div>
                        <form class="kp-acc-b" id="barangForm" onsubmit="kpSubmit(event,'barangan')" novalidate>
                            %(sbn)s
                            <div class="kp-f"><span class="kp-l" id="sbJenisLbl">Barang yang hendak disumbangkan<span class="req" aria-hidden="true">*</span></span>
                                <span class="kp-hint">Pilih satu atau lebih jenis, kemudian pilih barangan.</span>
                                <div class="kp-cat" id="sbJenis" role="group" aria-labelledby="sbJenisLbl"></div>
                                <div class="kp-items" id="sbItems"></div>
                                <span class="kp-err" id="sbErr">Sila pilih sekurang-kurangnya satu barangan.</span></div>
                            %(sbk)s
                            <div class="kp-row">%(sbp)s%(sbt)s</div>
                            <button type="submit" class="btn btn-wa kp-submit"><i class="fa-brands fa-whatsapp text-lg"></i> Hantar Maklumat Sumbangan</button>
                            <p class="kp-foot"><i class="fa-solid fa-lock mr-1"></i> Maklumat dihantar terus ke WhatsApp admin Permata Camar.</p>
                        </form>
                    </div></div>
                </div>
            </div>
        </div>
    </div>

''' % dict(
    h1=HEAD('lawatanModal', 'lawatanTitle', 'Khidmat Pelanggan', 'Borang Lawatan', 'Rancang lawatan rasmi, kunjungan kebajikan atau program ziarah ke Kompleks Anak Yatim Permata Camar.', 'Permohonan Dalam Talian'),
    h2=HEAD('pertanyaanModal', 'pertanyaanTitle', 'Khidmat Pelanggan', 'Borang Pertanyaan', 'Pertanyaan ziarah, sumbangan atau maklumat lanjut. Kami akan menghubungi anda semula.', ''),
    h3=HEAD('sumbanganModal', 'sumbanganTitle', 'Sumbangan', 'Sumbangan Makanan / Peralatan', 'Bersama berkongsi rezeki bagi menyediakan penempatan selesa, kelengkapan harian serta pendidikan terbaik untuk anak-anak yatim di Permata Camar.', ''),
    nama=field('lwNama', 'Nama Badan / Individu Pemohon', extra='type="text" autocomplete="organization" placeholder="Cth: Kelab Sukarelawan UMP / Ahmad bin Ali"'),
    opts=''.join('<option>%s</option>' % t for t in TUJUAN),
    lain=field('lwLain', 'Sila nyatakan', extra='type="text" placeholder="Nyatakan tujuan lawatan" data-cond="1"'),
    ket=field('lwKet', 'Keterangan', req=False, kind='textarea', extra='placeholder="Cth: anggaran bilangan peserta, aturcara ringkas, keperluan khas"'),
    pic=field('lwPic', 'Nama PIC', extra='type="text" autocomplete="name" placeholder="Nama pegawai untuk dihubungi"'),
    tel=field('lwTel', 'No. Telefon PIC', extra='type="tel" inputmode="tel" autocomplete="tel" placeholder="Cth: 0123456789" data-phone="1"'),
    pqn=field('pqNama', 'Nama Penuh', extra='type="text" autocomplete="name" placeholder="Nama anda"'),
    pqt=field('pqTel', 'No. Telefon / WhatsApp', extra='type="tel" inputmode="tel" autocomplete="tel" placeholder="Cth: 0123456789" data-phone="1"'),
    pqi=field('pqIsi', 'Kandungan Pertanyaan', kind='textarea', extra='placeholder="Tuliskan pertanyaan anda..."'),
    sbn=field('sbNama', 'Nama Badan / Individu Penyumbang', extra='type="text" autocomplete="organization" placeholder="Cth: Syarikat ABC / Siti binti Ahmad"'),
    sbk=field('sbKet', 'Keterangan', req=False, kind='textarea', extra='placeholder="Cth: kuantiti, tarikh dan cara penghantaran barangan"'),
    sbp=field('sbPic', 'Nama PIC', extra='type="text" autocomplete="name" placeholder="Nama untuk dihubungi"'),
    sbt=field('sbTel', 'No. Telefon PIC', extra='type="tel" inputmode="tel" autocomplete="tel" placeholder="Cth: 0123456789" data-phone="1"'),
)
s = rep(s, '    <!-- MODAL: SEJARAH -->', MODALS + '    <!-- MODAL: SEJARAH -->')

# ---------------------------------------------------------------- Data & fungsi sedia ada
s = rep(s, "googleMapsUrl: '%s'," % MAPS, "googleMapsUrl: '%s',\n            fpxUrl: ''," % MAPS)
s = rep(s, "        const barangan = () => {", "        window.pcBarangan = () => barangan();\n        window.pcBaranganIcons = () => BARANGAN_ICONS;\n        const barangan = () => {")
s = rep(s, "        window.goDonation = function(tab) {\n",
        "        window.goDonation = function(tab) {\n            if (tab === 'barangan' && window.openSumbangan) return window.openSumbangan('barang');\n")

# Galeri: lalai T1 Tarbiyah, "Semua" di hujung
s = rep(s, "        window.galleryFilter = 'all';", "        window.galleryFilter = '1';")
s = rep(s, "(f === 'video-off' ? 'all' : f)", "(f === 'video-off' ? '1' : f)")
s = rep(s, "const chips = [['all', 'Semua']].concat([1, 2, 3, 4, 5, 6].map(t => [String(t), `T${t} · ${terasTitle(t).split(' ')[0]}`]));",
        "const chips = [1, 2, 3, 4, 5, 6].map(t => [String(t), `T${t} · ${terasTitle(t).split(' ')[0]}`]).concat([['all', 'Semua']]);")
s = rep(s, "[['all', 'fa-images', 'Album Gambar 6T'], ['video', 'fa-circle-play', 'Album Video']]",
        "[['1', 'fa-images', 'Album Gambar 6T'], ['video', 'fa-circle-play', 'Album Video']]")

# ---------------------------------------------------------------- Skrip borang & sumbangan
JS = r'''<script>
/* ===== Khidmat Pelanggan & Sumbangan: borang popup -> WhatsApp admin (+ rekod dalam senarai Pertanyaan admin) ===== */
(function () {
    var $ = function (id) { return document.getElementById(id); };
    var TZ = 'Asia/Kuala_Lumpur';   // waktu Malaysia (Pahang)
    function S() { return window.appState || {}; }
    function list(v) { return Array.isArray(v) ? v.filter(Boolean) : (v ? Object.keys(v).map(function (k) { return v[k]; }).filter(Boolean) : []); }
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function waNum() { var w = String(S().contactWhatsapp || '017-9588575').replace(/\D/g, ''); if (w.charAt(0) === '0') w = '6' + w; return w; }
    function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    function fmtDay(v) { var d = new Date(v + 'T12:00:00+08:00'); return new Intl.DateTimeFormat('ms-MY', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d); }
    function stamp() { return new Intl.DateTimeFormat('ms-MY', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date()); }
    function toast(m) { if (window.showCustomToast) window.showCustomToast(m, 'Perhatian', 'fa-solid fa-triangle-exclamation'); }

    // ---- Tujuan "Lain-lain" & tarikh
    window.kpTujuan = function () { var on = $('lwTujuan').value === 'Lain-lain'; $('lwLainBox').classList.toggle('on', on); if (on) setTimeout(function () { $('lwLain').focus(); }, 250); };
    window.kpTarikh = function () {
        var v = $('lwTarikh').value, info = $('lwTarikhInfo');
        if (!v) { info.innerHTML = 'Kalendar Malaysia, waktu Pahang (GMT+8). Pilih tarikh mulai hari ini.'; return; }
        info.innerHTML = '<b>' + esc(fmtDay(v)) + '</b> · waktu Malaysia (Pahang)' + (v < today() ? ' · <span style="color:#dc2626">tarikh sudah berlalu</span>' : '');
    };

    // ---- Semak medan wajib
    function check(form) {
        var bad = null;
        form.querySelectorAll('[data-req]').forEach(function (el) {
            if (el.dataset.cond && !el.closest('.kp-reveal.on')) { el.classList.remove('err'); return; }
            var v = String(el.value || '').trim(), ok = !!v;
            if (ok && el.dataset.phone) ok = v.replace(/\D/g, '').length >= 9;
            if (ok && el.type === 'date') ok = v >= today();
            el.classList.toggle('err', !ok);
            if (!ok && !bad) bad = el;
        });
        return bad;
    }
    document.addEventListener('input', function (e) { if (e.target.classList && e.target.classList.contains('err') && String(e.target.value || '').trim()) e.target.classList.remove('err'); });
    function shake(el) { el.classList.remove('kp-shake'); void el.offsetWidth; el.classList.add('kp-shake'); }
    function val(id) { return String(($(id) || {}).value || '').trim(); }

    // ---- Barangan: pilih jenis (berbilang) -> pilih barangan (berbilang)
    var cats = new Set(), items = {};
    function catalog() { return (window.pcBarangan ? window.pcBarangan() : []).map(function (c, i) { return { i: i, name: c.name, items: list(c.items) }; }); }
    function icon(i) { var ic = window.pcBaranganIcons ? window.pcBaranganIcons() : []; return ic.length ? ic[i % ic.length] : 'fa-box'; }
    function renderBarang() {
        var cs = catalog();
        $('sbJenis').innerHTML = cs.map(function (c) {
            var on = cats.has(c.name);
            return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-cat="' + esc(c.name) + '"><i class="fa-solid ' + icon(c.i) + '"></i>' + esc(c.name) + '<i class="fa-solid fa-check tick"></i></button>';
        }).join('');
        $('sbItems').innerHTML = cs.filter(function (c) { return cats.has(c.name); }).map(function (c) {
            var sel = items[c.name] || new Set();
            return '<div class="kp-grp"><h5><i class="fa-solid ' + icon(c.i) + ' text-gold-600"></i>' + esc(c.name) + '<span class="kp-count">' + sel.size + ' dipilih</span></h5><div class="chips">' +
                c.items.map(function (it) { var on = sel.has(it); return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-c="' + esc(c.name) + '" data-it="' + esc(it) + '"><i class="fa-solid fa-check tick"></i>' + esc(it) + '</button>'; }).join('') + '</div></div>';
        }).join('');
    }
    function picked() { var out = []; Object.keys(items).forEach(function (c) { if (cats.has(c) && items[c].size) out.push({ cat: c, list: Array.from(items[c]) }); }); return out; }
    document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('#sbJenis [data-cat], #sbItems [data-it]'); if (!b) return;
        if (b.dataset.cat) { var c = b.dataset.cat; if (cats.has(c)) cats.delete(c); else cats.add(c); renderBarang(); return; }
        var k = b.dataset.c, it = b.dataset.it; items[k] = items[k] || new Set();
        if (items[k].has(it)) items[k].delete(it); else items[k].add(it);
        b.classList.toggle('on', items[k].has(it)); b.setAttribute('aria-pressed', items[k].has(it));
        var cnt = b.closest('.kp-grp').querySelector('.kp-count'); if (cnt) cnt.textContent = items[k].size + ' dipilih';
        if (picked().length) $('sbErr').classList.remove('on');
    });

    // ---- Akordion saluran sumbangan
    window.kpAcc = function (key, force) {
        document.querySelectorAll('#sumbanganModal .kp-acc').forEach(function (a) {
            var on = a.dataset.acc === key ? (force === undefined ? !a.classList.contains('on') : force) : false;
            a.classList.toggle('on', on); a.querySelector('.kp-acc-h').setAttribute('aria-expanded', on);
            a.querySelector('.kp-reveal').classList.toggle('on', on);
        });
    };
    function fillSumbangan() {
        var s = S(), fpx = String(s.fpxUrl || '').trim(), okFpx = /^https?:\/\//i.test(fpx);
        $('kpFpxBtn').hidden = !okFpx; if (okFpx) $('kpFpxBtn').href = fpx; $('kpFpxNone').hidden = okFpx;
        $('kpQr').hidden = !s.qrCodeImage; if (s.qrCodeImage) $('kpQr').src = s.qrCodeImage;
        $('kpBanks').innerHTML = list(s.bankAccounts).map(function (b) {
            return '<div class="kp-bank"><div class="n"><span>' + esc(b.name) + '</span><b>' + esc(b.number) + '</b></div>' +
                '<button type="button" class="kp-copy" aria-label="Salin nombor akaun ' + esc(b.name) + '" data-number="' + esc(b.number) + '" onclick="copyToClipboard(this.dataset.number, this)"><i class="fa-regular fa-copy"></i></button></div>';
        }).join('') || '<p class="kp-hint">Maklumat akaun bank akan dikemas kini.</p>';
        renderBarang();
    }
    window.openSumbangan = function (part) {
        fillSumbangan();
        if (window.modalStack && window.modalStack.indexOf('newsReader') >= 0) window.closeModal('newsReader');
        window.openModal('sumbanganModal');
        window.kpAcc(part === 'barang' ? 'barang' : (part || ''), part ? true : false);
    };
    window.kpPrep = function (id) {
        if (id === 'lawatanModal') { var t = $('lwTarikh'); t.min = today(); window.kpTarikh(); }
        if (id === 'sumbanganModal') fillSumbangan();
    };

    // ---- Hantar ke WhatsApp admin + rekod dalam senarai Pertanyaan admin
    function send(title, lines, rec) {
        var text = '*' + title + '*\nKompleks Anak Yatim Permata Camar\n\n' + lines.filter(Boolean).join('\n') + '\n\n_Dihantar melalui permatacamar.org pada ' + stamp() + '_';
        window.open('https://wa.me/' + waNum() + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
        try { if (window.saveInquiryToFirebase) window.saveInquiryToFirebase(Object.assign({ email: '', comment: text, source: 'web' }, rec), title + ' telah dihantar. WhatsApp dibuka untuk dihantar kepada admin.'); } catch (e) {}
    }
    window.kpSubmit = function (e, kind) {
        e.preventDefault();
        var form = e.target, bad = check(form);
        if (kind === 'barangan' && !picked().length) { $('sbErr').classList.add('on'); if (!bad) bad = $('sbJenis'); }
        if (bad) { shake(form); toast('Sila lengkapkan semua ruangan bertanda *.'); if (bad.focus) bad.focus({ preventScroll: false }); return; }
        if (kind === 'lawatan') {
            var tujuan = val('lwTujuan') === 'Lain-lain' ? 'Lain-lain: ' + val('lwLain') : val('lwTujuan');
            send('BORANG LAWATAN', [
                '*Nama Badan / Individu Pemohon:* ' + val('lwNama'), '*Tujuan Lawatan:* ' + tujuan,
                '*Tarikh Cadangan:* ' + fmtDay(val('lwTarikh')), val('lwKet') ? '*Keterangan:* ' + val('lwKet') : '',
                '*Nama PIC:* ' + val('lwPic'), '*No. Telefon PIC:* ' + val('lwTel')
            ], { type: 'lawatan', subject: 'Borang Lawatan: ' + tujuan, name: val('lwNama'), phone: val('lwTel'), pic: val('lwPic'), purpose: tujuan, date: val('lwTarikh'), note: val('lwKet') });
            form.reset(); window.kpTujuan(); window.kpTarikh();
        } else if (kind === 'pertanyaan') {
            send('BORANG PERTANYAAN', ['*Nama Penuh:* ' + val('pqNama'), '*No. Telefon / WhatsApp:* ' + val('pqTel'), '*Kandungan Pertanyaan:*', val('pqIsi')],
                { type: 'pertanyaan', subject: 'Borang Pertanyaan', name: val('pqNama'), phone: val('pqTel') });
            form.reset();
        } else if (kind === 'barangan') {
            var pk = picked();
            send('BORANG SUMBANGAN BARANGAN', ['*Nama Badan / Individu Penyumbang:* ' + val('sbNama'), '*Barang yang hendak disumbangkan:*']
                .concat(pk.map(function (g) { return '_' + g.cat + '_\n' + g.list.map(function (i) { return '- ' + i; }).join('\n'); }))
                .concat([val('sbKet') ? '*Keterangan:* ' + val('sbKet') : '', '*Nama PIC:* ' + val('sbPic'), '*No. Telefon PIC:* ' + val('sbTel')]),
                { type: 'barangan', subject: 'Sumbangan Barangan', name: val('sbNama'), phone: val('sbTel'), pic: val('sbPic'), items: pk.reduce(function (a, g) { return a.concat(g.list); }, []) });
            form.reset(); cats.clear(); items = {}; renderBarang();
        }
    };
})();
</script>
'''
s = rep(s, '<script>\n/* ===== Laluan bersih', JS + '<script>\n/* ===== Laluan bersih')

# ---------------------------------------------------------------- Penghala: laluan baharu
r = s
r = rep(r, "'berita': '/berita', 'galeri': '/galeri', 'kos-operasi': '/sumbangan', 'hubungi': '/hubungi' };",
        "'berita': '/berita', 'galeri': '/galeri', 'kos-operasi': '/sumbangan', 'hubungi': '/khidmat-pelanggan/hubungi' };\n"
        "    var ALIAS = { '/hubungi': '/khidmat-pelanggan/hubungi', '/khidmat-pelanggan': '/khidmat-pelanggan/hubungi' };")
r = rep(r, "                  ajkSemasaModal: '/mengenai-kami/carta-organisasi', keteranganLogoModal: '/mengenai-kami/keterangan-logo' };",
        "                  ajkSemasaModal: '/mengenai-kami/carta-organisasi', keteranganLogoModal: '/mengenai-kami/keterangan-logo',\n"
        "                  lawatanModal: '/khidmat-pelanggan/borang-lawatan', pertanyaanModal: '/khidmat-pelanggan/borang-pertanyaan', sumbanganModal: '/sumbangan/peralatan-makanan' };\n"
        "    var PARENT = { lawatanModal: '/', pertanyaanModal: '/', sumbanganModal: '/sumbangan' }, UNDER = { sumbanganModal: 'kos-operasi', lawatanModal: '', pertanyaanModal: '' };")
r = rep(r, "    var DON = { '/sumbangan/kewangan': 'kewangan', '/sumbangan/peralatan-makanan': 'barangan' };",
        "    var DON = { '/sumbangan/kewangan': 'kewangan' };")
r = rep(r, "    function known(p) { return !!(P2S[p] || P2M[p] ||", "    function known(p) { return !!(ALIAS[p] || P2S[p] || P2M[p] ||")
r = rep(r, "        path = norm(path); routing = true;\n",
        "        path = norm(path);\n        if (ALIAS[path]) { path = ALIAS[path]; try { history.replaceState(null, '', path); } catch (e) {} }\n        routing = true;\n")
r = rep(r, "            if (P2M[path]) { if (initial) toSection('mengenai', false); else closeAll(); return window.openModal(P2M[path]); }",
        "            if (P2M[path]) { var mid = P2M[path], under = mid in UNDER ? UNDER[mid] : 'mengenai';\n"
        "                if (initial) { if (under) toSection(under, false); } else closeAll();\n"
        "                return mid === 'sumbanganModal' && window.openSumbangan ? window.openSumbangan('barang') : window.openModal(mid); }")
r = rep(r, "        if (MODAL[id] && p === MODAL[id]) set(before || '/mengenai-kami', true);",
        "        if (MODAL[id] && p === MODAL[id]) set(before || PARENT[id] || '/mengenai-kami', true);")
r = rep(r, "    window.openModal = function (id) { if (MODAL[id] || id === 'newsReader' || id === 'terasModal') remember(); _open.apply(this, arguments); if (MODAL[id]) set(MODAL[id]); };",
        "    window.openModal = function (id) { if (MODAL[id] || id === 'newsReader' || id === 'terasModal') remember(); if (window.kpPrep) window.kpPrep(id); _open.apply(this, arguments); if (MODAL[id]) set(MODAL[id]); };")
r = rep(r, "        if (P2S[p] || DON[p]) [500, 1300, 2600]", "        if (P2S[p] || DON[p] || P2S[ALIAS[p]]) [500, 1300, 2600]")
r = rep(r, "if (!touched) toSection(P2S[p] || 'kos-operasi', false);", "if (!touched) toSection(P2S[p] || P2S[ALIAS[p]] || 'kos-operasi', false);")
s = r

# Data berstruktur: peta baharu
s = s.replace('"hasMap": "%s"' % MAPS, '"hasMap": "%s"' % MAPS)
open(p, 'w', encoding='utf-8').write(s)

# ================================================================ admin.html
p = os.path.join(root, 'admin.html'); a = open(p, encoding='utf-8').read()
FPX = '''                    <div class="card">
                        <div class="card-head"><div><h3>Pembayaran FPX</h3><p>Pautan sistem pembayaran FPX untuk butang "Teruskan ke Pembayaran FPX" di laman awam.</p></div></div>
                        <div class="card-body"><label class="lbl" for="editFpxUrl">Pautan Pembayaran FPX</label><input type="url" id="editFpxUrl" placeholder="https://..." class="inp"><p class="text-xs text-stone-500 mt-2">Kosongkan jika belum ada. Laman awam akan memaparkan Kod QR dan akaun bank sahaja.</p></div>
                    </div>
                    <div class="flex justify-end"><button onclick="saveBankModule()" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan Bank & QR</button></div>'''
a = rep(a, '                    <div class="flex justify-end"><button onclick="saveBankModule()" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan Bank & QR</button></div>', FPX)
a = rep(a, "            window.appState.qrCodeImage = getVal('editQrUrl');\n",
        "            window.appState.qrCodeImage = getVal('editQrUrl');\n            window.appState.fpxUrl = getVal('editFpxUrl').trim();\n")
a = rep(a, "setVal('editQrUrl', s.qrCodeImage); $('prevQr').src = s.qrCodeImage || '';",
        "setVal('editQrUrl', s.qrCodeImage); $('prevQr').src = s.qrCodeImage || ''; if ($('editFpxUrl')) setVal('editFpxUrl', s.fpxUrl || '');")
# Label jenis borang dalam senarai pertanyaan
TAG = "${item.type === 'barangan' ? '<span class=\"tag-new mt-1\"><i class=\"fa-solid fa-box-open mr-1\"></i>Barangan</span>' : ''}"
a = rep(a, TAG, "${window.inqTypeTag(item)}")
a = rep(a, "        window.renderInquiriesTable = function() {",
        "        const INQ_TYPES = { barangan: ['fa-box-open', 'Sumbangan Barangan'], lawatan: ['fa-calendar-check', 'Borang Lawatan'], pertanyaan: ['fa-comment-dots', 'Borang Pertanyaan'] };\n"
        "        window.inqTypeTag = function(item) { const t = INQ_TYPES[item && item.type]; return t ? `<span class=\"tag-new mt-1\"><i class=\"fa-solid ${t[0]} mr-1\"></i>${t[1]}</span>` : ''; };\n"
        "        window.renderInquiriesTable = function() {")
a = rep(a, "[i.name, i.email, i.subject, i.phone].join(' ')", "[i.name, i.email, i.subject, i.phone, i.type, i.pic, i.purpose].join(' ')")
open(p, 'w', encoding='utf-8').write(a)
print('khidmat pelanggan + sumbangan + galeri + kaligrafi + alamat: siap')
