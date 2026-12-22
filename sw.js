// خدمة العمل بدون إنترنت: بتخدم الملفات المحفوظة فوراً وبتجيب الغير محفوظة من الشبكة.
const V = "ma-v44";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll([
    "./",
    "index.html",
    "style.css",
    "data.js",
    "app.js",
    "manifest.webmanifest",
    "assets/icon-192.png",
    "assets/icon-512.png"
  ])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  const url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async cache => {
    try {
      const response = await fetch(r, { cache: "no-cache" });
      if (response.ok) await cache.put(r, response.clone());
      return response;
    } catch (error) {
      const fallback = await cache.match(r, { ignoreSearch: true })
        || (r.mode === "navigate" ? await cache.match("index.html") : null);
      if (fallback) return fallback;
      throw error;
    }
  }));
});
