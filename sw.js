// خدمة العمل بدون إنترنت: بتجرّب الشبكة أول (فالتعديلات بتبين فوراً) وإذا ما في إنترنت بتستعمل النسخة المحفوظة
const V = "ma-v31";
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
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("index.html")))
  );
});
