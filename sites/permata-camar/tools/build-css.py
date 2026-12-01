#!/usr/bin/env python3
"""Bina CSS Tailwind statik ke dalam index.html dan admin.html (tiada CDN).
Guna: python3 tools/build-css.py <laluan-ke-tailwindcss-cli>
Jalankan semula selepas mengubah kelas Tailwind dalam HTML."""
import re, subprocess, sys, os, tempfile
cli = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = os.path.join(root, 'tools', 'tailwind.config.js')
START, END = '<!--TW-START-->', '<!--TW-END-->'
for name in ('index.html', 'admin.html'):
    path = os.path.join(root, name)
    html = open(path, encoding='utf-8').read()
    if START in html:
        html = re.sub(re.escape(START) + r'.*?' + re.escape(END), START + END, html, flags=re.S)
    else:
        html = html.replace('    <script src="https://cdn.tailwindcss.com"></script>\n', START + END + '\n')
        html = re.sub(r'    <script>\s*tailwind\.config = \{.*?\n    </script>\n', '', html, count=1, flags=re.S)
    assert START in html, 'penanda tidak dijumpai'
    # Letak CSS Tailwind selepas gaya tersuai (seperti CDN dahulu) supaya utiliti seperti .hidden menang ke atas .btn.
    html = html.replace(START + END + '\n', '').replace(START + END, '')
    html = html.replace('</head>', START + END + '\n</head>', 1)
    with tempfile.TemporaryDirectory() as d:
        inp = os.path.join(d, 'in.css'); out = os.path.join(d, 'out.css')
        open(inp, 'w').write('@tailwind base;@tailwind components;@tailwind utilities;')
        scan = os.path.join(d, 'scan.html')   # HTML tanpa CSS lama supaya tidak ikut diimbas
        open(scan, 'w', encoding='utf-8').write(html)
        subprocess.check_call([cli, '-c', cfg, '--content', scan, '-i', inp, '-o', out, '--minify'], stderr=subprocess.DEVNULL)
        css = open(out).read()
    html = html.replace(START + END, START + '<style>' + css + '</style>' + END)
    open(path, 'w', encoding='utf-8').write(html)
    print(name, len(css), 'bait CSS')
