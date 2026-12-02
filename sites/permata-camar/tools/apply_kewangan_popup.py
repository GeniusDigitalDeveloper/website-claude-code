#!/usr/bin/env python3
"""Seksyen Sumbangan dibuang dari laman; kandungan Kewangan jadi popup lebar (Kos Operasi + Saluran Rasmi),
popup Peralatan/Makanan disusun memanjang (desktop tanpa skrol), QR besar tanpa kapsyen."""
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(root, 'index.html'); s = open(p, encoding='utf-8').read()
def rep(old, new, c=1):
    global s
    assert s.count(old) == c, (old[:90], s.count(old)); s = s.replace(old, new)

# ---------- 1) Buang seksyen dari laman
a = s.index('    <section id="kos-operasi"'); b = s.index('</section>', a) + len('</section>\n')
s = s[:a] + s[b:]

# ---------- 2) Popup Kewangan (ID sama supaya data masa nyata terus dipaparkan)
KEW = '''    <!-- POPUP: SUMBANGAN KEWANGAN -->
    <div id="kewanganModal" class="modal ios" role="dialog" aria-modal="true" aria-labelledby="kewanganTitle">
        <div class="modal-backdrop" data-close="kewanganModal"></div>
        <div class="modal-panel kp-panel kp-wide">
            <div class="kp-head kp-head-slim">
                <div class="min-w-0"><span class="eyebrow">Sumbangan</span><h3 id="kewanganTitle" class="kp-title">Sumbangan Kewangan</h3></div>
                <button type="button" class="kp-x" data-close="kewanganModal" aria-label="Tutup"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="kw-grid">
                <div class="kw-kos">
                    <span class="kw-chip"><i class="fa-solid fa-hand-holding-heart"></i> Kos Operasi</span>
                    <h3 id="kosHeading" class="kw-h">Hulurkan Kasih Sayang Anda Hari Ini</h3>
                    <p id="kosSubheading" class="kw-sub">Setiap sumbangan membantu menyediakan:</p>
                    <ul id="kosChecklist" class="kw-tiles"></ul>
                    <figure class="kw-hadis">
                        <i class="fa-solid fa-quote-left"></i>
                        <blockquote>“Aku dan orang yang menanggung anak yatim di syurga seperti ini.” Baginda mengisyaratkan jari telunjuk dan jari tengah.</blockquote>
                        <figcaption>Hadis riwayat al-Bukhari</figcaption>
                    </figure>
                </div>
                <div class="kw-saluran">
                    <div class="kw-saluran-bg" aria-hidden="true"></div>
                    <span class="eyebrow !text-gold-400">Saluran Rasmi</span>
                    <h3 class="kw-sh">Saluran Sumbangan Rasmi</h3>
                    <p class="kw-ss">Bayar melalui FPX, imbas Kod QR atau salin nombor akaun untuk pemindahan terus.</p>
                    <div class="kw-pay">
                        <figure class="kw-qr"><img id="qrCodeImage" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Kod QR sumbangan Permata Camar"></figure>
                        <div id="bankAccountsList" class="space-y-3 min-w-0"></div>
                    </div>
                </div>
            </div>
        </div>
    </div>

'''
rep('    <!-- POPUP: BORANG LAWATAN -->', KEW + '    <!-- POPUP: BORANG LAWATAN -->')
rep('<div class="modal-panel kp-panel">\n            <div class="kp-head">\n                <div class="min-w-0"><span class="eyebrow">Sumbangan</span><h3 id="sumbanganTitle"',
    '<div class="modal-panel kp-panel kp-wide">\n            <div class="kp-head kp-head-slim">\n                <div class="min-w-0"><span class="eyebrow">Sumbangan</span><h3 id="sumbanganTitle"')

