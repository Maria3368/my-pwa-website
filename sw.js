 const CACHE_NAME = "glow-cache-v1";
const urlsToCache = [
  "/",
  "/index.html",
  "/map.html",
  "/style.css",
  "/manifest.json"
];

// SW install
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache))
  );
});

// SW fetch
self.addEventListener("fetch", e => {
  e.respondWith(
    caches.match(e.request).then(resp => resp || fetch(e.request))
  );
});
