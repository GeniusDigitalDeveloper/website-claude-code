"""Bina buku preview (paparan web) Dewan Permata Camar: 4 bahagian.
Guna: python3 tools/buku_web.py <out_dir> <awam_desktop.png> <awam_mobile.png> <awam_full.png> <admin_login> <admin_dash> '<nota kemas kini>' '<masa>'
"""
import sys, os, html, json
from PIL import Image

out, a_d, a_m, a_f, ad_l, ad_d, nota, masa = sys.argv[1:9]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(out, exist_ok=True)

def jpg(src, name, w):
    im = Image.open(src).convert('RGB')
    if im.width > w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(os.path.join(out, name), 'JPEG', quality=80, optimize=True)

jpg(a_d, 'awam-desktop.jpg', 1440)
jpg(a_m, 'awam-mobile.jpg', 750)
jpg(a_f, 'awam-penuh.jpg', 720)
jpg(ad_l, 'admin-login.jpg', 1280)
jpg(ad_d, 'admin-dash.jpg', 1440)
jpg(os.path.join(root, 'public', 'assets', 'og-dewancamar.jpg'), 'thumbnail.jpg', 1200)

rtdb = open(os.path.join(root, 'database.rules.json'), encoding='utf-8').read()
fs = open(os.path.join(root, 'firestore.rules'), encoding='utf-8').read()

links = [
    ('Laman Awam', 'https', 'https://dewancamar.com/', 'Aktif', 'Laman utama untuk orang ramai'),
    ('Panel Admin', 'https', 'https://dewancamar.com/admin.html', 'Aktif', 'Log masuk pentadbir'),
    ('Laman Awam', 'www', 'https://www.dewancamar.com/', 'Aktif', 'Dibawa terus ke dewancamar.com'),
    ('Panel Admin', 'www', 'https://www.dewancamar.com/admin.html', 'Aktif', 'Dibawa terus ke dewancamar.com/admin.html'),
]
e = html.escape
cards = ''.join(f'''<article class="lk">
  <div class="lk-h"><span class="tag">{e(k)}</span><span class="ok"><i></i>{e(st)}</span></div>
  <h3>{e(t)}</h3>
  <p class="url"><code>{e(u)}</code></p>
  <p class="note">{e(n)}</p>
  <div class="act"><button type="button" class="b b2" data-copy="{e(u)}">Salin</button><a class="b b1" href="{e(u)}" target="_blank" rel="noopener">Buka</a></div>
</article>''' for t, k, u, st, n in links)

