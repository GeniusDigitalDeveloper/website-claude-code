/* Service worker Akademik Permata Camar — membolehkan aplikasi dipasang.
   Halaman: rangkaian dahulu (sentiasa versi terkini), cache hanya bila luar talian.
   Aset /_next/static: cache dahulu (nama fail berversi). Firebase & domain lain tidak disentuh. */
const CACHE = "akademik-v1";
const SHELL = ["/", "/admin", "/manifest.webmanifest", "/app/icon-192.png", "/app/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/app/")) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
        return res;
      })),
    );
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(url.pathname.startsWith("/admin") ? "/admin" : "/", res.clone()));
          return res;
        })
        .catch(() => caches.match(url.pathname.startsWith("/admin") ? "/admin" : "/").then((r) => r || Response.error())),
    );
  }
});
