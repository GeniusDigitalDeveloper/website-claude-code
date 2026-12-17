/* LUNARA MUSIC service worker: makes the app installable (Android, Huawei, iPhone/iPad, PC) and keeps
   a copy of the app shell for offline start. It never caches songs, YouTube, Firebase or version.json,
   so real-time updates keep working: pages are always fetched fresh first. */
const CACHE = "lunara-shell-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("lunara-shell-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // YouTube, Firebase, images from other sites: untouched
  if (url.pathname === "/version.json" || url.pathname === "/sw.js") return;

  // pages: network first (always the newest version), the last copy only when offline
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("/__shell", copy));
          return res;
        })
        .catch(() => caches.match("/__shell").then((r) => r || Response.error())),
    );
    return;
  }
  // code and styles have a new name in every version, so a saved copy is always correct
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
