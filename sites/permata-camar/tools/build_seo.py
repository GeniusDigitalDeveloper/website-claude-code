#!/usr/bin/env python3
"""Jana halaman statik untuk Google (SEO) daripada hosting/public/index.html + data awam laman (baca sahaja).

Hasil (dalam hosting/public/):
- berita.html            -> https://permatacamar.org/berita        (senarai berita, canonical sendiri)
- berita/<id>.html       -> https://permatacamar.org/berita/<id>   (setiap berita: tajuk, ringkasan, gambar, JSON-LD NewsArticle)
- galeri.html            -> https://permatacamar.org/galeri        (gambar galeri + kapsyen)
- spa.html               -> sasaran rewrite untuk laluan lain (canonical ditetapkan oleh JS ikut laluan)
- index.html             -> laman utama, ditambah senarai pautan berita & gambar galeri (pratapis untuk robot)
- sitemap.xml            -> semua alamat di atas

Kandungan pratapis diletak di dalam bekas yang sama (#newsList, #sequentialGalleryFeed) yang akan
ditulis semula oleh JavaScript sebaik data masa nyata tiba, jadi pengunjung melihat laman yang sama seperti biasa.
Guna: python3 -I tools/build_seo.py <appData.json>   (dijalankan oleh tools/deploy.sh)"""
import os, re, sys, json, html, datetime, glob, base64, hashlib, urllib.request

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(root, 'hosting', 'public')
SITE = 'https://permatacamar.org'
ORG = 'Kompleks Anak Yatim Permata Camar'
BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis']

data = json.load(open(sys.argv[-1], encoding='utf-8')) or {}
# Cap jari kandungan berita/galeri: automasi (GitHub Actions) deploy semula hanya bila ia berubah.
SIG = hashlib.sha256(json.dumps({k: data.get(k) for k in ('newsCards', 'galeriCamar', 'terasGalleries', 'terasTitles')}, sort_keys=True, ensure_ascii=False).encode('utf-8')).hexdigest()
if '--sig' in sys.argv:
    print(SIG); sys.exit(0)
base = open(os.path.join(PUB, 'index.html'), encoding='utf-8').read()
if 'id="pcSeoNews"' in base:
    sys.exit('index.html sudah diproses: salin semula daripada sumber dahulu (tools/deploy.sh).')

def arr(v):
    if isinstance(v, list): return [x for x in v if x]
    if isinstance(v, dict): return [x for x in v.values() if x]
    return []

def esc(s): return html.escape(str(s or ''), quote=True)

def text(s):
    s = re.sub(r'<br\s*/?>', ' ', str(s or ''), flags=re.I)
    s = re.sub(r'<[^>]+>', '', s)
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()

DB = 'https://permata-camar-default-rtdb.asia-southeast1.firebasedatabase.app'
_media = {}

def media_file(ref):
    """Gambar yang admin simpan dalam pangkalan data (pcm:<id> atau data:) -> fail awam /m/<sha>.<ext>.
    Baca sahaja (GET); tiada tulisan ke pangkalan data."""
    if ref in _media: return _media[ref]
    out = ''
    try:
        d = ref
        if ref.startswith('pcm:'):
            mid = ref[4:]
            if re.match(r'^[\w-]+$', mid):
                with urllib.request.urlopen(DB + '/media/' + mid + '.json', timeout=60) as r:
                    d = json.loads(r.read().decode('utf-8')) or ''
        m = re.match(r'^data:image/(jpeg|jpg|png|webp);base64,(.+)$', str(d), re.S)
        if m:
            raw = base64.b64decode(m.group(2))
            ext = {'jpeg': 'jpg'}.get(m.group(1), m.group(1))
            name = hashlib.sha256(raw).hexdigest()[:20] + '.' + ext
            fp = os.path.join(PUB, 'm', name)
            if not os.path.exists(fp):
                os.makedirs(os.path.dirname(fp), exist_ok=True)
                open(fp, 'wb').write(raw)
            out = SITE + '/m/' + name
    except Exception as e:
        print('Amaran: gambar %s tidak dapat dimuat (%s)' % (ref[:40], e), file=sys.stderr)
    _media[ref] = out
    return out

