import html, base64, os, sys
SITE=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
QA=sys.argv[1]; OUT=sys.argv[2]; NOTE=sys.argv[3] if len(sys.argv)>3 else ''
files=[('index','index.html','Laman awam · satu fail lengkap (HTML + CSS + JS + sambungan Firebase), salin semua sekali gus'),
 ('il','index-interactivelink.html','Laman awam KHAS subdomain interactivelink · salinan berasingan (index.html kekal untuk permatacamar.org)'),
 ('admin','admin.html','Panel admin · satu fail lengkap (HTML + CSS + JS + sambungan Firebase), salin semua sekali gus'),
 ('tk','terima-kasih.html','Laman ucapan terima kasih (tersembunyi) · untuk redirect payment gateway'),
 ('rtdb','database.rules.json','VERSI LAMA, RUJUKAN SAHAJA · JANGAN TAMPAL: rules yang hidup di Firebase lebih lengkap (ada sistem borang dan Akademik)'),
 ('fs','firestore.rules','Rules Firestore · tampal di Firebase Console → Firestore → Rules (ada blok ASET, jangan buang)'),
 ('sb1','hosting/public/borang.html','Sistem borang 1 · Borang Pengambilan Baharu (awam) · permatacamar.org/borang'),
 ('sb2','hosting/public/panel-pentadbir.html','Sistem borang 2 · Panel Pentadbir · permatacamar.org/panel-pentadbir'),
 ('sb3','hosting/public/dashboard-penghuni.html','Sistem borang 3 · Dashboard Penghuni · permatacamar.org/dashboard-penghuni'),
 ('sb4','hosting/public/dashboard-penghuni/borang-penghuni-lama.html','Sistem borang 4 · Borang Khas Penghuni Lama · jangan edar kepada awam'),
 ('il1','interactivelink/BorangCamarBaru.html','INTERACTIVELINK · ganti kod di permatacamar.interactivelink.site/BorangCamarBaru · database permata-camar yang sama'),
 ('il2','interactivelink/PanelPentadbir.html','INTERACTIVELINK · ganti kod di permatacamar.interactivelink.site/PanelPentadbir · database permata-camar yang sama'),
 ('sbr','sistem-borang/rules-permata-camar.templat.txt','Rules sistem borang · SUDAH di-Publish, rujukan sahaja (EMEL1/EMEL2 = emel pentadbir)')]
def img(n): return 'data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(QA,n),'rb').read()).decode()
tabs=['<button role="tab" id="t-pv" aria-selected="true" data-p="pv">Pratonton</button>']
panels=[]
shots=[x for x in [('infaq-jumaat.jpg','Poster Sedekah Jumaat 2x2'),('infaq-jumaat-1920.jpg','Banner Sedekah Jumaat 1920x1080'),('tahun-baru-2027-laman.jpg','Banner Tahun Baru 2027 di website (gambar ustaz)'),('tahun-baru-2027.jpg','Poster Selamat Tahun Baru 2027 · 1:1 (2160×2160)'),('tahun-baru-2027-1920.jpg','Banner Selamat Tahun Baru 2027 · 1920×1080'),('sb-borang.jpg','Sistem borang · Borang Pengambilan Baharu (/borang)'),('sb-panel.jpg','Sistem borang · Panel Pentadbir (/panel-pentadbir), data contoh'),('sb-dashboard.jpg','Sistem borang · Dashboard Penghuni (/dashboard-penghuni), data contoh'),('sb-borang-lama.jpg','Sistem borang · Borang Khas Penghuni Lama (butang dalam dashboard)'),('sb-login.jpg','Sistem borang · Log masuk Dashboard Penghuni'),('banner-laman-1920.jpg','Banner Laman · 1920×1080 (gambar dron + logo + khat Jawi)'),('thumb-google-16x9.jpg','Thumbnail Google / kongsi pautan · 1200×675'),('thumb-google-1x1.jpg','Thumbnail Google · 1:1 (1200×1200)'),('poster-fpx-aktif.jpg','Poster FPX KINI AKTIF · 1:1 (2160×2160, QR FPX + logo FPX)'),('poster-jumaat.jpg','Poster Salam Jumaat · 1:1 (QR laman web + DuitNow)'),('poster-jumaat-1920.jpg','Poster Salam Jumaat · 1920×1080'),('poster-jumaat-tiktok.jpg','Poster Salam Jumaat · TikTok 1080×1920'),('poster-fpx.jpg','Poster FPX · 1:1 (1080×1080)'),('poster-fpx-1920.jpg','Banner FPX · 1920×1080'),('index.jpg','Laman awam · desktop'),('index-m.jpg','Laman awam · telefon'),('kewangan.jpg','Popup Sumbangan Kewangan'),('sumbangan.jpg','Popup Sumbangan Makanan / Peralatan'),('lawatan.jpg','Popup Borang Lawatan'),('kalendar.jpg','Kalendar Melayu · waktu Pahang'),('terima-kasih.jpg','Laman Terima Kasih (tersembunyi)'),('admin.jpg','Panel admin')] if os.path.exists(os.path.join(QA,x[0]))]
# Butang muat turun: poster = PNG resolusi penuh dalam storan artifact (tools/buku/assets.json), lain = gambar dalam buku
import json
AS=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'assets.json'),encoding='utf-8')) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'assets.json')) else {}
DLI='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>'
def dlbtn(f,c):
    a=AS.get(f)
    if a: return f'<button class="dl" data-src="{html.escape(a["url"])}" data-name="{html.escape(a["name"])}">{DLI}<span>Muat turun PNG · {html.escape(a["size"])}</span></button>'
    return f'<button class="dl" data-name="PermataCamar-{html.escape(f)}">{DLI}<span>Muat turun gambar</span></button>'
