#!/usr/bin/env python3
"""
GENIUS DIGITAL - alat agen AI untuk mengurus https://geniusdigital.space
(produk + tetapan laman awam: logo, jenama, tagline, hubungan, semua teks).

Hanya guna pustaka standard Python 3.8+. Pillow adalah pilihan (untuk kecilkan imej besar).
Semua perubahan terus live di laman awam (masa nyata).

Kunci:  export GD_AGENT_KEY="gdk_..."   (Panel Admin -> API Agen)

Contoh:
  python3 gd_agent.py check
  python3 gd_agent.py products
  python3 gd_agent.py get qr-me-generator
  python3 gd_agent.py create --data '{"name":"Produk Baru","slug":"produk-baru","category":"Digital Tools","description":"...","status":"active"}'
  python3 gd_agent.py update produk-baru --data '{"status":"coming-soon","priceType":"fixed","price":49}'
  python3 gd_agent.py image produk-baru ./logo.png
  python3 gd_agent.py reorder slug-a slug-b slug-c
  python3 gd_agent.py delete produk-baru --yes
  python3 gd_agent.py site
  python3 gd_agent.py site-set --data '{"tagline":"Digital Innovation. Intelligent Systems."}'
  python3 gd_agent.py texts
  python3 gd_agent.py text-set hero.badge --ms "Teks baru" --en "New text"
  python3 gd_agent.py text-clear hero.badge
  python3 gd_agent.py logo ./logo.png
  python3 gd_agent.py schema
"""
import argparse
import base64
import io
import json
import os
import random
import re
import string
import sys
import time
import urllib.error
import urllib.request

VERSION = "1.0"
API_KEY = "AIzaSyA6jQBsL6OahJ2FcMBFf38ISoGQiTTYg2s"      # kunci web Firebase awam (bukan rahsia)
PROJECT = "genius-digital-40bc9"
EMAIL = os.environ.get("GD_AGENT_EMAIL", "agent@geniusdigital.space")
EMU = os.environ.get("GD_EMULATOR", "")                   # ujian setempat sahaja, cth. 127.0.0.1
AUTH_BASE = ("http://%s:9099/identitytoolkit.googleapis.com/v1" % EMU) if EMU else "https://identitytoolkit.googleapis.com/v1"
FS_BASE = ("http://%s:8080/v1" % EMU) if EMU else "https://firestore.googleapis.com/v1"
DOCS = "projects/%s/databases/(default)/documents" % PROJECT

STATUSES = ["active", "coming-soon", "free", "ended", "soldout", "hidden"]
PRICE_TYPES = ["free", "fixed", "special", "ended", "soldout"]
PRODUCT_KEYS = ["name", "slug", "category", "description", "thumbnailURL", "status", "productURL", "displayOrder",
                "price", "originalPrice", "priceType", "nameEn", "categoryEn", "descriptionEn",
                "nameAr", "categoryAr", "descriptionAr", "createdAt", "updatedAt"]
EDITABLE = [k for k in PRODUCT_KEYS if k not in ("slug", "createdAt", "updatedAt")]
SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
DATA_URL_RE = re.compile(r"^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$")
MAX_IMAGE_CHARS = 135000          # had rules 150000; beri ruang selamat
LANGS = ("ms", "en", "ar")