def img(u):
    u = str(u or '').strip()
    if u.startswith('pcm:') or u.startswith('data:'): return media_file(u)
    if not re.match(r'^https?://', u): return ''
    return re.sub(r'^https://permata-camar\.web\.app/', SITE + '/', u)

def fdate(d):
    try:
        y, m, dd = [int(x) for x in str(d)[:10].split('-')]
        return '%d %s %d' % (dd, BULAN[m - 1], y)
    except Exception:
        return ''

def clip(s, n):
    s = text(s)
    return s if len(s) <= n else s[:n - 1].rsplit(' ', 1)[0] + '…'

# ---------- berita ----------
news = []
for n in arr(data.get('newsCards')):
    if not isinstance(n, dict) or not n.get('title') or not re.match(r'^[\w-]+$', str(n.get('id', ''))): continue
    paras = [text(p) for p in arr(n.get('bodyRich'))] or [text(p) for p in str(n.get('body') or '').split('\n')]
    paras = [p for p in paras if p]
    photos = [p for p in arr(n.get('photos')) if isinstance(p, dict)]
    hdr = next((p for p in photos if str(p.get('id')) == str(n.get('headerId'))), None) or next((p for p in photos if p.get('show')), None) or (photos[0] if photos else None)
    image = img(hdr.get('url')) if hdr else img(n.get('image'))
    news.append({'id': str(n['id']), 'title': text(n['title']), 'tag': text(n.get('tag')), 'date': str(n.get('date') or '')[:10],
                 'paras': paras, 'image': image, 'desc': clip(' '.join(paras) or n.get('desc'), 158)})
news.sort(key=lambda x: (x['date'], x['id']), reverse=True)

# ---------- galeri ----------
titles = data.get('terasTitles') or []
gallery = []
for p in arr(data.get('galeriCamar')):   # Galeri Camar dahulu (tab lalai)
    u = img(p.get('url')) if isinstance(p, dict) else ''
    if u: gallery.append({'url': u, 'cap': text(p.get('caption')) or 'Galeri Permata Camar', 'album': 'Galeri Camar'})
for i, g in enumerate(data.get('terasGalleries') or []):
    for p in arr(g):
        u = img(p.get('url')) if isinstance(p, dict) else ''
        if u:
            t = text(titles[i]) if i < len(titles) and titles[i] else ''
            gallery.append({'url': u, 'cap': text(p.get('caption')) or t or 'Galeri Permata Camar', 'album': t})

# ---------- kepingan HTML ----------
ROW = 'display:flex;gap:16px;align-items:baseline;padding:14px 20px;border-bottom:1px solid #f1ece4;color:#2d0005;text-decoration:none'
def news_rows():
    if not news: return ''
    return ''.join('<a href="/berita/%s" style="%s"><span style="width:78px;flex:none;font-size:12px;color:#8a6d1f">%s</span><span style="font-weight:600">%s</span></a>'
                   % (esc(n['id']), ROW, esc(fdate(n['date'])), esc(n['title'])) for n in news)

def article(n):
    pic = '<img src="%s" alt="%s" style="width:100%%;max-height:420px;object-fit:cover;border-radius:14px;margin:0 0 14px" loading="lazy">' % (esc(n['image']), esc(n['title'])) if n['image'] else ''
    body = ''.join('<p style="margin:0 0 12px;line-height:1.75;color:#3b2a2a">%s</p>' % esc(p) for p in n['paras'])
    return ('<article style="padding:22px 22px 10px;border-bottom:2px solid #efe2cc">'
            '<p style="margin:0;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#8a6d1f">%s<time datetime="%s">%s</time></p>'
            '<h1 style="margin:6px 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:#4a000a">%s</h1>%s%s</article>'
            % ((esc(n['tag']) + ' · ') if n['tag'] else '', esc(n['date']), esc(fdate(n['date'])), esc(n['title']), pic, body))

def gallery_html():
    return ''.join('<figure style="margin:0"><img src="%s" alt="%s" loading="lazy" style="width:100%%;aspect-ratio:1;object-fit:cover;border-radius:14px"><figcaption style="font-size:12px;margin-top:6px;color:#57534e">%s</figcaption></figure>'
                   % (esc(g['url']), esc(g['cap']), esc(g['cap'])) for g in gallery)

