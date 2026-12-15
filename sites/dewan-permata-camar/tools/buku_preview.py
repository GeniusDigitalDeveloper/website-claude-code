#!/usr/bin/env python3
"""Jana "buku preview" pautan Dewan Permata Camar (HTML satu fail untuk panel kanan Claude Code).

Guna:  python3 tools/buku_preview.py <folder_tangkapan_skrin> <fail_output.html> '<status_json>' '<catatan_update>'
status_json: {"https://dewancamar.com/": "aktif" | "ssl" | "ralat", ...}
Folder tangkapan skrin mesti ada awam.jpg dan admin.jpg (pilihan).
"""
import base64, html, json, os, sys
from datetime import datetime, timezone, timedelta

shots, out = sys.argv[1], sys.argv[2]
status = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}
note = sys.argv[4] if len(sys.argv) > 4 else ''
now = datetime.now(timezone(timedelta(hours=8))).strftime('%d/%m/%Y, %I:%M %p')

def img(name):
    p = os.path.join(shots, name)
    return 'data:image/jpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode() if os.path.exists(p) else ''

LINKS = [
    ('Laman Awam', 'Domain utama', 'https://dewancamar.com/', 'awam.jpg'),
    ('Panel Admin', 'Domain utama', 'https://dewancamar.com/admin.html', 'admin.jpg'),
    ('Laman Awam', 'Alamat www', 'https://www.dewancamar.com/', 'awam.jpg'),
    ('Panel Admin', 'Alamat www', 'https://www.dewancamar.com/admin.html', 'admin.jpg'),
]
BADGE = {'aktif': ('Aktif', 'ok'), 'ssl': ('Menunggu SSL', 'wait'), 'ralat': ('Belum dapat dibuka', 'bad')}

cards = []
for i, (title, kind, url, shot) in enumerate(LINKS, 1):
    lab, cls = BADGE.get(status.get(url, 'ssl'), BADGE['ssl'])
    src = img(shot)
    thumb = f'<img src="{src}" alt="Pratonton {html.escape(title)}">' if src else '<div class="noimg">Tiada pratonton</div>'
    cards.append(f'''
    <article class="card">
      <div class="thumb">{thumb}<span class="no">{i:02d}</span></div>
      <div class="body">
        <div class="meta"><span class="kind">{html.escape(kind)}</span><span class="badge {cls}">{lab}</span></div>
        <h3>{html.escape(title)}</h3>
        <div class="url" title="{html.escape(url)}">{html.escape(url)}</div>
        <div class="act">
          <button type="button" class="b copy" data-url="{html.escape(url)}" aria-label="Salin pautan {html.escape(url)}">
            <svg viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg><span>Salin</span></button>
          <a class="b open" href="{html.escape(url)}" target="_blank" rel="noopener" aria-label="Buka {html.escape(url)}">
            <svg viewBox="0 0 24 24"><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg><span>Buka</span></a>
        </div>
      </div>
    </article>''')

