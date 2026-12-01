// Service worker laman awam: TIADA cache, supaya kandungan sentiasa terkini (masa nyata). Hanya papar mesej jika tiada internet.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tiada sambungan</title>' +
    '<body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#fbf7f2;color:#3a0b10;text-align:center;padding:24px">' +
    '<div><h1 style="font-size:20px">Tiada sambungan internet</h1><p>Sila semak sambungan dan cuba lagi.</p>' +
    '<button onclick="location.reload()" style="padding:10px 18px;border:0;border-radius:10px;background:#7a1018;color:#fff;font-weight:600">Cuba lagi</button></div>',
    { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});