def rep(s, old, new):
    assert s.count(old) == 1, (old[:80], s.count(old))
    return s.replace(old, new)

NEWS_EMPTY = '<div id="newsList" class="news-scroll thin-scroll" aria-live="polite"></div>'
GAL_EMPTY = '<div id="sequentialGalleryFeed" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4"></div>'

def fill(s, top=''):
    s = rep(s, NEWS_EMPTY, NEWS_EMPTY.replace('></div>', '><div id="pcSeoNews">' + top + news_rows() + '</div></div>'))
    return rep(s, GAL_EMPTY, GAL_EMPTY.replace('></div>', '>' + gallery_html() + '</div>'))

def meta(s, url, title, desc, image=None, otype='website', ld=None):
    t, d = esc(title), esc(desc)
    if url != SITE + '/':
        # Nod WebPage (gambar utama laman utama) hanya untuk laman utama; halaman lain guna gambar sendiri
        s = re.sub(r'\{"@type": "WebPage", "@id": "https://permatacamar\.org/#webpage".*?"image": \[[^\]]*\]\}, ', '', s, count=1)
    s = re.sub(r'<title>.*?</title>', '<title>%s</title>' % t, s, count=1, flags=re.S)
    s = re.sub(r'(<meta name="description" content=")[^"]*', r'\g<1>' + d.replace('\\', '\\\\'), s, count=1)
    for k in ('og:title', 'twitter:title'):
        s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*' % k, r'\g<1>' + t.replace('\\', '\\\\'), s, count=1)
    for k in ('og:description', 'twitter:description'):
        s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*' % k, r'\g<1>' + d.replace('\\', '\\\\'), s, count=1)
    s = rep(s, '<link rel="canonical" href="https://permatacamar.org/">', '<link rel="canonical" href="%s">' % esc(url))
    s = rep(s, '<meta property="og:url" content="https://permatacamar.org/">', '<meta property="og:url" content="%s">' % esc(url))
    s = rep(s, '<meta property="og:type" content="website">', '<meta property="og:type" content="%s">' % otype)
    if image:
        s = re.sub(r'(<link rel="image_src" href=")[^"]*', r'\g<1>' + esc(image), s, count=1)
        for k in ('og:image', 'og:image:secure_url', 'twitter:image'):
            s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*' % re.escape(k), r'\g<1>' + esc(image), s, count=1)
        s = re.sub(r'\s*<meta property="og:image:(?:type|width|height)" content="[^"]*">', '', s)
        dims = ''
        try:
            from PIL import Image
            lp = os.path.join(PUB, image[len(SITE) + 1:]) if image.startswith(SITE + '/') else ''
            if lp and os.path.isfile(lp):
                w, h = Image.open(lp).size
                dims = '\n    <meta property="og:image:type" content="image/jpeg">\n    <meta property="og:image:width" content="%d">\n    <meta property="og:image:height" content="%d">' % (w, h)
        except Exception:
            pass
        s = re.sub(r'(<meta property="og:image:secure_url" content="[^"]*">)', lambda m: m.group(1) + dims, s, count=1)
        s = re.sub(r'(<meta property="og:image:alt" content=")[^"]*', r'\g<1>' + t.replace('\\', '\\\\'), s, count=1)
    if ld:
        s = s.replace('</head>', '    <script type="application/ld+json">%s</script>\n</head>' % json.dumps(ld, ensure_ascii=False).replace('</', '<\\/'), 1)
    return s

def write(rel, s):
    p = os.path.join(PUB, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)

PUBLISHER = {'@type': 'Organization', 'name': ORG, 'url': SITE + '/', 'logo': {'@type': 'ImageObject', 'url': SITE + '/logo-camar.png'}}