# Semua kunci teks laman awam (nilai = teks lalai BM). Teks ganti disimpan dalam genius_site/main.texts
# dengan "." ditukar kepada "_" (cth. hero.badge -> hero_badge), setiap satu {ms, en, ar}.
TEXT_KEYS = {
    "meta.title": "GENIUS DIGITAL — Digital Innovation. Intelligent Systems.",
    "meta.desc": "Genius Digital ialah syarikat teknologi digital yang membangunkan sistem, aplikasi web dan penyelesaian digital yang praktikal serta inovatif.",
    "ui.skip": "Terus ke kandungan",
    "ui.homeAria": "Genius Digital, kembali ke halaman utama",
    "ui.menuOpen": "Buka menu",
    "ui.menuClose": "Tutup menu",
    "ui.navMain": "Menu utama",
    "ui.language": "Pilih bahasa",
    "ui.footerNav": "Pautan hujung halaman",
    "ui.backTop": "Kembali ke atas",
    "theme.toDark": "Tukar ke mod gelap",
    "theme.toLight": "Tukar ke mod cerah",
    "nav.home": "Utama",
    "nav.about": "Tentang Kami",
    "nav.products": "Produk",
    "nav.contact": "Hubungi Kami",
    "hero.badge": "Portal Produk dan Sistem Digital Korporat",
    "hero.quote": "“Memacu Inovasi Digital Melalui Sistem Pintar, Kreatif dan Efisien.”",
    "hero.intro": "Genius Digital ialah sebuah syarikat yang membangunkan dan menawarkan pelbagai penyelesaian sistem digital untuk membantu individu, organisasi dan perniagaan mengurus tugasan dengan lebih mudah, sistematik dan efisien.",
    "hero.btnProducts": "Terokai Produk Kami",
    "hero.btnAbout": "Tentang Genius Digital",
    "hero.pointsAria": "Ciri utama",
    "hero.p1": "Berasaskan web",
    "hero.p2": "Mesra mudah alih",
    "hero.p3": "Sentiasa dipertingkatkan",
    "hero.chip1": "Sistem Pintar",
    "hero.chip2": "Awan Selamat",
    "hero.chip3": "Inovasi",
    "hero.tileQr": "Alatan Digital",
    "hero.tilePdf": "Produktiviti",
    "hero.efficiency": "Kecekapan",
    "about.eyebrow": "Tentang Kami",
    "about.title": "Tentang <span>Genius Digital</span>",
    "about.text": "Genius Digital merupakan sebuah syarikat teknologi digital yang memfokuskan pembangunan sistem, aplikasi web dan penyelesaian digital yang praktikal serta inovatif. Kami komited menghasilkan produk digital yang mesra pengguna, mudah diakses dan mampu meningkatkan kecekapan pengurusan serta produktiviti.",
    "about.p1.t": "Inovasi Digital",
    "about.p1.d": "Menterjemahkan idea kepada sistem digital yang kreatif dan relevan, serta sentiasa dipertingkatkan dari semasa ke semasa.",
    "about.p2.t": "Penyelesaian Pintar",
    "about.p2.d": "Penyelesaian pintar yang memudahkan tugasan harian dan menjadikan pengurusan lebih sistematik.",
    "about.p3.t": "Teknologi Berpaksikan Pengguna",
    "about.p3.d": "Teknologi yang dibina berdasarkan keperluan pengguna: mudah difahami dan boleh diakses pada mana-mana peranti.",
    "products.eyebrow": "Katalog Produk",
    "products.title": "Produk <span>Digital</span> Kami",
    "products.sub": "Terokai koleksi sistem dan alatan digital inovatif kami.",
    "status.live": "Tersedia",
    "status.free": "Percuma",
    "status.ended": "Tamat",
    "status.soldout": "Habis Stok",
    "status.soon": "Akan Datang",
    "btn.explore": "Terokai Produk",
    "thumb.alt": "Imej thumbnail {name}",
    "product.noName": "Tanpa Nama",
    "product.defaultCat": "Produk Digital",
    "state.err.title": "Produk tidak dapat dimuatkan",
    "state.err.permission": "Akses ke data ditolak. Pastikan Firestore Rules telah diterbitkan.",
    "state.err.generic": "Maaf, senarai produk tidak dapat dimuatkan buat masa ini. Sila semak sambungan internet dan cuba lagi.",
    "state.err.timeout": "Sambungan ke Firebase mengambil masa terlalu lama.",
    "state.retry": "Cuba Lagi",
    "state.empty.title": "Belum ada produk",
    "state.empty.text": "Produk digital Genius Digital akan dipaparkan di sini tidak lama lagi. Sila kembali semula nanti.",
    "modal.msg": "Produk Akan Datang.",
    "modal.close": "Tutup",
    "modal.ok": "Tutup",
    "contact.eyebrow": "Perhubungan",
    "contact.h2": "Hubungi Kami",
    "contact.soon": "Maklumat hubungan akan dikemas kini tidak lama lagi.",
    "install.btn": "Pasang Apps",
    "dl.opening": "Membuka produk…",
    "price.label": "Harga Istimewa",
    "price.was": "harga asal",
    "price.fixed": "Harga",
    "price.free": "Percuma",
    "price.ended": "Tamat",
    "price.soldout": "Habis Stok",
    "install.title": "Pasang Genius Digital",
    "install.ios": "Pada iPhone / iPad: tekan butang Kongsi di Safari, kemudian pilih “Tambah ke Skrin Utama”.",
    "contact.lead": "<strong>Genius Digital.</strong> Berminat dengan produk kami atau ingin bekerjasama? Hubungi kami melalui saluran di bawah.",
    "contact.email": "E-mel",
    "contact.whatsapp": "WhatsApp",
    "contact.social": "Media Sosial",
    "contact.phEmail": "Placeholder: tambah e-mel syarikat",
    "contact.phWhatsapp": "Placeholder: tambah nombor WhatsApp",
    "contact.phSocial": "(placeholder)",
    "ui.scroll": "Skrol",
    "ui.pager": "Navigasi bahagian",
    "sc.eyebrow": "Produk Pilihan",
    "sc.prev": "Produk sebelumnya",
    "sc.next": "Produk seterusnya",
    "sc.pick": "Pilih produk",
    "sc.all": "Lihat Semua Produk",
    "cat.all": "Semua",
    "cat.label": "Kategori",
    "footer.copy": "© 2026 Genius Digital. Hak Cipta Terpelihara.",
}


class GDError(Exception):
    pass


