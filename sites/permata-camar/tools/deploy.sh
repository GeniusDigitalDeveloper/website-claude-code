#!/usr/bin/env bash
# Deploy laman awam + admin ke Firebase Hosting dengan nombor versi baharu.
# Halaman/aplikasi yang sedang dibuka akan nampak versi baharu (version.json) dan muat semula sendiri.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
FB="${FIREBASE_BIN:-$(ls -d /root/.npm/_npx/*/node_modules/.bin/firebase 2>/dev/null | head -1)}"
BUILD="$(date -u +%Y%m%d%H%M%S)"
python3 -I "$HERE/tools/build_interactivelink.py" >/dev/null   # salinan berasingan untuk subdomain interactivelink
for f in index.html admin.html terima-kasih.html; do sed "s/__PC_BUILD__/${BUILD}/g" "$HERE/$f" > "$HERE/hosting/public/$f"; done
python3 -I "$HERE/tools/build_borang.py"   # /borang, /panel-pentadbir, /dashboard-penghuni (sistem borang)
printf '{"v":"%s"}\n' "$BUILD" > "$HERE/hosting/public/version.json"
# Halaman Google (SEO) + thumbnail kongsi berita: jana semula untuk SEMUA berita terkini (data awam, baca sahaja)
SEO_JSON="$(mktemp)"
if curl -sf --max-time 60 'https://permata-camar-default-rtdb.asia-southeast1.firebasedatabase.app/appData.json' -o "$SEO_JSON"; then
  python3 -I "$HERE/tools/build_seo.py" "$SEO_JSON"
else
  echo "RALAT: data berita tidak dapat dimuat; deploy dibatalkan (halaman SEO mesti sepadan dengan versi baharu)" >&2
  rm -f "$SEO_JSON"; exit 1
fi
rm -f "$SEO_JSON"
cd "$HERE/hosting"
env -u FIREBASE_TOKEN "$FB" deploy --only hosting --project permata-camar --non-interactive | tail -2
echo "Versi: $BUILD"