# 1) setiap berita
for f in glob.glob(os.path.join(PUB, 'berita', '*.html')): os.remove(f)
for n in news:
    url = SITE + '/berita/' + n['id']
    ld = {'@context': 'https://schema.org', '@type': 'NewsArticle', 'headline': n['title'][:110], 'description': n['desc'],
          'datePublished': n['date'], 'dateModified': n['date'], 'mainEntityOfPage': url, 'inLanguage': 'ms',
          'author': {'@type': 'Organization', 'name': ORG, 'url': SITE + '/'}, 'publisher': PUBLISHER}
    if n['image']: ld['image'] = [n['image']]
    write('berita/%s.html' % n['id'], fill(meta(base, url, '%s | Permata Camar' % n['title'], n['desc'], n['image'], 'article', ld), article(n)))

# 2) senarai berita
desc_b = 'Berita dan hebahan rasmi Kompleks Anak Yatim Permata Camar, Kuantan: aktiviti, lawatan, program dan pencapaian anak-anak.'
ld_b = {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': 'Berita & Hebahan Rasmi', 'url': SITE + '/berita', 'inLanguage': 'ms',
        'mainEntity': {'@type': 'ItemList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': SITE + '/berita/' + n['id'], 'name': n['title']} for i, n in enumerate(news)]}}
write('berita.html', fill(meta(base, SITE + '/berita', 'Berita & Hebahan Rasmi | %s' % ORG, desc_b, news[0]['image'] if news and news[0]['image'] else None, ld=ld_b)))

# 3) galeri
desc_g = 'Galeri gambar aktiviti anak-anak Kompleks Anak Yatim Permata Camar: tarbiyah, pendidikan, kemahiran, komuniti dan rekreasi.'
ld_g = {'@context': 'https://schema.org', '@type': 'ImageGallery', 'name': 'Galeri Permata Camar', 'url': SITE + '/galeri', 'inLanguage': 'ms',
        'image': [{'@type': 'ImageObject', 'contentUrl': g['url'], 'caption': g['cap']} for g in gallery]}
write('galeri.html', fill(meta(base, SITE + '/galeri', 'Galeri Gambar | %s' % ORG, desc_g, gallery[0]['url'] if gallery else None, ld=ld_g)))

# 4) laluan lain (rewrite): tiada canonical statik; JS tetapkan ikut laluan
spa = rep(fill(base), '<link rel="canonical" href="https://permatacamar.org/">',
          '<script>(function(){var p=(location.pathname.replace(/\\/+$/,"")||"/"),ok=/^\\/(berita(\\/[\\w-]+)?|galeri)$/.test(p),l=document.createElement("link");'
          'l.rel="canonical";l.href="https://permatacamar.org"+(ok?p:"/");document.head.appendChild(l);'
          'var u=document.querySelector(\'meta[property="og:url"]\');if(u)u.setAttribute("content",l.href);})();</script>')
spa = re.sub(r'\{"@type": "WebPage", "@id": "https://permatacamar\.org/#webpage".*?"image": \[[^\]]*\]\}, ', '', spa, count=1)
write('spa.html', spa)

# 4b) berita yang belum dijana (ditambah selepas deploy terakhir): /berita/** -> berita-baru.html
#     Arahan ustaz: link berita JANGAN papar thumbnail laman web; jika tiada gambar berita, biar tiada gambar.
nb = re.sub(r'\s*<meta (?:property|name)="(?:og:image[^"]*|twitter:image)" content="[^"]*">', '', spa)
nb = re.sub(r'\s*<link rel="image_src"[^>]*>', '', nb)
nb = re.sub(r'<title>.*?</title>', '<title>Berita | %s</title>' % ORG, nb, count=1, flags=re.S)
nb = re.sub(r'\s*<link rel="(?:icon|apple-touch-icon)"[^>]*>', '', nb)   # WhatsApp guna ikon sebagai ganti gambar: buang
nb = re.sub(r'\s*"logo":\s*"[^"]*",?', '', nb)
for k in ('og:title', 'twitter:title'):
    nb = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*' % k, r'\g<1>Berita | Permata Camar', nb, count=1)
nb = nb.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">', 1)
nb = nb.replace('<meta name="twitter:card" content="summary_large_image">', '<meta name="twitter:card" content="summary">', 1)
assert 'og:image' not in nb and 'twitter:image' not in nb and 'image_src' not in nb
write('berita-baru.html', nb)

