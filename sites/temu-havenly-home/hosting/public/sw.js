// Service worker Temu Havenly Home: TIADA cache.
// Aplikasi sentiasa memuat versi terkini website dari pelayan, jadi setiap update
// terus keluar dalam aplikasi tanpa perlu muat turun semula.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(() => fetch(e.request)));
});