# ---------------------------------------------------------------- HTTP / auth
def http(method, url, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        try:
            err = json.loads(raw).get("error", {})
            msg = err.get("message", raw) if isinstance(err, dict) else str(err)
        except ValueError:
            msg = raw
        raise GDError("HTTP %s: %s" % (e.code, msg))
    except urllib.error.URLError as e:
        raise GDError("Rangkaian gagal: %s" % e.reason)


_token = None


def token():
    global _token
    if _token:
        return _token
    key = ARGS.agent_key or os.environ.get("GD_AGENT_KEY", "")
    if not key:
        raise GDError("Tiada kunci. Tetapkan GD_AGENT_KEY=\"gdk_...\" (Panel Admin -> API Agen) atau guna --key.")
    try:
        r = http("POST", "%s/accounts:signInWithPassword?key=%s" % (AUTH_BASE, API_KEY),
                 {"email": EMAIL, "password": key, "returnSecureToken": True})
    except GDError as e:
        if "INVALID" in str(e) or "PASSWORD" in str(e) or "EMAIL_NOT_FOUND" in str(e):
            raise GDError("Kunci salah atau telah diganti. Minta kunci terbaru daripada Panel Admin -> API Agen.")
        if "USER_DISABLED" in str(e):
            raise GDError("Akaun agen telah dinyahaktifkan oleh pemilik.")
        raise
    _token = r["idToken"]
    return _token


def denied(e):
    if "PERMISSION_DENIED" in str(e) or "403" in str(e):
        return GDError("Akses ditolak. Kemungkinan: akses agen dimatikan, kunci baru telah dijana, "
                       "atau data tidak lulus semakan (lihat 'schema'). Butiran: %s" % e)
    return e


# ---------------------------------------------------------------- Firestore value <-> Python
def enc(v):
    if v is None:
        return {"nullValue": None}
    if isinstance(v, bool):
        return {"booleanValue": v}
    if isinstance(v, int):
        return {"integerValue": str(v)}
    if isinstance(v, float):
        return {"doubleValue": v}
    if isinstance(v, str):
        return {"stringValue": v}
    if isinstance(v, (list, tuple)):
        return {"arrayValue": {"values": [enc(x) for x in v]}}
    if isinstance(v, dict):
        return {"mapValue": {"fields": {k: enc(x) for k, x in v.items()}}}
    raise GDError("Jenis nilai tidak disokong: %r" % (v,))


def dec(v):
    if "nullValue" in v:
        return None
    if "booleanValue" in v:
        return v["booleanValue"]
    if "integerValue" in v:
        return int(v["integerValue"])
    if "doubleValue" in v:
        return float(v["doubleValue"])
    if "stringValue" in v:
        return v["stringValue"]
    if "timestampValue" in v:
        return v["timestampValue"]
    if "arrayValue" in v:
        return [dec(x) for x in v["arrayValue"].get("values", [])]
    if "mapValue" in v:
        return {k: dec(x) for k, x in v["mapValue"].get("fields", {}).items()}
    return None


def fields_of(doc):
    return {k: dec(v) for k, v in doc.get("fields", {}).items()}


def fs_get(path):
    try:
        return http("GET", "%s/%s/%s" % (FS_BASE, DOCS, path), token=token())
    except GDError as e:
        if "404" in str(e) or "NOT_FOUND" in str(e):
            return None
        raise denied(e)


def commit(writes):
    try:
        return http("POST", "%s/%s:commit" % (FS_BASE, DOCS), {"writes": writes}, token=token())
    except GDError as e:
        raise denied(e)


def now_transform(*names):
    return [{"fieldPath": n, "setToServerValue": "REQUEST_TIME"} for n in names]


def log(action, target, detail=""):
    """Rekod aktiviti untuk pemilik (Panel Admin -> API Agen). Kegagalan log tidak menggagalkan tindakan."""
    if ARGS.no_log:
        return
    lid = "%d-%s" % (int(time.time() * 1000), "".join(random.choice(string.ascii_lowercase + string.digits) for _ in range(6)))
    try:
        commit([{"update": {"name": "%s/genius_agent_log/%s" % (DOCS, lid),
                            "fields": {"action": enc(action[:40]), "target": enc(str(target)[:160]), "detail": enc(str(detail)[:600])}},
                 "currentDocument": {"exists": False}, "updateTransforms": now_transform("at")}])
    except GDError as e:
        print("amaran: log aktiviti gagal: %s" % e, file=sys.stderr)


# ---------------------------------------------------------------- produk
def list_products():
    out, page = [], ""
    while True:
        url = "%s/%s/products?pageSize=300%s" % (FS_BASE, DOCS, ("&pageToken=" + page) if page else "")
        try:
            r = http("GET", url, token=token())
        except GDError as e:
            raise denied(e)
        for d in r.get("documents", []):
            f = fields_of(d)
            f["slug"] = d["name"].rsplit("/", 1)[1]
            out.append(f)
        page = r.get("nextPageToken", "")
        if not page:
            break
    out.sort(key=lambda p: (p.get("displayOrder", 0), p.get("name", "")))
    return out


def get_product(slug):
    d = fs_get("products/" + slug)
    if not d:
        raise GDError("Produk '%s' tidak wujud." % slug)
    f = fields_of(d)
    f["slug"] = slug
    return f


def short_img(v):
    if isinstance(v, str) and v.startswith("data:"):
        return "%s... (%d aksara)" % (v[:30], len(v))
    return v


def is_https(v):
    return isinstance(v, str) and re.match(r"^https://\S+$", v, re.I) is not None


def valid_image(v):
    return isinstance(v, str) and len(v) <= 150000 and (v == "" or v.lower().startswith("https://") or DATA_URL_RE.match(v) is not None)


def validate_product(p):
    errs = []
    extra = [k for k in p if k not in PRODUCT_KEYS]
    if extra:
        errs.append("medan tidak dibenarkan: %s (dibenarkan: %s)" % (", ".join(extra), ", ".join(EDITABLE)))

    def s(k, mx, req=False):
        v = p.get(k)
        if v is None and not req:
            return
        if not isinstance(v, str) or len(v) > mx or (req and not v.strip()):
            errs.append("%s mesti teks%s, maksimum %d aksara" % (k, " (wajib)" if req else "", mx))

    s("name", 120, True)
    s("category", 60, True)
    s("description", 1000)
    for k, mx in (("nameEn", 120), ("categoryEn", 60), ("descriptionEn", 1000), ("nameAr", 120), ("categoryAr", 60), ("descriptionAr", 1000)):
        s(k, mx)
    if not isinstance(p.get("slug"), str) or not SLUG_RE.match(p["slug"]) or len(p["slug"]) > 80:
        errs.append("slug mesti huruf kecil/nombor/sempang sahaja, cth. 'qr-me-generator' (maks 80)")
    if p.get("status") not in STATUSES:
        errs.append("status mesti salah satu: %s" % ", ".join(STATUSES))
    if not (p.get("productURL") == "" or (is_https(p.get("productURL")) and len(p["productURL"]) <= 2048)):
        errs.append("productURL mesti kosong atau bermula dengan https://")
    if not valid_image(p.get("thumbnailURL", "")):
        errs.append("thumbnailURL mesti kosong, https://..., atau data:image/(png|jpeg|webp);base64,... (<150000 aksara)")
    o = p.get("displayOrder")
    if isinstance(o, bool) or not isinstance(o, int) or not (0 <= o <= 100000):
        errs.append("displayOrder mesti integer 0 - 100000")
    for k in ("price", "originalPrice"):
        v = p.get(k)
        if v is not None and (isinstance(v, bool) or not isinstance(v, (int, float)) or not (0 <= v <= 1000000)):
            errs.append("%s mesti nombor 0 - 1000000 (RM)" % k)
    pt = p.get("priceType")
    if pt is not None and pt not in PRICE_TYPES:
        errs.append("priceType mesti salah satu: %s, atau null (tiada badge)" % ", ".join(PRICE_TYPES))
    if pt in ("fixed", "special") and not (isinstance(p.get("price"), (int, float)) and p["price"] > 0):
        errs.append("priceType '%s' perlukan price > 0" % pt)
    if pt == "special" and not (isinstance(p.get("originalPrice"), (int, float)) and isinstance(p.get("price"), (int, float)) and p["originalPrice"] > p["price"]):
        errs.append("priceType 'special' perlukan originalPrice lebih tinggi daripada price")
    if errs:
        raise GDError("Data produk tidak sah:\n - " + "\n - ".join(errs))


def normalize_price(p, touched):
    """Selaraskan medan harga ikut priceType. Pulangkan set medan yang perlu dipadam."""
    remove = set()
    pt = p.get("priceType")
    if pt in ("free", "ended", "soldout") or pt is None and "priceType" in touched:
        remove |= {"price", "originalPrice"}
    if pt == "fixed":
        remove.add("originalPrice")
    if pt is None and "priceType" in touched:
        remove.add("priceType")
    for k in ("price", "originalPrice", "priceType"):
        if k in p and p[k] is None:
            remove.add(k)
    for k in remove:
        p.pop(k, None)
    for k in ("price", "originalPrice"):
        if isinstance(p.get(k), float):
            p[k] = round(p[k], 2)
            if p[k].is_integer():
                p[k] = int(p[k])
    return remove


def product_fields(p):
    return {k: enc(v) for k, v in p.items() if k not in ("createdAt", "updatedAt")}


def cmd_products(a):
    rows = list_products()
    if a.full:
        for r in rows:
            r["thumbnailURL"] = short_img(r.get("thumbnailURL", ""))
        return rows
    return [{"slug": r["slug"], "name": r.get("name"), "status": r.get("status"), "displayOrder": r.get("displayOrder"),
             "category": r.get("category"), "priceType": r.get("priceType"), "price": r.get("price"),
             "originalPrice": r.get("originalPrice"), "productURL": r.get("productURL"),
             "hasImage": bool(r.get("thumbnailURL"))} for r in rows]


def cmd_get(a):
    p = get_product(a.slug)
    if not a.full:
        p["thumbnailURL"] = short_img(p.get("thumbnailURL", ""))
    return p


def read_data(a):
    if a.file:
        with open(a.file, encoding="utf-8") as fh:
            src = fh.read()
    elif a.data == "-":
        src = sys.stdin.read()
    else:
        src = a.data
    if not src:
        raise GDError("Beri data JSON dengan --data '{...}', --data - (stdin) atau --file fail.json")
    try:
        d = json.loads(src)
    except ValueError as e:
        raise GDError("JSON tidak sah: %s" % e)
    if not isinstance(d, dict):
        raise GDError("Data mesti objek JSON {...}")
    return d


def cmd_create(a):
    d = read_data(a)
    if "image" in d:
        d["thumbnailURL"] = image_value(d.pop("image"), square=True)
    if not d.get("slug") and d.get("name"):
        d["slug"] = slugify(d["name"])
    existing = list_products()
    if any(x["slug"] == d.get("slug") for x in existing):
        raise GDError("Slug '%s' sudah digunakan. Guna 'update' atau slug lain." % d.get("slug"))
    p = {"description": "", "thumbnailURL": "", "productURL": "", "status": "active",
         "nameEn": "", "categoryEn": "", "descriptionEn": "", "nameAr": "", "categoryAr": "", "descriptionAr": "",
         "displayOrder": max([x.get("displayOrder", 0) for x in existing] + [0]) + 1}
    p.update(d)
    normalize_price(p, set(d))
    validate_product(p)
    commit([{"update": {"name": "%s/products/%s" % (DOCS, p["slug"]), "fields": product_fields(p)},
             "currentDocument": {"exists": False}, "updateTransforms": now_transform("createdAt", "updatedAt")}])
    log("product.create", p["slug"], p.get("name", ""))
    return {"ok": True, "created": p["slug"], "url": "https://geniusdigital.space/products/" + p["slug"]}


def cmd_update(a):
    d = read_data(a)
    if "image" in d:
        d["thumbnailURL"] = image_value(d.pop("image"), square=True)
    for k in ("slug", "createdAt", "updatedAt"):
        if k in d and (k != "slug" or d[k] != a.slug):
            raise GDError("Medan '%s' tidak boleh diubah. Untuk tukar slug: cipta produk baru, kemudian padam yang lama." % k)
        d.pop(k, None)
    bad = [k for k in d if k not in EDITABLE]
    if bad:
        raise GDError("Medan tidak dibenarkan: %s. Dibenarkan: %s" % (", ".join(bad), ", ".join(EDITABLE)))
    cur = get_product(a.slug)
    merged = dict(cur)
    merged.update(d)
    removed = normalize_price(merged, set(d))
    validate_product(merged)
    mask = sorted(set(d) | removed)
    fields = {k: enc(merged[k]) for k in mask if k in merged}
    commit([{"update": {"name": "%s/products/%s" % (DOCS, a.slug), "fields": fields},
             "updateMask": {"fieldPaths": mask}, "currentDocument": {"exists": True},
             "updateTransforms": now_transform("updatedAt")}])
    log("product.update", a.slug, ", ".join(mask))
    return {"ok": True, "updated": a.slug, "fields": mask}


def cmd_delete(a):
    if not a.yes:
        raise GDError("Padam kekal. Ulang dengan --yes untuk sahkan.")
    p = get_product(a.slug)
    commit([{"delete": "%s/products/%s" % (DOCS, a.slug), "currentDocument": {"exists": True}}])
    log("product.delete", a.slug, p.get("name", ""))
    return {"ok": True, "deleted": a.slug}


def cmd_reorder(a):
    rows = list_products()
    slugs = [r["slug"] for r in rows]
    unknown = [s for s in a.slugs if s not in slugs]
    if unknown:
        raise GDError("Slug tidak wujud: %s" % ", ".join(unknown))
    order = list(dict.fromkeys(a.slugs)) + [s for s in slugs if s not in a.slugs]
    cur = {r["slug"]: r.get("displayOrder") for r in rows}
    changes = [(s, i + 1) for i, s in enumerate(order) if cur[s] != i + 1]
    for i in range(0, len(changes), 10):
        commit([{"update": {"name": "%s/products/%s" % (DOCS, s), "fields": {"displayOrder": enc(n)}},
                 "updateMask": {"fieldPaths": ["displayOrder"]}, "currentDocument": {"exists": True},
                 "updateTransforms": now_transform("updatedAt")} for s, n in changes[i:i + 10]])
    if changes:
        log("product.reorder", "%d produk" % len(changes), " > ".join(order)[:600])
    return {"ok": True, "order": order, "changed": len(changes)}


def cmd_image(a):
    val = "" if a.source in ("none", "") else image_value(a.source, square=True)
    get_product(a.slug)
    commit([{"update": {"name": "%s/products/%s" % (DOCS, a.slug), "fields": {"thumbnailURL": enc(val)}},
             "updateMask": {"fieldPaths": ["thumbnailURL"]}, "currentDocument": {"exists": True},
             "updateTransforms": now_transform("updatedAt")}])
    log("product.image", a.slug, "dibuang" if not val else ("%d aksara" % len(val)))
    return {"ok": True, "updated": a.slug, "thumbnailURL": short_img(val)}


def slugify(s):
    import unicodedata
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:80]


