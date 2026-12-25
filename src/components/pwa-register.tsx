"use client";

import { useEffect } from "react";

export function PWARegister() {
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    // Ask the browser to keep this site's storage (localStorage / IndexedDB)
    // durable so saved loans survive browser close and aren't auto-evicted under
    // storage pressure. No-op if the API is unavailable or already granted.
    if (navigator.storage?.persist) {
      navigator.storage.persisted?.().then((alreadyPersisted) => {
        if (!alreadyPersisted) {
          navigator.storage.persist().catch(() => {
            // Best-effort: some browsers/settings disallow this.
          });
        }
      });
    }

    if (!("serviceWorker" in navigator)) {
      return;
    }

    // A stale/cache-first service worker can serve an outdated app shell that
    // points at chunk URLs which no longer exist, breaking hydration and making
    // persisted data appear lost. Only run the SW in production builds; in dev
    // (or any non-production run) actively remove any previously-registered SW
    // and its caches so affected browsers recover.
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => registration.unregister());
      });
      if ("caches" in window) {
        caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)));
      }
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Keep silent: registration may fail and should not block app usage.
    });
  }, []);

  return null;
}