pv='<section class="panel" id="p-pv"><div class="note">'+NOTE+'</div><div class="shots">'+''.join(
 f'<figure class="{ "phone" if "-m" in f else "" }"><img src="{img(f)}" alt="{c}"><figcaption>{c}</figcaption>{dlbtn(f,c)}</figure>' for f,c in shots)+'</div></section>'
panels.append(pv)
links=[('Borang Pengambilan Baharu (awam)','https://permatacamar.org/borang'),('Panel Pentadbir (sistem borang)','https://permatacamar.org/panel-pentadbir'),('Dashboard Penghuni','https://permatacamar.org/dashboard-penghuni'),('Borang Khas Penghuni Lama (jangan edar kepada awam)','https://permatacamar.org/dashboard-penghuni/borang-penghuni-lama'),('Laman Ucapan Terima Kasih (tersembunyi · untuk payment gateway FPX)','https://permatacamar.org/terima-kasih'),('Laman awam','https://permatacamar.org'),('Panel admin','https://permatacamar.org/admin'),
 ('Laman awam (www)','https://www.permatacamar.org'),('Panel admin (www)','https://www.permatacamar.org/admin'),
 ('Mengenai Kami','https://permatacamar.org/mengenai-kami'),('Bidang Teras','https://permatacamar.org/bidang-teras'),('Alumni','https://permatacamar.org/alumni'),('Berita','https://permatacamar.org/berita'),('Galeri','https://permatacamar.org/galeri'),('Sumbangan Kewangan (popup)','https://permatacamar.org/sumbangan/kewangan'),('Sumbangan FPX (popup)','https://permatacamar.org/sumbangan/fpx'),('Sumbangan Makanan / Peralatan (popup)','https://permatacamar.org/sumbangan/peralatan-makanan'),('Borang Lawatan','https://permatacamar.org/khidmat-pelanggan/borang-lawatan'),('Borang Pertanyaan','https://permatacamar.org/khidmat-pelanggan/borang-pertanyaan'),('Hubungi','https://permatacamar.org/khidmat-pelanggan/hubungi'),('Borang Kemasukan','https://permatacamar.org/borang')]
tabs.append('<button role="tab" id="t-link" aria-selected="false" data-p="link">Link</button>')
panels.append('<section class="panel" id="p-link" hidden><div class="links">'+''.join(
 f'<div class="lk"><div class="lk-t"><b>{n}</b><a href="{u}" target="_blank" rel="noopener">{u}</a></div>'
 f'<div class="lk-b"><a class="open" href="{u}" target="_blank" rel="noopener">Buka</a><button class="copy" data-t="{u}">Salin link</button></div></div>' for n,u in links)+
 '</div><p class="sub">Link sementara (sudah boleh diguna sekarang): <a href="https://permata-camar.web.app" target="_blank" rel="noopener">permata-camar.web.app</a> · <a href="https://permata-camar.web.app/admin" target="_blank" rel="noopener">permata-camar.web.app/admin</a></p></section>')
for k,f,d in files:
    src=open(os.path.join(SITE,f),encoding='utf-8').read()
    tabs.append(f'<button role="tab" id="t-{k}" aria-selected="false" data-p="{k}">{html.escape(os.path.basename(f))}{' (interactivelink)' if f.startswith('interactivelink/') else ''}</button>')
    panels.append(f'<section class="panel" id="p-{k}" hidden><div class="bar"><div><b>{html.escape(f)}</b><span>{d} · {len(src.encode()):,} bait · {src.count(chr(10))+1:,} baris</span></div>'
      f'<button class="copy" data-c="c-{k}">Salin kod</button></div><pre id="c-{k}" tabindex="0">{html.escape(src)}</pre></section>')
tpl=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'book_tpl.html'),encoding='utf-8').read()
open(OUT,'w',encoding='utf-8').write(tpl.replace('%%TABS%%',''.join(tabs)).replace('%%PANELS%%',''.join(panels)))
print(OUT, os.path.getsize(OUT))
