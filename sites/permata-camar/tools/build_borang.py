#!/usr/bin/env python3
"""Sistem Borang Permata Camar: jana 4 halaman daripada fail ASAL (lampiran PDF ustaz, sistem-borang/asal/, cap SHA-256 disahkan).

Reka bentuk, medan dan nama data TIDAK diubah. Yang ditukar hanyalah:
  - GANTI_... -> firebaseConfig projek permata-camar (diambil daripada admin.html)
  - ikon tab + noindex (kecuali borang awam)
  - panel & dashboard: sesi log masuk bernama tersendiri, supaya log keluar di situ tidak melog keluar /admin
  - /borang: selagi rules permata_camar belum di-Publish, buka borang lama (pautan dalam admin) supaya permohonan tidak hilang
  - dashboard: hanya emel pentadbir (nod permata_camar/akses dalam rules); satu butang "Borang Penghuni Lama" (selepas log masuk sahaja)
"""
import hashlib, os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASAL, PUB = os.path.join(root, 'sistem-borang', 'asal'), os.path.join(root, 'hosting', 'public')
SHA = {'1-borang-pengambilan-baharu.html': '00bbd10efccb665f345232ab5835dfdf3ae1dd8dcaf1e78695ecff4d4b351d23',
       '2-borang-khas-penghuni-lama.html': 'ee66cc6a9fc43c35ce036018987ae4c3b115249f583d3b81bb3c9d3914be0cc4',
       '3-panel-pentadbir.html': '0bafe9d010384ca54b0f2b4ade1cc585cfbc55b0782e8a69b629edd13253fe6a',
       '4-dashboard-penghuni.html': 'c6fa549a49b7712c339b392e7cfb739a4f60c068bb106b74e6349d34598f9ff0'}
KE = {'1-borang-pengambilan-baharu.html': 'borang.html', '2-borang-khas-penghuni-lama.html': 'dashboard-penghuni/borang-penghuni-lama.html',
      '3-panel-pentadbir.html': 'panel-pentadbir.html', '4-dashboard-penghuni.html': 'dashboard-penghuni.html'}
IL = os.path.join(root, 'interactivelink')   # hanya halaman yang memang ada di interactivelink
KE_IL = {'1-borang-pengambilan-baharu.html': 'BorangCamarBaru.html', '3-panel-pentadbir.html': 'PanelPentadbir.html'}
admin = open(os.path.join(root, 'admin.html'), encoding='utf-8').read()
blok = re.search(r'const firebaseConfig = \{(.*?)\};', admin, re.S).group(1)
cfg = dict(re.findall(r'(\w+):\s*"([^"]+)"', blok))
NAMA = {'GANTI_API_KEY': 'apiKey', 'GANTI_AUTH_DOMAIN': 'authDomain', 'GANTI_PROJECT_ID': 'projectId', 'GANTI_DATABASE_URL': 'databaseURL',
        'GANTI_STORAGE_BUCKET': 'storageBucket', 'GANTI_MESSAGING_SENDER_ID': 'messagingSenderId', 'GANTI_APP_ID': 'appId'}

def isi(s):
    for k, v in NAMA.items(): s = s.replace(k, cfg[v])
    assert 'GANTI_' not in s, 'GANTI_ masih tinggal'
    return s

def rep(s, a, b):
    assert s.count(a) == 1, (a[:70], s.count(a)); return s.replace(a, b)

IKON = '  <link rel="icon" href="/favicon-96.png">\n'
NOINDEX = '  <meta name="robots" content="noindex, nofollow">\n'
TUNGGU = '''  <script>
    /* Rules permata_camar belum di-Publish -> guna borang lama supaya permohonan tidak hilang. Bertukar sendiri sebaik rules hidup. */
    (function () {
      var DB = "%s", ASAL = "https://permatacamar.interactivelink.site/BorangCamarBaru";
      fetch(DB + "/permata_camar/tetapan_sistem/logoRasmi/timestamp.json", { cache: "no-store" }).then(function (r) {
        if (r.status !== 401 && r.status !== 403) return;
        return fetch(DB + "/appData/admissionUrl.json").then(function (x) { return x.json(); }).catch(function () {}).then(function (u) {
          location.replace(/^https:\\/\\//i.test(u || "") && !/permatacamar\\.org/i.test(u) ? u : ASAL);
        });
      }).catch(function () {});
    })();
  </script>
''' % cfg['databaseURL'].rstrip('/')

for f, ke in KE.items():
    raw = open(os.path.join(ASAL, f), 'rb').read()
    if hashlib.sha256(raw).hexdigest() != SHA[f]: sys.exit('RALAT: %s sudah berubah daripada fail asal' % f)
    s = isi(raw.decode('utf-8'))
    s = rep(s, '</title>\n', '</title>\n' + IKON + (TUNGGU if f[0] == '1' else NOINDEX))
    if f[0] in '34':
        s = rep(s, 'initializeApp(firebaseConfig)', 'initializeApp(firebaseConfig, "borang-permata-camar")')
    if f[0] == '4':
        i = s.index('id="btnLogout"'); i = s.rindex('<button', 0, i)
        s = s[:i] + '<a id="btnBorangLama" href="/dashboard-penghuni/borang-penghuni-lama" target="_blank" rel="noopener" class="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black whitespace-nowrap transition">＋ Borang Penghuni Lama</a>\n      ' + s[i:]
        # Rekod tanpa jenisPemohon dikira BAHARU, sama seperti Panel Pentadbir (baris "jenisRekod = ..." dalam fail 3)
        s = rep(s, 'return j === "LAMA" || j === "BARU" ? j : "BELUM"; }', 'return j === "LAMA" ? "LAMA" : "BARU"; }')
        # Arahan PDF: paparan dashboard hanya untuk emel pentadbir. Senarai emel ada dalam RULES sahaja (nod akses), bukan dalam kod awam ini.
        s = rep(s, 'if (u) { $("emelPengguna")', 'if (u) { try { await dbm.get(dbm.ref(db, NOD_INDUK + "/akses")); } catch (e) { if (/permission/i.test(String(e && e.message))) { await am.signOut(auth); mesej("Akaun ini bukan akaun pentadbir Permata Camar."); return; } } $("emelPengguna")')
        s = rep(s, 'a.onAuthStateChanged(auth, (u) => {', 'a.onAuthStateChanged(auth, async (u) => {')
    # Salinan untuk ditampal di hosting interactivelink: kod sama, database permata-camar yang sama; ikon & pautan penuh ke permatacamar.org
    t = s.replace(TUNGGU, '').replace('href="/favicon-96.png"', 'href="https://permatacamar.org/favicon-96.png"').replace('href="/dashboard-penghuni/', 'href="https://permatacamar.org/dashboard-penghuni/')
    assert not re.search(r'(?:src|href)="/[^/]', t) and 'borang-camar-default' not in t and 'location.replace(' not in t, f
    if f in KE_IL:
        os.makedirs(IL, exist_ok=True); open(os.path.join(IL, KE_IL[f]), 'w', encoding='utf-8').write(t)
    p = os.path.join(PUB, ke); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)
print('Sistem borang: %d halaman dijana' % len(KE))