# ---------- 3) Jubin Kos Operasi (reka bentuk baharu)
rep('''            $('kosChecklist').innerHTML = arr(window.appState.kosChecklist).map(item => `
                <li class="flex items-center gap-4 p-4 rounded-2xl bg-ivory-50 border border-stone-200">
                    <span class="w-9 h-9 rounded-full bg-maroon-800 text-gold-400 grid place-items-center text-sm shrink-0"><i class="fa-solid fa-check"></i></span>
                    <span class="font-medium text-stone-800">${esc(item)}</span>
                </li>`).join('');''',
'''            const KOS_IC = ['fa-bowl-food', 'fa-book-open-reader', 'fa-house-chimney', 'fa-shirt', 'fa-seedling', 'fa-hand-holding-heart', 'fa-star'];
            $('kosChecklist').innerHTML = arr(window.appState.kosChecklist).map((item, i) => `
                <li class="kw-tile" style="--i:${i}"><span class="kw-ic"><i class="fa-solid ${KOS_IC[i % KOS_IC.length]}"></i></span><span class="kw-tt">${esc(item)}</span></li>`).join('');''')

# ---------- 4) Fungsi sedia ada: selamat tanpa seksyen
rep('''        window.setDonTab = function(tab) {
            ['kewangan', 'barangan'].forEach(t => {''', '''        window.setDonTab = function(tab) {
            if (!$('donTab-kewangan')) return;   // seksyen lama sudah dibuang (kini popup)
            ['kewangan', 'barangan'].forEach(t => {''')
rep('''            if (window.modalStack.includes('newsReader')) window.closeModal('newsReader');
            window.setDonTab(tab === 'barangan' ? 'barangan' : 'kewangan');
            $('kos-operasi').scrollIntoView({ behavior: 'smooth' });
            if (window.pcRoute) window.pcRoute.set(tab === 'barangan' ? '/sumbangan/peralatan-makanan' : '/sumbangan/kewangan');''',
'''            if (window.modalStack.includes('newsReader')) window.closeModal('newsReader');
            window.openModal('kewanganModal');''')

# ---------- 5) Penghala: /sumbangan & /sumbangan/kewangan = popup Kewangan
rep("'berita': '/berita', 'galeri': '/galeri', 'kos-operasi': '/sumbangan', 'hubungi': '/khidmat-pelanggan/hubungi' };",
    "'berita': '/berita', 'galeri': '/galeri', 'hubungi': '/khidmat-pelanggan/hubungi' };")
rep("    var ALIAS = { '/hubungi': '/khidmat-pelanggan/hubungi', '/khidmat-pelanggan': '/khidmat-pelanggan/hubungi' };",
    "    var ALIAS = { '/hubungi': '/khidmat-pelanggan/hubungi', '/khidmat-pelanggan': '/khidmat-pelanggan/hubungi', '/sumbangan': '/sumbangan/kewangan' };")
rep("lawatanModal: '/khidmat-pelanggan/borang-lawatan', pertanyaanModal: '/khidmat-pelanggan/borang-pertanyaan', sumbanganModal: '/sumbangan/peralatan-makanan' };",
    "lawatanModal: '/khidmat-pelanggan/borang-lawatan', pertanyaanModal: '/khidmat-pelanggan/borang-pertanyaan', sumbanganModal: '/sumbangan/peralatan-makanan', kewanganModal: '/sumbangan/kewangan' };")
rep("    var PARENT = { lawatanModal: '/', pertanyaanModal: '/', sumbanganModal: '/sumbangan' }, UNDER = { sumbanganModal: 'kos-operasi', lawatanModal: '', pertanyaanModal: '' };",
    "    var PARENT = { lawatanModal: '/', pertanyaanModal: '/', sumbanganModal: '/', kewanganModal: '/' }, UNDER = { sumbanganModal: '', kewanganModal: '', lawatanModal: '', pertanyaanModal: '' };")
rep("    var DON = { '/sumbangan/kewangan': 'kewangan' };", "    var DON = {};")
rep("            if (path === '/sumbangan/fpx') { if (initial) toSection('kos-operasi', false); else closeAll(); return window.openSumbangan && window.openSumbangan('fpx'); }",
    "            if (path === '/sumbangan/fpx') { if (!initial) closeAll(); return window.openSumbangan && window.openSumbangan('fpx'); }")