page = f'''<!DOCTYPE html>
<html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Buku Preview Dewan Permata Camar</title>
<meta name="claude:search" content="Buku preview untuk laman web Dewan Permata Camar. Empat bahagian: pautan langsung dengan butang salin dan buka, pratonton laman awam index.html, pratonton panel admin admin.html, dan rules Firebase. Tema lilac lembut dengan tipografi serif korporat.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,500;0,600;1,500&family=Lato:wght@400;700;900&display=swap" rel="stylesheet">
<style>
:root{{color-scheme:light dark;--bg:light-dark(#f7f3fd,#15101f);--card:light-dark(#fff,#1f1830);--tint:light-dark(#efe7fb,#2a2140);--line:light-dark(#e2d8f3,#392d55);--ink:light-dark(#1f1535,#f1ecfb);--ink2:light-dark(#43386a,#cfc4e8);--navy:light-dark(#3b1f80,#d9c9ff);--acc:light-dark(#5a32b4,#b79cff);--btn:light-dark(#3b1f80,#6a45c9);--ok:light-dark(#0f7a3a,#5fd58f)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Lato,system-ui,sans-serif;overflow-x:clip}}
html{{scroll-padding-top:72px;scroll-behavior:smooth}}
@media (prefers-reduced-motion:reduce){{html{{scroll-behavior:auto}}}}
.w{{width:min(1200px,calc(100% - 32px));margin-inline:auto}}
header{{background:var(--btn);color:#fff;padding:44px 0 36px}}
header h1{{font:600 clamp(2rem,5vw,3.2rem)/1.05 "EB Garamond",serif;margin:0}}
header p{{margin:10px 0 0;color:#e9e0ff;max-width:70ch}}
.upd{{display:inline-flex;gap:8px;flex-wrap:wrap;margin-top:18px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:10px 14px;font-size:.92rem;color:#fff}}
.upd b{{font-weight:900}}
nav{{position:sticky;top:0;z-index:5;background:var(--card);border-bottom:1px solid var(--line)}}
nav .w{{display:flex;gap:4px;overflow-x:auto}}
nav a{{flex:none;padding:15px 14px;color:var(--ink2);text-decoration:none;font-weight:700;font-size:.95rem;border-bottom:3px solid transparent}}
nav a:hover,nav a:focus-visible{{color:var(--navy);border-color:var(--acc);outline:none}}
section{{padding:48px 0;border-bottom:1px solid var(--line)}}
section:nth-child(even){{background:var(--card)}}
h2{{font:600 clamp(1.7rem,3.6vw,2.4rem)/1.1 "EB Garamond",serif;color:var(--navy);margin:0}}
h2 small{{display:block;font:900 .8rem/1 Lato,sans-serif;color:var(--acc);margin-bottom:10px}}
.lead{{color:var(--ink2);margin:10px 0 26px;max-width:70ch}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:16px}}
.lk{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;display:flex;flex-direction:column;gap:6px}}
.lk-h{{display:flex;justify-content:space-between;align-items:center;gap:8px}}
.tag{{font-size:.78rem;font-weight:900;background:var(--tint);color:var(--navy);padding:3px 10px;border-radius:99px}}
.ok{{display:inline-flex;align-items:center;gap:6px;font-size:.85rem;font-weight:900;color:var(--ok)}}
.ok i{{width:8px;height:8px;border-radius:50%;background:currentColor}}
.lk h3{{font:600 1.35rem/1.2 "EB Garamond",serif;margin:6px 0 0;color:var(--navy)}}
.url{{margin:0}}.url code{{font:700 .95rem/1.4 Lato,sans-serif;color:var(--ink);overflow-wrap:anywhere}}
.note{{margin:0;color:var(--ink2);font-size:.92rem;flex:1}}
.act{{display:flex;gap:10px;margin-top:10px}}
.b{{flex:1;min-height:44px;display:inline-grid;place-items:center;border-radius:8px;font:900 .9rem Lato,sans-serif;text-decoration:none;cursor:pointer;border:1px solid var(--btn)}}
.b1{{background:var(--btn);color:#fff}}.b2{{background:var(--card);color:var(--navy)}}
.b:focus-visible{{outline:3px solid var(--acc);outline-offset:2px}}
.b.done{{background:var(--ok);border-color:var(--ok);color:#fff}}
.pv{{display:grid;grid-template-columns:minmax(0,2.4fr) minmax(0,1fr);gap:18px;align-items:start}}
@media(max-width:760px){{.pv{{grid-template-columns:1fr}}}}
figure{{margin:0;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}}
figure img{{display:block;width:100%;height:auto}}
figcaption{{padding:10px 14px;font-size:.88rem;color:var(--ink2);border-top:1px solid var(--line)}}
.full{{max-height:640px;overflow-y:auto}}
.facts{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px;margin:18px 0}}
.fact{{background:var(--tint);border-radius:10px;padding:14px 16px}}
.fact b{{display:block;color:var(--navy);font-size:.95rem}}.fact span{{color:var(--ink2);font-size:.9rem}}
.two{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:18px}}
.rl{{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}}
.rl-h{{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}}
.rl-h h3{{margin:0;font:600 1.3rem "EB Garamond",serif;color:var(--navy)}}
.rl-h .b{{flex:none;padding:0 18px}}
pre{{margin:0;padding:16px;max-height:520px;overflow:auto;font:13px/1.55 ui-monospace,Menlo,Consolas,monospace;background:light-dark(#faf7ff,#120d1c);color:var(--ink)}}
.warn{{margin-top:18px;padding:14px 16px;border-left:4px solid var(--acc);background:var(--tint);border-radius:0 10px 10px 0;color:var(--ink2)}}
footer{{padding:28px 0;color:var(--ink2);font-size:.88rem}}
</style></head><body>
<header><div class="w">
<h1>Buku Preview · Dewan Permata Camar</h1>
<p>Semua pautan live, pratonton laman awam dan panel admin, serta rules Firebase dalam satu tempat.</p>
<div class="upd"><b>Kemas kini terakhir:</b> <span>{e(masa)} (waktu Malaysia)</span> <span>· {e(nota)}</span></div>
</div></header>
<nav aria-label="Bahagian buku"><div class="w"><a href="#pautan">1. Pautan</a><a href="#index-html">2. index.html</a><a href="#admin-html">3. admin.html</a><a href="#rules">4. Rules</a></div></nav>
<main>
<section id="pautan"><div class="w">
<h2><small>Bahagian 1</small>Empat pautan live</h2>
<p class="lead">Tekan <b>Salin</b> untuk salin pautan, atau <b>Buka</b> untuk terus ke laman. Pautan www dibawa automatik ke dewancamar.com.</p>
<div class="grid">{cards}</div>
</div></section>
<section id="index-html"><div class="w">
<h2><small>Bahagian 2</small>Laman awam · index.html</h2>
<p class="lead">Rupa sebenar laman awam di dewancamar.com selepas kemas kini terakhir.</p>
<div class="pv">
<figure><img src="awam-desktop.jpg" alt="Laman awam Dewan Permata Camar pada skrin komputer" width="1440" height="900"><figcaption>Komputer (1440px)</figcaption></figure>
<figure><img src="awam-mobile.jpg" alt="Laman awam Dewan Permata Camar pada telefon" width="750" height="1624"><figcaption>Telefon (375px)</figcaption></figure>
</div>
<div class="facts">
<div class="fact"><b>Hero baru</b><span>Banner penuh lebar, gambar bertukar secara pudar dan zoom perlahan, Nadwah di kanan</span></div>
<div class="fact"><b>Akses pantas</b><span>5 jubin perkhidmatan terapung di bawah banner</span></div>
<div class="fact"><b>Logo PCM</b><span>Logo bulat baru di header, footer, ikon tab dan carian Google</span></div>
<div class="fact"><b>Alamat bersih</b><span>dewancamar.com/galeri, /faq, /tempah-sekarang (tanpa #)</span></div>
<div class="fact"><b>Animasi</b><span>Bar kemajuan skrol, tajuk meluncur, kad muncul satu-satu, banner parallax, bahagian menyala bila diklik</span></div>
<div class="fact"><b>Ujian</b><span>0 ralat JS · tiada scroll mendatar pada 375 / 768 / 1440px</span></div>
<div class="fact"><b>Thumbnail share</b><span>Foto dron dewan (grading hangat) keluar bila link dikongsi di WhatsApp / Facebook</span></div>
<div class="fact"><b>Data</b><span>Teks, pakej, galeri, komen dan kalendar dibaca terus dari Firebase</span></div>
</div>
<figure class="full"><img src="thumbnail.jpg" alt="Thumbnail share dewancamar.com: foto dron Dewan Permata Camar" width="1200" height="630" loading="lazy"><figcaption>Thumbnail bila link dikongsi (1200×630)</figcaption></figure>
<figure class="full"><img src="awam-penuh.jpg" alt="Keseluruhan laman awam dari atas hingga footer" loading="lazy"><figcaption>Keseluruhan halaman (skrol dalam kotak ini)</figcaption></figure>
</div></section>
<section id="admin-html"><div class="w">
<h2><small>Bahagian 3</small>Panel admin · admin.html</h2>
<p class="lead">Log masuk dengan akaun pentadbir Firebase. Semua perubahan disimpan ke Firebase dan terus muncul di laman awam.</p>
<div class="two">
<figure><img src="admin-login.jpg" alt="Skrin log masuk panel pentadbir" width="1280" height="800" loading="lazy"><figcaption>Skrin log masuk (live di dewancamar.com/admin.html)</figcaption></figure>
<figure><img src="admin-dash.jpg" alt="Panel pentadbir, Dashboard dan Tempahan" width="1440" height="900" loading="lazy"><figcaption>Dalam panel: Dashboard &amp; Tempahan (diuji dengan akaun ujian, data salinan)</figcaption></figure>
</div>
<div class="facts">
<div class="fact"><b>Rupa baru</b><span>Log masuk dua lajur dengan foto dewan, sidebar penuh tinggi dengan logo PCM, tajuk tab di bar atas</span></div>
<div class="fact"><b>9 tab</b><span>Dashboard, Kunci Tarikh &amp; Slot, Teks &amp; Hubungi, Semua Teks, Fasiliti, Pakej, FAQ, Media, Komen</span></div>
<div class="fact"><b>Ujian</b><span>Log masuk, 9 tab, simpan teks dan kunci/buka slot lulus · tiada scroll mendatar pada 375 / 768 / 1440px</span></div>
<div class="fact"><b>Carian Google</b><span>sitemap.xml dan robots.txt aktif; admin.html disekat daripada carian</span></div>
</div>
</div></section>
<section id="rules"><div class="w">
<h2><small>Bahagian 4</small>Rules Firebase</h2>
<p class="lead">Rules sedia ada, sama seperti yang live dalam projek dewan-camar. Tiada apa diubah atau ditimpa.</p>
<div class="two">
<div class="rl"><div class="rl-h"><h3>Realtime Database</h3><button type="button" class="b b2" data-copy-el="r1">Salin</button></div><pre id="r1">{e(rtdb)}</pre></div>
<div class="rl"><div class="rl-h"><h3>Firestore</h3><button type="button" class="b b2" data-copy-el="r2">Salin</button></div><pre id="r2">{e(fs)}</pre></div>
</div>
<p class="warn">Deploy hanya guna <b>--only hosting</b>. Rules dan database tidak disentuh.</p>
</div></section>
</main>
<footer><div class="w">Buku preview ini dikemas kini setiap kali laman berubah.</div></footer>
<script>{{
const copy = async (t, btn) => {{
  let ok = false;
  try {{ await navigator.clipboard.writeText(t); ok = true; }} catch (_) {{
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); try {{ ok = document.execCommand('copy'); }} catch (_) {{}} ta.remove();
  }}
  const old = btn.textContent; btn.textContent = ok ? 'Disalin' : 'Gagal, salin manual'; btn.classList.toggle('done', ok);
  setTimeout(() => {{ btn.textContent = old; btn.classList.remove('done'); }}, 1800);
}};
document.addEventListener('click', ev => {{
  const b = ev.target.closest('[data-copy],[data-copy-el]'); if (!b) return;
  const t = b.dataset.copy ?? document.getElementById(b.dataset.copyEl).textContent;
  copy(t, b);
}});
}}</script>
</body></html>'''
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
print('ok', out)
