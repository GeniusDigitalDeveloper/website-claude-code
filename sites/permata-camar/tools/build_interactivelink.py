#!/usr/bin/env python3
"""Jana index-interactivelink.html daripada index.html terkini, untuk ditampal di subdomain interactivelink.
Beza dengan index.html (permatacamar.org):
- Semua gambar/fail dirujuk penuh ke https://permatacamar.org/... (bukan /fail.png)
- Penghala "mod benam" (PC_EMBED): menu, popup & seksyen berfungsi TANPA mengubah URL halaman
  (URL hosting interactivelink kekal; tidak lagi terlempar ke home page).
- Borang Kemasukan & pautan kongsi berita terus ke permatacamar.org.
- Kemas kini automatik (version.json) & pemasangan aplikasi tidak aktif di sini.
Guna: python3 -I tools/build_interactivelink.py   (juga dijalankan oleh tools/deploy.sh)"""
import os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://permatacamar.org'
s = open(os.path.join(root, 'index.html'), encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (old[:80], n)
    s = s.replace(old, new)

# 1) Tanda mod benam seawal mungkin
i = s.index('<head>') + len('<head>')   # <head> pertama sahaja (yang kedua dalam templat cetak)
s = s[:i] + '\n    <script>window.PC_EMBED = true; /* versi interactivelink: URL halaman tidak diubah */</script>' + s[i:]

# 2) Gambar & fail -> pautan penuh permatacamar.org
ASSET = r'(?:kaligrafi-camar\.png|logo-camar-strok\.png|logo-camar\.png|favicon[\w.-]*|app/[\w.-]+|bank/[\w.-]+|sw-awam\.js)'
s = re.sub(r'(=\s*)"/(' + ASSET + r')"', r'\1"' + SITE + r'/\2"', s)
s = re.sub(r'(["\'])/(' + ASSET + r')\1', r'\1' + SITE + r'/\2\1', s)
s = s.replace('src="/bank/${key}.png"', 'src="' + SITE + '/bank/${key}.png"')
s = s.replace("'/app/awam.webmanifest'", "'" + SITE + "/app/awam.webmanifest'")
# Borang Kemasukan (dibuka dalam tab baharu) -> laluan /borang di domain rasmi
s = s.replace('href="/borang"', 'href="' + SITE + '/borang"')
s = s.replace("qsa('.js-borang-link').forEach(e => e.href = '/borang');", "qsa('.js-borang-link').forEach(e => e.href = '" + SITE + "/borang');")
# Pautan kongsi berita -> domain rasmi
s = s.replace("const url = location.origin + '/berita/' + encodeURIComponent(n.id);", "const url = '" + SITE + "/berita/' + encodeURIComponent(n.id);")

# 3) Penghala: jangan ubah URL dalam mod benam
rep("""    function set(path, replace) {
        if (routing) return; path = norm(path);""",
    """    function set(path, replace) {
        if (routing || window.PC_EMBED) return; path = norm(path);""")
rep("""        var p = norm(location.pathname), h = (location.hash || '').slice(1), rs = null;""",
    """        var p = window.PC_EMBED ? '/' : norm(location.pathname), h = (location.hash || '').slice(1), rs = null;
        if (window.PC_EMBED && h.charAt(0) === '/') { p = norm(h); h = ''; }   // cth: ...#/berita""")
rep("""            if (lg) { try { history.replaceState(null, '', lg); } catch (e) {} p = norm(lg); }""",
    """            if (lg) { if (!window.PC_EMBED) { try { history.replaceState(null, '', lg); } catch (e) {} } p = norm(lg); }""")
rep("""        if (ALIAS[path]) { path = ALIAS[path]; try { history.replaceState(null, '', path); } catch (e) {} }""",
    """        if (ALIAS[path]) { path = ALIAS[path]; if (!window.PC_EMBED) { try { history.replaceState(null, '', path); } catch (e) {} } }""")
rep("""    addEventListener('popstate', function () { run(location.pathname, true, false); });""",
    """    addEventListener('popstate', function () { if (!window.PC_EMBED) run(location.pathname, true, false); });""")
rep("""    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}""",
    """    try { if ('scrollRestoration' in history && !window.PC_EMBED) history.scrollRestoration = 'manual'; } catch (e) {}""")

# Semakan: tiada lagi rujukan fail berakar "/" (kecuali laluan menu yang dipintas JS & version.json yang tidak aktif)
left = sorted(set(re.findall(r'(?:src|href)="(/[^"]*)"', s)))
bad = [u for u in left if re.search(r'\.(png|ico|js|json|webmanifest|jpg|svg)$', u)]
assert not bad, bad
out = os.path.join(root, 'index-interactivelink.html')
open(out, 'w', encoding='utf-8').write(s)
print('index-interactivelink.html dijana (%d bait); laluan menu dipintas JS: %s' % (len(s.encode()), ', '.join(left)))