doc = f'''<!DOCTYPE html>
<html lang="ms"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Buku Preview: Dewan Permata Camar</title>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@500;600&family=Lato:wght@400;700;900&display=swap" rel="stylesheet">
<style>
:root{{--bg:#f7f3fd;--tint:#efe7fb;--line:#e2d8f3;--pri:#3b1f80;--acc:#7c4dd6;--tx:#1f1535;--mut:#5f557f}}
*{{box-sizing:border-box}}body{{margin:0;font-family:Lato,system-ui,sans-serif;background:var(--bg);color:var(--tx);padding:22px 16px 40px}}
.book{{max-width:980px;margin:0 auto;background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 30px 60px -40px rgba(59,31,128,.5);overflow:hidden}}
.cover{{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:22px 26px;background:linear-gradient(135deg,#f3ecfd,#e6daf9);border-bottom:1px solid var(--line)}}
.cover small{{display:block;font-size:.68rem;font-weight:900;letter-spacing:.2em;text-transform:uppercase;color:var(--acc)}}
.cover h1{{margin:4px 0 0;font-family:"EB Garamond",serif;font-weight:600;font-size:1.9rem;color:var(--pri);line-height:1.1}}
.stamp{{text-align:right;font-size:.78rem;color:var(--mut)}}.stamp b{{display:block;color:var(--pri);font-size:.86rem}}
.note{{margin:0;padding:12px 26px;font-size:.86rem;color:var(--tx);background:#fbf9fe;border-bottom:1px solid var(--line)}}.note b{{color:var(--pri)}}
.pages{{display:grid;grid-template-columns:1fr 1fr;gap:0}}
.pages .card:nth-child(odd){{border-right:1px solid var(--line)}}
.card{{padding:20px 22px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:14px}}
.thumb{{position:relative;aspect-ratio:16/10;border-radius:10px;overflow:hidden;border:1px solid var(--line);background:var(--tint)}}
.thumb img{{width:100%;height:100%;object-fit:cover;object-position:top;display:block}}
.noimg{{display:grid;place-items:center;height:100%;color:var(--mut);font-size:.8rem}}
.no{{position:absolute;left:10px;top:10px;background:var(--pri);color:#fff;font-weight:900;font-size:.72rem;padding:4px 9px;border-radius:6px;letter-spacing:.08em}}
.meta{{display:flex;justify-content:space-between;align-items:center;gap:8px}}
.kind{{font-size:.66rem;font-weight:900;letter-spacing:.18em;text-transform:uppercase;color:var(--acc)}}
.badge{{font-size:.68rem;font-weight:900;padding:4px 10px;border-radius:999px}}
.badge.ok{{background:#dcf5e5;color:#0b6b31}}.badge.wait{{background:#fff1d6;color:#8a5200}}.badge.bad{{background:#fde2e6;color:#9f1d33}}
h3{{margin:0;font-family:"EB Garamond",serif;font-size:1.45rem;font-weight:600;color:var(--pri)}}
.url{{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.84rem;padding:10px 12px;border-radius:8px;background:var(--tint);border:1px solid var(--line);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;user-select:all}}
.act{{display:grid;grid-template-columns:1fr 1fr;gap:10px}}
.b{{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;border-radius:8px;font:900 .8rem Lato,sans-serif;letter-spacing:.06em;cursor:pointer;text-decoration:none;transition:transform .15s,background .2s}}
.b svg{{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}}
.b:active{{transform:scale(.97)}}
.copy{{background:#fff;color:var(--pri);border:1px solid #cdbdf0}}.copy:hover{{background:var(--tint)}}
.copy.done{{background:#dcf5e5;color:#0b6b31;border-color:#9fd9b5}}
.open{{background:var(--pri);color:#fff;border:1px solid var(--pri)}}.open:hover{{background:#5a32b4}}
.b:focus-visible{{outline:3px solid var(--acc);outline-offset:2px}}
.foot{{padding:14px 26px;font-size:.74rem;color:var(--mut);display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}}
@media (max-width:720px){{.pages{{grid-template-columns:1fr}}.pages .card:nth-child(odd){{border-right:0}}.cover h1{{font-size:1.5rem}}.stamp{{text-align:left}}}}
</style></head><body>
<main class="book">
  <header class="cover">
    <div><small>Buku Preview Pautan</small><h1>Dewan Permata Camar</h1></div>
    <div class="stamp"><b>Kemas kini terakhir</b>{now} (waktu Malaysia)</div>
  </header>
  {f'<p class="note"><b>Update ini:</b> {html.escape(note)}</p>' if note else ''}
  <section class="pages">{''.join(cards)}</section>
  <footer class="foot"><span>Hosting: Firebase (projek dewan-camar)</span><span>Pautan www akan dihala ke dewancamar.com</span></footer>
</main>
<script>
document.querySelectorAll('.copy').forEach(btn => btn.addEventListener('click', async () => {{
  const u = btn.dataset.url, lab = btn.querySelector('span'); let ok = false;
  try {{ await navigator.clipboard.writeText(u); ok = true; }} catch (e) {{
    try {{ const t = document.createElement('textarea'); t.value = u; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); }} catch (e2) {{ ok = false; }}
  }}
  if (!ok) {{ const box = btn.closest('.card').querySelector('.url'); const r = document.createRange(); r.selectNodeContents(box);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r); }}
  btn.classList.add('done'); lab.textContent = ok ? 'Disalin' : 'Tekan Ctrl+C';
  setTimeout(() => {{ btn.classList.remove('done'); lab.textContent = 'Salin'; }}, 1800);
}}));
</script>
</body></html>'''
open(out, 'w', encoding='utf-8').write(doc)
print('ditulis', out, len(doc), 'bait')
