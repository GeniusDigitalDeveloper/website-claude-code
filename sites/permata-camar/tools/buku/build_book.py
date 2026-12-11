import html, base64, os, sys
SITE=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
QA=sys.argv[1]; OUT=sys.argv[2]; NOTE=sys.argv[3] if len(sys.argv)>3 else ''
files=[('index','index.html','Laman awam · satu fail lengkap (HTML + CSS + JS + sambungan Firebase), salin semua sekali gus'),
 ('il','index-interactivelink.html','Laman awam KHAS subdomain interactivelink · salinan berasingan (index.html kekal untuk permatacamar.org)'),
 ('admin','admin.html','Panel admin · satu fail lengkap (HTML + CSS + JS + sambungan Firebase), salin semua sekali gus'),
 ('tk','terima-kasih.html','Laman ucapan terima kasih (tersembunyi) · untuk redirect payment gateway'),
 ('rtdb','database.rules.json','Rules Realtime Database · tampal di Firebase Console → Realtime Database → Rules'),
 ('fs','firestore.rules','Rules Firestore · tampal di Firebase Console → Firestore → Rules (ada blok ASET, jangan buang)')]
def img(n): return 'data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(QA,n),'rb').read()).decode()
tabs=['<button role="tab" id="t-pv" aria-selected="true" data-p="pv">Pratonton</button>']
panels=[]
shots=[x for x in [('poster-fpx-aktif.jpg','Poster FPX KINI AKTIF · 1:1 (2160×2160, QR FPX + logo FPX)'),('poster-jumaat.jpg','Poster Salam Jumaat · 1:1 (QR laman web + DuitNow)'),('poster-jumaat-1920.jpg','Poster Salam Jumaat · 1920×1080'),('poster-jumaat-tiktok.jpg','Poster Salam Jumaat · TikTok 1080×1920'),('poster-fpx.jpg','Poster FPX · 1:1 (1080×1080)'),('poster-fpx-1920.jpg','Banner FPX · 1920×1080'),('index.jpg','Laman awam · desktop'),('index-m.jpg','Laman awam · telefon'),('kewangan.jpg','Popup Sumbangan Kewangan'),('sumbangan.jpg','Popup Sumbangan Makanan / Peralatan'),('lawatan.jpg','Popup Borang Lawatan'),('kalendar.jpg','Kalendar Melayu · waktu Pahang'),('terima-kasih.jpg','Laman Terima Kasih (tersembunyi)'),('admin.jpg','Panel admin')] if os.path.exists(os.path.join(QA,x[0]))]
pv='<section class="panel" id="p-pv"><div class="note">'+NOTE+'</div><div class="shots">'+''.join(
 f'<figure class="{ "phone" if "-m" in f else "" }"><img src="{img(f)}" alt="{c}"><figcaption>{c}</figcaption></figure>' for f,c in shots)+'</div></section>'
panels.append(pv)
links=[('Laman Ucapan Terima Kasih (tersembunyi · untuk payment gateway FPX)','https://permatacamar.org/terima-kasih'),('Laman awam','https://permatacamar.org'),('Panel admin','https://permatacamar.org/admin'),
 ('Laman awam (www)','https://www.permatacamar.org'),('Panel admin (www)','https://www.permatacamar.org/admin'),
 ('Mengenai Kami','https://permatacamar.org/mengenai-kami'),('Bidang Teras','https://permatacamar.org/bidang-teras'),('Alumni','https://permatacamar.org/alumni'),('Berita','https://permatacamar.org/berita'),('Galeri','https://permatacamar.org/galeri'),('Sumbangan Kewangan (popup)','https://permatacamar.org/sumbangan/kewangan'),('Sumbangan FPX (popup)','https://permatacamar.org/sumbangan/fpx'),('Sumbangan Makanan / Peralatan (popup)','https://permatacamar.org/sumbangan/peralatan-makanan'),('Borang Lawatan','https://permatacamar.org/khidmat-pelanggan/borang-lawatan'),('Borang Pertanyaan','https://permatacamar.org/khidmat-pelanggan/borang-pertanyaan'),('Hubungi','https://permatacamar.org/khidmat-pelanggan/hubungi'),('Borang Kemasukan','https://permatacamar.org/borang')]
tabs.append('<button role="tab" id="t-link" aria-selected="false" data-p="link">Link</button>')
panels.append('<section class="panel" id="p-link" hidden><div class="links">'+''.join(
 f'<div class="lk"><div class="lk-t"><b>{n}</b><a href="{u}" target="_blank" rel="noopener">{u}</a></div>'
 f'<div class="lk-b"><a class="open" href="{u}" target="_blank" rel="noopener">Buka</a><button class="copy" data-t="{u}">Salin link</button></div></div>' for n,u in links)+
 '</div><p class="sub">Link sementara (sudah boleh diguna sekarang): <a href="https://permata-camar.web.app" target="_blank" rel="noopener">permata-camar.web.app</a> · <a href="https://permata-camar.web.app/admin" target="_blank" rel="noopener">permata-camar.web.app/admin</a></p></section>')
for k,f,d in files:
    src=open(os.path.join(SITE,f),encoding='utf-8').read()
    tabs.append(f'<button role="tab" id="t-{k}" aria-selected="false" data-p="{k}">{html.escape(f)}</button>')
    panels.append(f'<section class="panel" id="p-{k}" hidden><div class="bar"><div><b>{html.escape(f)}</b><span>{d} · {len(src.encode()):,} bait · {src.count(chr(10))+1:,} baris</span></div>'
      f'<button class="copy" data-c="c-{k}">Salin kod</button></div><pre id="c-{k}" tabindex="0">{html.escape(src)}</pre></section>')
tpl=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'book_tpl.html'),encoding='utf-8').read()
open(OUT,'w',encoding='utf-8').write(tpl.replace('%%TABS%%',''.join(tabs)).replace('%%PANELS%%',''.join(panels)))
print(OUT, os.path.getsize(OUT))
