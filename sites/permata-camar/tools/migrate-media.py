#!/usr/bin/env python3
"""Pindah gambar keluar dari appData ke Firebase Hosting (hosting/public/m/).
Guna: python3 -I tools/migrate-media.py <out-patch.json>
- Baca appData terkini (baca sahaja), tulis fail gambar ke hosting/public/m/<sha>.<ext>
- Gambar base64 terus dalam appData DAN rujukan "pcm:<id>" (laluan media/) kedua-duanya dipindah.
- Hasilkan patch berbilang laluan untuk: firebase database:update /appData <patch> (dijalankan SELEPAS deploy hosting).
- Senarai id media/ yang sudah dipindah ditulis ke <out-patch>.media.json (boleh dipadam kemudian)."""
import json, sys, os, base64, hashlib, urllib.request
DB = 'https://permata-camar-default-rtdb.asia-southeast1.firebasedatabase.app'
BASE = 'https://permata-camar.web.app/m/'
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
outdir = os.path.join(root, 'hosting', 'public', 'm'); os.makedirs(outdir, exist_ok=True)
get = lambda path: json.load(urllib.request.urlopen(DB + path, timeout=120))
data = get('/appData.json')
patch, media_ids, n_new = {}, [], 0
def save(durl):
    global n_new
    head, b64 = durl.split(',', 1)
    mime = head[5:].split(';')[0]
    ext = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif'}.get(mime, 'bin')
    raw = base64.b64decode(b64)
    name = hashlib.sha256(raw).hexdigest()[:20] + '.' + ext
    fp = os.path.join(outdir, name)
    if not os.path.exists(fp): open(fp, 'wb').write(raw); n_new += 1
    return BASE + name
def walk(v, path):
    if isinstance(v, dict): [walk(x, path + '/' + k) for k, x in v.items()]
    elif isinstance(v, list): [walk(x, path + '/' + str(i)) for i, x in enumerate(v) if x is not None]
    elif isinstance(v, str):
        if v.startswith('data:image/') and len(v) > 2000: patch[path.lstrip('/')] = save(v)
        elif v.startswith('pcm:'):
            mid = v[4:]; d = get('/media/' + mid + '.json')
            if isinstance(d, str) and d.startswith('data:image/'): patch[path.lstrip('/')] = save(d); media_ids.append(mid)
walk(data, '')
out = sys.argv[1]
json.dump(patch, open(out, 'w'), indent=1)
json.dump(sorted(set(media_ids)), open(out + '.media.json', 'w'))
print(f'appData {len(json.dumps(data))/1e6:.2f} MB; medan dipindah: {len(patch)}; fail baharu: {n_new}; media/: {len(set(media_ids))}')
