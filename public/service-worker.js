// Beim Build hängt vite.config.mjs eine Prüfsumme aller Dateien an – nicht von Hand hochzählen.
const CACHE_VERSION = "v22";
const CACHE_NAME = `giro-pasta-night-${CACHE_VERSION}`;
// Wird beim Build (vite.config.js) durch die gehashten JS/CSS/Schrift-Dateien ersetzt.
const BUILD_ASSETS = [];
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./privacy.html",
  "./support.html",
  "./manifest.json",
  "./assets/app-icon.png",
  "./apple-touch-icon.png",
  "./assets/app-icon-192.png",
  "./assets/app-icon-512.png",
  "./assets/spectator-icon.svg",
  ...BUILD_ASSETS
];
// Schlechtes Netz in der Küche: nach dieser Zeit lieber die gespeicherte Version zeigen.
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function networkFirstWithTimeout(event, { isSameOrigin, isHtmlRequest }) {
  const request = event.request;
  const cache = await caches.open(CACHE_NAME);
  const network = fetch(request, { cache: "no-store" }).then(networkResponse => {
    if (isSameOrigin && networkResponse && networkResponse.ok) {
      event.waitUntil(cache.put(request, networkResponse.clone()));
    }
    return networkResponse;
  });
  const timeout = new Promise(resolve => {
    setTimeout(resolve, NETWORK_TIMEOUT_MS, null);
  });

  try {
    const firstResponse = await Promise.race([network, timeout]);
    if (firstResponse) return firstResponse;
  } catch {
    // offline – unten aus dem Cache bedienen
  }

  const cached = await cache.match(request)
    || (isHtmlRequest ? await cache.match("./index.html") : undefined);
  if (cached) {
    network.catch(() => undefined);
    return cached;
  }
  // Nichts gespeichert: weiter auf das Netz warten (oder dessen Fehler weitergeben).
  return network;
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const request = event.request;
  const url = new URL(request.url);
  const accept = request.headers.get("accept") || "";
  const isSameOrigin = url.origin === self.location.origin;
  const isHtmlRequest = request.mode === "navigate" || accept.includes("text/html");
  const isScriptOrStyle = request.destination === "script" || request.destination === "style";
  const isManifest = isSameOrigin && url.pathname.endsWith("/manifest.json");
  const isFont = request.destination === "font";
  const isImage = request.destination === "image";

  if (isHtmlRequest || isScriptOrStyle || isManifest || isFont) {
    event.respondWith(networkFirstWithTimeout(event, { isSameOrigin, isHtmlRequest }));
    return;
  }

  if (isImage) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const networkFetch = fetch(request).then(networkResponse => {
        if (networkResponse && (networkResponse.ok || networkResponse.type === "opaque")) {
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      });

      if (cached) {
        event.waitUntil(networkFetch.catch(() => undefined));
        return cached;
      }

      try {
        return await networkFetch;
      } catch (error) {
        const fallback = await cache.match(request);
        if (fallback) return fallback;
        if (isSameOrigin) {
          const fallbackImage = await caches.match("./assets/app-icon.png");
          if (fallbackImage) return fallbackImage;
        }
        throw error;
      }
    })());
    return;
  }

  event.respondWith((async () => {
    try {
      return await fetch(request);
    } catch {
      return caches.match(request);
    }
  })());
});
