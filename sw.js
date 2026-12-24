// خدمة العمل بدون إنترنت: stale-while-revalidate مع عزل آمن للنسخ.
const V = "ma-v55";
const CORE_ASSETS = [
  "./",
  "index.html",
  "style.css",
  "data.js",
  "app.js",
  "manifest.webmanifest",
  "assets/icon-192.png",
  "assets/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(V);
    await Promise.allSettled(CORE_ASSETS.map(asset => cache.add(asset)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;

  // صفحات التنقل: شبكة أولاً مع fallback للكاش عند انقطاع النت
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const cache = await caches.open(V);
      try {
        const fresh = await fetch(req);
        if (fresh.ok) cache.put("./", fresh.clone());
        return fresh;
      } catch {
        return (await cache.match(req)) || (await cache.match("index.html")) || (await cache.match("./")) || Response.error();
      }
    })());
    return;
  }

  // الملفات الثابتة: stale-while-revalidate بدون خلط query strings
  e.respondWith((async () => {
    const cache = await caches.open(V);
    const cached = await cache.match(req);

    const networkPromise = fetch(req)
      .then(res => {
        if (res && res.ok && res.type === "basic") {
          cache.put(req, res.clone());
        }
        return res;
      })
      .catch(() => null);

    if (cached) {
      e.waitUntil(networkPromise);
      return cached;
    }

    const fresh = await networkPromise;
    return fresh || Response.error();
  })());
});