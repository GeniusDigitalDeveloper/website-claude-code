#!/usr/bin/env python3
"""Kalendar Melayu sendiri untuk Tarikh Cadangan (waktu Pahang), jarak kotak tersembunyi, gaya mesej ralat."""
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(root, 'index.html'); s = open(p, encoding='utf-8').read()
def rep(s, old, new, count=1):
    assert s.count(old) == count, (old[:90], s.count(old)); return s.replace(old, new)

CSS = r'''.kp-err{font-size:.75rem;color:#dc2626;display:none;font-weight:600}.kp-err.on{display:block;animation:kpIn .3s var(--ease)}
.kp-body>.kp-reveal:not(.on),.kp-acc-b>.kp-reveal:not(.on){margin-top:-16px}
:root .kp-date{display:flex;align-items:center;gap:10px;text-align:left;cursor:pointer}
:root .kp-date .ph{color:#a8a29e}
.kp-cal{margin-top:8px;border:1.5px solid #eee4d6;border-radius:18px;padding:12px;background:#fff;box-shadow:0 16px 30px -22px rgba(74,0,10,.45)}
.kp-cal-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.kp-cal-h b{color:var(--maroon-d);font-size:.98rem}
:root .kp-cal-nav{width:36px;height:36px;border-radius:50%;background:#f4ede6;color:var(--maroon);display:grid;place-items:center;cursor:pointer;transition:background .2s}
:root .kp-cal-nav:hover:not(:disabled){background:#ead9cc}
:root .kp-cal-nav:disabled{opacity:.35;cursor:default}
.kp-cal-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}
.kp-cal-g .wd{font-size:.68rem;font-weight:700;color:#a8a29e;padding:4px 0;letter-spacing:.04em}
.kp-cal-g .wd.we{color:#b45309}
:root .kp-cal-g button{aspect-ratio:1;max-height:46px;border-radius:12px;font-size:.86rem;font-weight:500;color:#292524;cursor:pointer;transition:background .2s,color .2s,transform .25s var(--ease)}
:root .kp-cal-g button:hover:not(:disabled){background:#fbf3df}
:root .kp-cal-g button:active:not(:disabled){transform:scale(.92)}
:root .kp-cal-g button.we{color:#b45309}
:root .kp-cal-g button.td{box-shadow:inset 0 0 0 1.5px #d4af37;font-weight:700}
:root .kp-cal-g button.on{background:var(--maroon);color:#fff;font-weight:700}
:root .kp-cal-g button:disabled{color:#d6d3d1;cursor:default}
.kp-cal-f{margin-top:10px;font-size:.7rem;color:#8a7a77;display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.kp-cal-f i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
'''
s = rep(s, '.kp-map{min-height:420px}', CSS + '.kp-map{min-height:420px}')

OLD = '''<input id="lwTarikh" type="date" lang="ms-MY" class="kp-i" data-req="1" aria-required="true" onchange="kpTarikh()" aria-describedby="lwTarikhInfo">'''
NEW = '''<input id="lwTarikh" type="hidden" data-req="1" data-date="1" data-ui="lwTarikhBtn">
                    <button type="button" id="lwTarikhBtn" class="kp-i kp-date" onclick="kpCal()" aria-haspopup="true" aria-expanded="false" aria-controls="kpCalBox" aria-describedby="lwTarikhInfo"><i class="fa-regular fa-calendar text-gold-600"></i><span id="lwTarikhTxt" class="ph">Pilih tarikh dari kalendar</span></button>
                    <div class="kp-reveal" id="kpCalBox"><div><div class="kp-cal" id="kpCal"></div></div></div>'''
s = rep(s, OLD, NEW)
s = rep(s, 'for="lwTarikh">Tarikh Cadangan', 'for="lwTarikhBtn">Tarikh Cadangan')

# semakan medan: kawalan tersembunyi -> tandakan butang paparan
s = rep(s, '''            if (ok && el.type === 'date') ok = v >= today();
            el.classList.toggle('err', !ok);
            if (!ok && !bad) bad = el;''', '''            if (ok && el.dataset.date) ok = v >= today();
            var ui = el.dataset.ui ? $(el.dataset.ui) : el;
            ui.classList.toggle('err', !ok);
            if (!ok && !bad) bad = ui;''')