rep("if (!touched) toSection(P2S[p] || P2S[ALIAS[p]] || 'kos-operasi', false);", "if (!touched && (P2S[p] || P2S[ALIAS[p]])) toSection(P2S[p] || P2S[ALIAS[p]], false);")
rep("        if (MODAL[id] && (p === MODAL[id] || (id === 'sumbanganModal' && /^\\/sumbangan\\/./.test(p)))) set(before || PARENT[id] || '/mengenai-kami', true);",
    "        if (MODAL[id] && (p === MODAL[id] || (/^(sumbangan|kewangan)Modal$/.test(id) && /^\\/sumbangan(\\/.*)?$/.test(p)))) set(before || PARENT[id] || '/mengenai-kami', true);")
rep("    window.openModal = function (id) { if (MODAL[id] || id === 'newsReader' || id === 'terasModal') remember(); if (window.kpPrep) window.kpPrep(id);",
    "    window.openModal = function (id) { if (id === 'kewanganModal' && window.modalStack && window.modalStack.indexOf('sumbanganModal') >= 0) _close('sumbanganModal'); if (id === 'sumbanganModal' && window.modalStack && window.modalStack.indexOf('kewanganModal') >= 0) _close('kewanganModal');\n        if (MODAL[id] || id === 'newsReader' || id === 'terasModal') remember(); if (window.kpPrep) window.kpPrep(id);")