# ---------------------------------------------------------------- imej
def image_value(src, square=False):
    """https://... -> terus; data:image/... -> disemak; fail setempat -> data URL PNG/JPEG/WebP (dikecilkan jika Pillow ada)."""
    if not isinstance(src, str):
        raise GDError("Imej mesti laluan fail, https://... atau data URL.")
    if src.lower().startswith("https://"):
        if len(src) > 2048:
            raise GDError("URL imej terlalu panjang.")
        return src
    if src.startswith("data:"):
        if not DATA_URL_RE.match(src) or len(src) > MAX_IMAGE_CHARS:
            raise GDError("Data URL imej tidak sah atau melebihi %d aksara." % MAX_IMAGE_CHARS)
        return src
    if not os.path.isfile(src):
        raise GDError("Fail imej tidak dijumpai: %s" % src)
    with open(src, "rb") as fh:
        raw = fh.read()
    try:
        from PIL import Image  # pilihan
    except ImportError:
        Image = None
    if Image is not None:
        im = Image.open(io.BytesIO(raw))
        im.load()
        im = im.convert("RGBA")
        if square:   # potong tengah 1:1 (sama seperti panel admin)
            w, h = im.size
            m = min(w, h)
            im = im.crop(((w - m) // 2, (h - m) // 2, (w - m) // 2 + m, (h - m) // 2 + m))
        for size in (600, 540, 480, 420, 360, 300, 240):
            t = im.copy()
            t.thumbnail((size, size), Image.LANCZOS)
            for quant in (False, True):
                buf = io.BytesIO()
                (t.quantize(256, method=Image.FASTOCTREE) if quant else t).save(buf, "PNG", optimize=True)
                url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
                if len(url) <= MAX_IMAGE_CHARS:
                    return url
        raise GDError("Imej terlalu kompleks untuk dimuatkan. Guna imej lebih ringkas atau URL https://.")
    kind = "png" if raw[:8] == b"\x89PNG\r\n\x1a\n" else "jpeg" if raw[:3] == b"\xff\xd8\xff" else \
        "webp" if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP" else None
    if not kind:
        raise GDError("Format imej mesti PNG, JPEG atau WebP.")
    url = "data:image/%s;base64,%s" % (kind, base64.b64encode(raw).decode())
    if len(url) > MAX_IMAGE_CHARS:
        raise GDError("Imej %d KB terlalu besar (maks ~100 KB). Kecilkan dahulu (cth. 480x480 PNG), "
                      "pasang Pillow (pip install pillow) supaya skrip kecilkan sendiri, atau guna URL https://." % (len(raw) // 1024))
    return url


# ---------------------------------------------------------------- tetapan laman
SITE_KEYS = ["logoURL", "brandName", "tagline", "contact", "texts"]


def get_site():
    d = fs_get("genius_site/main")
    return fields_of(d) if d else {}


def validate_site(s):
    errs = []
    bad = [k for k in s if k not in SITE_KEYS + ["updatedAt"]]
    if bad:
        errs.append("medan tidak dibenarkan: %s (dibenarkan: %s)" % (", ".join(bad), ", ".join(SITE_KEYS)))
    if "brandName" in s and (not isinstance(s["brandName"], str) or len(s["brandName"]) > 60):
        errs.append("brandName mesti teks maks 60 aksara")
    if "tagline" in s and (not isinstance(s["tagline"], str) or len(s["tagline"]) > 120):
        errs.append("tagline mesti teks maks 120 aksara")
    if "logoURL" in s and not valid_image(s["logoURL"]):
        errs.append("logoURL mesti kosong, https://... atau data:image/(png|jpeg|webp);base64,...")
    c = s.get("contact", {})
    if not isinstance(c, dict):
        errs.append("contact mesti objek")
    else:
        if c.get("email") and not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", c["email"]):
            errs.append("contact.email tidak sah")
        if c.get("whatsapp") and not re.match(r"^\d{7,15}$", str(c["whatsapp"])):
            errs.append("contact.whatsapp mesti nombor dengan kod negara tanpa +, cth. 60123456789")
        for so in c.get("socials", []) or []:
            if not isinstance(so, dict) or not isinstance(so.get("label"), str) or not so.get("label"):
                errs.append("setiap contact.socials mesti {\"label\": \"Facebook\", \"url\": \"https://...\"}")
            elif so.get("url") and not is_https(so["url"]):
                errs.append("pautan %s mesti bermula dengan https://" % so["label"])
    t = s.get("texts", {})
    if not isinstance(t, dict):
        errs.append("texts mesti objek")
    else:
        for k, v in t.items():
            if not isinstance(v, dict) or any(lg not in LANGS or not isinstance(x, str) or len(x) > 600 for lg, x in v.items()):
                errs.append("texts.%s mesti {\"ms\": \"...\", \"en\": \"...\", \"ar\": \"...\"} (maks 600 aksara)" % k)
    if errs:
        raise GDError("Tetapan laman tidak sah:\n - " + "\n - ".join(errs))


def save_site(s, action, target, detail=""):
    s = {k: v for k, v in s.items() if k != "updatedAt"}
    validate_site(s)
    commit([{"update": {"name": "%s/genius_site/main" % DOCS, "fields": {k: enc(v) for k, v in s.items()}},
             "updateTransforms": now_transform("updatedAt")}])
    log(action, target, detail)


def cmd_site(a):
    s = get_site()
    if not a.full and "logoURL" in s:
        s["logoURL"] = short_img(s["logoURL"])
    return s


def cmd_site_set(a):
    d = read_data(a)
    if "logo" in d:
        d["logoURL"] = "" if d["logo"] in (None, "", "none") else image_value(d.pop("logo"))
        d.pop("logo", None)
    bad = [k for k in d if k not in SITE_KEYS]
    if bad:
        raise GDError("Medan tidak dibenarkan: %s. Dibenarkan: %s" % (", ".join(bad), ", ".join(SITE_KEYS)))
    s = get_site()
    for k, v in d.items():
        if k == "contact" and isinstance(v, dict):
            c = dict(s.get("contact") or {})
            for ck, cv in v.items():
                if cv is None:
                    c.pop(ck, None)
                else:
                    c[ck] = cv
            if isinstance(c.get("whatsapp"), str):
                c["whatsapp"] = re.sub(r"[\s+\-()]", "", c["whatsapp"])
            s["contact"] = c
        elif k == "texts" and isinstance(v, dict):
            t = dict(s.get("texts") or {})
            for tk, tv in v.items():
                tk = tk.replace(".", "_")
                if tv is None:
                    t.pop(tk, None)
                    continue
                cur = dict(t.get(tk) or {})
                for lg, x in tv.items():
                    if x is None or x == "":
                        cur.pop(lg, None)
                    else:
                        cur[lg] = x
                if cur:
                    t[tk] = cur
                else:
                    t.pop(tk, None)
            s["texts"] = t
        elif v is None:
            s.pop(k, None)
        else:
            s[k] = v
    save_site(s, "site.update", ", ".join(d.keys()), json.dumps({k: (short_img(v) if k == "logoURL" else v) for k, v in d.items()}, ensure_ascii=False)[:600])
    return {"ok": True, "updated": list(d.keys())}


def check_text_key(k):
    if k not in TEXT_KEYS:
        near = [x for x in TEXT_KEYS if k.split(".")[0] in x][:8]
        raise GDError("Kunci teks '%s' tidak wujud. Lihat 'texts'. %s" % (k, ("Mungkin: " + ", ".join(near)) if near else ""))


def cmd_texts(a):
    cur = get_site().get("texts", {}) or {}
    out = []
    for k, d in TEXT_KEYS.items():
        if a.filter and a.filter not in k:
            continue
        o = cur.get(k.replace(".", "_"))
        out.append({"key": k, "default_ms": d, "override": o or None})
    return out


def cmd_text_set(a):
    check_text_key(a.tkey)
    vals = {lg: getattr(a, lg) for lg in LANGS if getattr(a, lg) is not None}
    if not vals:
        raise GDError("Beri sekurang-kurangnya satu: --ms, --en atau --ar")
    s = get_site()
    t = dict(s.get("texts") or {})
    ek = a.tkey.replace(".", "_")
    cur = dict(t.get(ek) or {})
    for lg, x in vals.items():
        if x.strip():
            cur[lg] = x.strip()
        else:
            cur.pop(lg, None)
    if cur:
        t[ek] = cur
    else:
        t.pop(ek, None)
    s["texts"] = t
    save_site(s, "text.set", a.tkey, json.dumps(vals, ensure_ascii=False))
    return {"ok": True, "key": a.tkey, "value": cur}


def cmd_text_clear(a):
    check_text_key(a.tkey)
    s = get_site()
    t = dict(s.get("texts") or {})
    ek = a.tkey.replace(".", "_")
    if a.lang:
        cur = dict(t.get(ek) or {})
        cur.pop(a.lang, None)
        if cur:
            t[ek] = cur
        else:
            t.pop(ek, None)
    else:
        t.pop(ek, None)
    s["texts"] = t
    save_site(s, "text.clear", a.tkey, a.lang or "semua bahasa")
    return {"ok": True, "key": a.tkey, "reset": a.lang or "all", "default_ms": TEXT_KEYS[a.tkey]}


def cmd_logo(a):
    s = get_site()
    s["logoURL"] = "" if a.source in ("none", "") else image_value(a.source)
    save_site(s, "site.logo", "logoURL", "dibuang (logo asal)" if not s["logoURL"] else "%d aksara" % len(s["logoURL"]))
    return {"ok": True, "logoURL": short_img(s["logoURL"])}


def cmd_check(a):
    rows = list_products()
    s = get_site()
    return {"ok": True, "agent": EMAIL, "products": len(rows), "hidden": sum(1 for r in rows if r.get("status") == "hidden"),
            "brandName": s.get("brandName"), "site": "https://geniusdigital.space", "version": VERSION}


SCHEMA = {
    "product": {
        "slug": "ID dokumen; huruf kecil/nombor/sempang (cth. qr-me-generator). Tidak boleh diubah selepas dicipta.",
        "name": "wajib, maks 120", "category": "wajib, maks 60", "description": "maks 1000",
        "nameEn/categoryEn/descriptionEn": "terjemahan BI (pilihan, kosong = guna BM)",
        "nameAr/categoryAr/descriptionAr": "terjemahan Arab (pilihan)",
        "status": "active (Tersedia) | coming-soon (Akan Datang) | free (Percuma) | ended (Tamat) | soldout (Habis Stok) | hidden (tidak dipaparkan)",
        "productURL": "'' atau https://... (butang produk & /products/<slug> pergi ke sini)",
        "displayOrder": "integer 0-100000; kecil dahulu. Guna 'reorder' untuk susun",
        "priceType": "null (tiada badge) | free | fixed (perlu price) | special (perlu price + originalPrice lebih tinggi, dicoret) | ended | soldout",
        "price / originalPrice": "RM, nombor 0-1000000",
        "thumbnailURL": "'' | https://... | data:image/png;base64,... (<135000 aksara). Untuk fail, guna arahan 'image' atau medan \"image\": \"./fail.png\"",
    },
    "site (genius_site/main)": {
        "brandName": "maks 60 (kosong = Genius Digital)", "tagline": "maks 120",
        "logoURL": "PNG lutsinar disyorkan. Guna arahan 'logo ./fail.png' atau 'logo none'",
        "contact": {"email": "e-mel", "whatsapp": "60123456789 (tanpa +)",
                    "socials": [{"label": "Facebook | Instagram | TikTok | LinkedIn | YouTube | (apa-apa label)", "url": "https://..."}]},
        "texts": "ganti teks laman: {\"hero_badge\": {\"ms\": \"...\", \"en\": \"...\", \"ar\": \"...\"}}. Guna 'texts' untuk senarai kunci; [[teks]] dalam about.title / products.title = warna gradient",
    },
    "notes": [
        "Semua perubahan terus live dan dipaparkan serta-merta (masa nyata).",
        "Teks kosong / dibuang = kembali kepada teks lalai.",
        "Susun atur, reka bentuk dan kod laman tidak boleh diubah melalui API (perlu pembangun).",
        "Jangan dedahkan GD_AGENT_KEY. Pemilik boleh matikan akses atau jana kunci baru bila-bila masa.",
    ],
}


def main():
    global ARGS
    ap = argparse.ArgumentParser(prog="gd_agent.py", description="GENIUS DIGITAL - alat agen AI (produk + laman awam).",
                                 formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__.split("Contoh:", 1)[1])
    ap.add_argument("--key", dest="agent_key", help="kunci agen (lalai: env GD_AGENT_KEY)")
    ap.add_argument("--no-log", action="store_true", help="jangan rekod aktiviti")
    sp = ap.add_subparsers(dest="cmd")

    def add(name, fn, help_):
        p = sp.add_parser(name, help=help_)
        p.set_defaults(fn=fn)
        return p

    def data_args(p):
        p.add_argument("--data", help="JSON, atau '-' untuk stdin")
        p.add_argument("--file", help="fail JSON")

    add("check", cmd_check, "uji kunci & akses")
    add("products", cmd_products, "senarai produk (termasuk hidden)").add_argument("--full", action="store_true")
    p = add("get", cmd_get, "butiran satu produk")
    p.add_argument("slug")
    p.add_argument("--full", action="store_true", help="papar data imej penuh")
    data_args(add("create", cmd_create, "tambah produk"))
    p = add("update", cmd_update, "edit produk (hanya medan yang diberi; null = padam harga)")
    p.add_argument("slug")
    data_args(p)
    p = add("delete", cmd_delete, "padam produk")
    p.add_argument("slug")
    p.add_argument("--yes", action="store_true")
    add("reorder", cmd_reorder, "susun produk: slug pertama dipapar dahulu").add_argument("slugs", nargs="+")
    p = add("image", cmd_image, "tukar gambar produk (fail / https:// / none)")
    p.add_argument("slug")
    p.add_argument("source")
    add("site", cmd_site, "tetapan laman semasa").add_argument("--full", action="store_true")
    data_args(add("site-set", cmd_site_set, "ubah tetapan laman (brandName, tagline, contact, texts, logo)"))
    add("texts", cmd_texts, "senarai semua kunci teks laman + teks semasa").add_argument("--filter")
    p = add("text-set", cmd_text_set, "ganti satu teks laman")
    p.add_argument("tkey", metavar="key", help="kunci teks, cth. hero.badge")
    for lg in LANGS:
        p.add_argument("--" + lg)
    p = add("text-clear", cmd_text_clear, "kembalikan teks kepada lalai")
    p.add_argument("tkey", metavar="key", help="kunci teks, cth. hero.badge")
    p.add_argument("--lang", choices=LANGS)
    add("logo", cmd_logo, "tukar logo (fail / https:// / none)").add_argument("source")
    add("schema", lambda a: SCHEMA, "format data & peraturan")

    ARGS = ap.parse_args()
    if not ARGS.cmd:
        ap.print_help()
        return 0
    try:
        out = ARGS.fn(ARGS)
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return 0
    except GDError as e:
        print(json.dumps({"ok": False, "error": str(e)}, ensure_ascii=False, indent=2))
        return 1


ARGS = None
if __name__ == "__main__":
    sys.exit(main())