# 5) laman utama: pautan berita + galeri untuk robot
write('index.html', fill(base))

# 6) sitemap
today = datetime.date.today().isoformat()
def u(loc, mod, freq, pri): return '  <url><loc>%s</loc><lastmod>%s</lastmod><changefreq>%s</changefreq><priority>%s</priority></url>' % (loc, mod or today, freq, pri)
latest = news[0]['date'] if news else today
rows = [u(SITE + '/', today, 'weekly', '1.0'), u(SITE + '/berita', latest, 'daily', '0.9'), u(SITE + '/galeri', today, 'weekly', '0.7')]
rows += [u(SITE + '/berita/' + n['id'], n['date'], 'monthly', '0.8') for n in news]
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s\n</urlset>\n' % '\n'.join(rows))
print('SEO: %d berita, %d gambar galeri, sitemap %d alamat' % (len(news), len(gallery), len(rows)))

# 7) Peta gambar untuk laman awam (kelajuan iPad/telefon): /media-map.json
#    - pcm:<id> -> /m/<sha>.jpg (fail CDN, bukan data URL besar dalam JavaScript)
#    - gambar luar yang terlalu besar (cth. QR 6250x6250 / 10 MB) -> salinan kecil /m/x-<sha>.<ext>
#    Laman membaca peta ini sebelum memaparkan gambar; rujukan yang tiada dalam peta guna cara lama.
IMG_EXT = re.compile(r'^https?://[^\s"<>]+\.(?:png|jpe?g|webp|gif)(?:\?[^\s"<>]*)?$', re.I)
OWN = re.compile(r'^https?://(?:www\.)?(?:permatacamar\.org|permata-camar\.web\.app|permata-camar\.firebaseapp\.com)/', re.I)
MAX_SIDE = 1600

def small_copy(url):
    """Salinan kecil gambar luar. Tanpa Pillow (cth. CI), guna fail yang sudah ada dalam git sahaja."""
    key = hashlib.sha256(url.encode('utf-8')).hexdigest()[:16]
    have = glob.glob(os.path.join(PUB, 'm', 'x-' + key + '.*'))
    if have: return '/m/' + os.path.basename(have[0])
    try:
        from PIL import Image
        import io
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (permatacamar build)'})
        with urllib.request.urlopen(req, timeout=90) as r: raw = r.read(40 * 1024 * 1024)
        im = Image.open(io.BytesIO(raw)); im.load()
        if max(im.size) <= MAX_SIDE and len(raw) <= 400 * 1024: return ''   # sudah kecil: biar
        alpha = im.mode in ('RGBA', 'LA', 'P')
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        buf = io.BytesIO()
        if alpha:
            im = im.convert('RGBA'); im.save(buf, 'PNG', optimize=True); ext = 'png'
        else:
            im.convert('RGB').save(buf, 'JPEG', quality=86, optimize=True, progressive=True); ext = 'jpg'
        name = 'x-%s.%s' % (key, ext)
        os.makedirs(os.path.join(PUB, 'm'), exist_ok=True)
        open(os.path.join(PUB, 'm', name), 'wb').write(buf.getvalue())
        print('Gambar luar dikecilkan: %s (%d KB -> %d KB)' % (url[:70], len(raw) // 1024, len(buf.getvalue()) // 1024))
        return '/m/' + name
    except Exception as e:
        print('Amaran: gambar luar %s tidak dikecilkan (%s)' % (url[:70], e), file=sys.stderr)
        return ''

media_map = {}
def scan(v):
    if isinstance(v, str):
        if v.startswith('pcm:') and v not in media_map:
            f = media_file(v)
            if f: media_map[v] = f.replace(SITE, '', 1)
        elif IMG_EXT.match(v) and not OWN.match(v) and v not in media_map:
            f = small_copy(v)
            if f: media_map[v] = f
    elif isinstance(v, list):
        for x in v: scan(x)
    elif isinstance(v, dict):
        for x in v.values(): scan(x)
scan(data)
write('media-map.json', json.dumps(media_map, ensure_ascii=False, sort_keys=True))
print('Peta gambar: %d rujukan' % len(media_map))
write('seo-sig.txt', SIG + '\n')