# ---------- 6) CSS: popup lebar, Kos Operasi baharu, susunan memanjang (desktop tanpa skrol)
CSS = r'''/* ===== Popup lebar Sumbangan (Kewangan & Peralatan/Makanan) ===== */
:root .kp-wide{max-width:1180px}
.modal.ios .modal-panel.kp-wide{will-change:transform,opacity}
.kp-head-slim{padding:18px 22px 14px}
.kw-grid{display:grid;gap:20px;padding:20px 22px 24px}
.kw-chip{display:inline-flex;align-items:center;gap:.5rem;padding:.4rem .9rem;border-radius:999px;background:linear-gradient(135deg,#fbf3df,#f4e3b5);color:#7a5a12;font-size:.72rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.kw-h{font-family:var(--font-head);font-weight:700;color:var(--maroon-dd);font-size:clamp(1.6rem,3vw,2.35rem);line-height:1.12;margin-top:12px;text-wrap:balance}
.kw-sub{margin-top:8px;font-weight:600;color:var(--maroon-d);font-size:.95rem}
.kw-tiles{margin-top:14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.kw-tile{position:relative;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:#fff;border:1px solid #f0e6d6;box-shadow:0 10px 24px -20px rgba(74,0,10,.45);overflow:hidden;opacity:0;transform:translateY(10px);animation:kwIn .6s var(--ease) forwards;animation-delay:calc(.12s + var(--i,0) * .07s)}
.kw-tile::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,#d4af37,#800000)}
.kw-tile:last-child:nth-child(odd){grid-column:1/-1}
.kw-ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;color:#fff;background:linear-gradient(135deg,#800000,#4a000a);box-shadow:inset 0 -3px 0 rgba(212,175,55,.75)}
.kw-tt{font-size:.88rem;font-weight:600;color:#3a2a2a;line-height:1.35}
.kw-hadis{position:relative;margin-top:14px;padding:14px 16px 14px 44px;border-radius:18px;background:linear-gradient(135deg,#fffaf0,#fbf1dc);border:1px dashed #e6cf8f}
.kw-hadis>i{position:absolute;left:16px;top:16px;color:#d4af37}
.kw-hadis blockquote{font-family:var(--font-head);font-style:italic;font-size:.9rem;color:#5a3a2a;line-height:1.55}
.kw-hadis figcaption{margin-top:4px;font-size:.72rem;font-weight:600;color:#b08d24;letter-spacing:.05em}
@keyframes kwIn{to{opacity:1;transform:none}}
.kw-saluran{position:relative;overflow:hidden;border-radius:26px;background:#2d0005;color:#fff;padding:22px 20px}
.kw-saluran-bg{position:absolute;inset:0;background:radial-gradient(circle at 100% 0,rgba(212,175,55,.22),transparent 45%),radial-gradient(rgba(255,255,255,.06) 1px,transparent 1px);background-size:auto,18px 18px;pointer-events:none}
.kw-saluran>*{position:relative}
.kw-sh{font-size:clamp(1.3rem,2.4vw,1.75rem);font-weight:700;margin-top:8px}
.kw-ss{color:#d6c6c0;font-size:.84rem;margin-top:4px}
.kw-pay{margin-top:16px;display:grid;gap:14px;align-items:start}
.kw-qr{background:#fff;border-radius:20px;padding:8px;width:100%;max-width:250px;margin:0 auto;box-shadow:0 18px 30px -20px rgba(0,0,0,.6)}
.kw-qr img{display:block;width:100%;aspect-ratio:1;object-fit:contain;border-radius:14px}
@media (min-width:640px){.kw-pay{grid-template-columns:minmax(0,220px) minmax(0,1fr)}.kw-qr{max-width:none}}
@media (min-width:1024px){
  .kw-grid{grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:24px;padding:22px 26px 26px;align-items:stretch}
  .kw-kos{display:flex;flex-direction:column;justify-content:center}
  .kw-saluran{padding:26px 24px;display:flex;flex-direction:column;justify-content:center}
  /* Peralatan / Makanan: memanjang (saluran di kiri, borang barangan 2 lajur di kanan) */
  #sumbanganModal .kp-body{grid-template-columns:minmax(0,.82fr) minmax(0,1.7fr);grid-template-areas:"sec barang" "fpx barang" "bank barang";align-items:start;column-gap:22px;row-gap:12px;padding:18px 24px 22px}
  #sumbanganModal .kp-body>.kp-sec{grid-area:sec}
  #sumbanganModal .kp-acc[data-acc="fpx"]{grid-area:fpx}
  #sumbanganModal .kp-acc[data-acc="bank"]{grid-area:bank}
  #sumbanganModal .kp-acc[data-acc="barang"]{grid-area:barang;align-self:stretch}
  #sumbanganModal .kp-acc .kp-reveal{grid-template-rows:1fr;opacity:1}
  #sumbanganModal .kp-acc-h{pointer-events:none;padding:12px 16px}
  #sumbanganModal .kp-acc-ch{display:none}
  #sumbanganModal .kp-acc-b{padding:2px 14px 14px;gap:10px}
  #sumbanganModal #accBank .kp-acc-b{grid-template-columns:120px minmax(0,1fr);align-items:center}
  #sumbanganModal .kp-qr{width:120px;padding:6px}
  #barangForm{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);grid-template-areas:"nama ket" "jenis ket" "jenis row" "jenis btn" "jenis foot";column-gap:18px;align-content:start}
  #barangForm>:nth-child(1){grid-area:nama} #barangForm>:nth-child(2){grid-area:jenis} #barangForm>:nth-child(3){grid-area:ket}
  #barangForm>:nth-child(4){grid-area:row} #barangForm>:nth-child(5){grid-area:btn} #barangForm>:nth-child(6){grid-area:foot}
  #barangForm .kp-row{grid-template-columns:1fr 1fr}
  #barangForm #sbItems{max-height:min(34vh,300px);overflow:auto;padding-right:4px;overscroll-behavior:contain}
  #barangForm textarea.kp-i{min-height:150px}
  .kp-wide .kp-title{font-size:1.6rem}
  .kp-wide .kp-sub{margin-top:2px}
}
@media (prefers-reduced-motion:reduce){.kw-tile{animation:none;opacity:1;transform:none}}
'''
rep('.kp-map{min-height:420px}', CSS + '.kp-map{min-height:420px}')
open(p, 'w', encoding='utf-8').write(s)
print('popup kewangan + susunan memanjang: siap')