CAL = r'''    // ---- Kalendar Melayu (waktu Malaysia / Pahang). Minggu bermula Isnin; hujung minggu Pahang: Sabtu & Ahad.
    var BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
    var HARI = ['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'];
    var calY, calM;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function ymd(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
    function drawCal() {
        var t = today(), tY = +t.slice(0, 4), tM = +t.slice(5, 7) - 1, sel = $('lwTarikh').value;
        var lead = (new Date(Date.UTC(calY, calM, 1)).getUTCDay() + 6) % 7, days = new Date(Date.UTC(calY, calM + 1, 0)).getUTCDate();
        var h = '<div class="kp-cal-h"><button type="button" class="kp-cal-nav" data-nav="-1" aria-label="Bulan sebelum"' + (calY * 12 + calM <= tY * 12 + tM ? ' disabled' : '') + '><i class="fa-solid fa-chevron-left"></i></button>' +
            '<b>' + BULAN[calM] + ' ' + calY + '</b><button type="button" class="kp-cal-nav" data-nav="1" aria-label="Bulan seterusnya"><i class="fa-solid fa-chevron-right"></i></button></div><div class="kp-cal-g">';
        HARI.forEach(function (d, i) { h += '<span class="wd' + (i > 4 ? ' we' : '') + '">' + d + '</span>'; });
        for (var i = 0; i < lead; i++) h += '<span></span>';
        for (var d = 1; d <= days; d++) {
            var v = ymd(calY, calM, d), col = (lead + d - 1) % 7, cls = (col > 4 ? 'we ' : '') + (v === t ? 'td ' : '') + (v === sel ? 'on' : '');
            h += '<button type="button" data-d="' + v + '" class="' + cls + '"' + (v < t ? ' disabled' : '') + ' aria-label="' + esc(fmtDay(v)) + '">' + d + '</button>';
        }
        h += '</div><div class="kp-cal-f"><span><i style="box-shadow:inset 0 0 0 1.5px #d4af37"></i>Hari ini (waktu Pahang)</span><span><i style="background:#b45309"></i>Hujung minggu</span></div>';
        $('kpCal').innerHTML = h;
    }
    window.kpCal = function (force) {
        var box = $('kpCalBox'), on = force === undefined ? !box.classList.contains('on') : force;
        if (on) { var v = $('lwTarikh').value || today(); calY = +v.slice(0, 4); calM = +v.slice(5, 7) - 1; drawCal(); }
        box.classList.toggle('on', on); $('lwTarikhBtn').setAttribute('aria-expanded', on);
    };
    document.addEventListener('click', function (e) {
        var n = e.target.closest && e.target.closest('#kpCal [data-nav]');
        if (n) { calM += +n.dataset.nav; if (calM < 0) { calM = 11; calY--; } if (calM > 11) { calM = 0; calY++; } drawCal(); return; }
        var b = e.target.closest && e.target.closest('#kpCal [data-d]'); if (!b || b.disabled) return;
        $('lwTarikh').value = b.dataset.d; $('lwTarikhBtn').classList.remove('err'); window.kpTarikh(); drawCal();
        setTimeout(function () { window.kpCal(false); }, 180);
    });

    // ---- Tujuan "Lain-lain" & tarikh'''
s = rep(s, '    // ---- Tujuan "Lain-lain" & tarikh', CAL)
s = rep(s, '''        var v = $('lwTarikh').value, info = $('lwTarikhInfo');
        if (!v) { info.innerHTML = 'Kalendar Malaysia, waktu Pahang (GMT+8). Pilih tarikh mulai hari ini.'; return; }''',
        '''        var v = $('lwTarikh').value, info = $('lwTarikhInfo'), txt = $('lwTarikhTxt');
        txt.textContent = v ? fmtDay(v) : 'Pilih tarikh dari kalendar'; txt.classList.toggle('ph', !v);
        if (!v) { info.innerHTML = 'Kalendar Malaysia, waktu Pahang (GMT+8). Pilih tarikh mulai hari ini.'; return; }''')
s = rep(s, "        if (id === 'lawatanModal') { var t = $('lwTarikh'); t.min = today(); window.kpTarikh(); }",
        "        if (id === 'lawatanModal') { window.kpTarikh(); window.kpCal(false); }")
s = rep(s, "            form.reset(); window.kpTujuan(); window.kpTarikh();", "            form.reset(); $('lwTarikh').value = ''; window.kpTujuan(); window.kpTarikh(); window.kpCal(false);")
open(p, 'w', encoding='utf-8').write(s)
print('kalendar Melayu: siap')
