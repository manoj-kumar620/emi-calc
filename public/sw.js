const CACHE = "loan-emi-cache-v2";

// Precache the bare minimum needed for an offline fallback.
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(["/manifest.json"]).catch(() => {
        // Ignore cache failures for optional assets.
      }),
    ),
  );
});

// Drop any caches from older service worker versions and take control.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle same-origin GET requests; let everything else hit the network.
  if (request.method !== "GET" || !request.url.startsWith(self.location.origin)) {
    return;
  }

  // Never intercept API routes: they read/write the live database and must
  // always hit the network. Caching them serves stale (or empty) state — the
  // cause of "no data" when the app is opened from a different origin/device.
  if (new URL(request.url).pathname.startsWith("/api/")) {
    return;
  }

  // Navigations and build assets must always prefer the network so the served
  // app shell never references stale/deleted Next.js chunks. Fall back to cache
  // only when offline.
  const isAsset = request.url.includes("/_next/");
  if (request.mode === "navigate" || isAsset) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          const cloned = networkResponse.clone();
          caches.open(CACHE).then((cache) => cache.put(request, cloned));
          return networkResponse;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // Other static resources: cache-first is fine.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((networkResponse) => {
        const cloned = networkResponse.clone();
        caches.open(CACHE).then((cache) => cache.put(request, cloned));
        return networkResponse;
      });
    }),
  );
});
