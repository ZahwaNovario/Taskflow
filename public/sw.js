/* Taskflow — minimal service worker (Stage 2, refined in Stage 8).
 * - Precaches the two offline pages plus the static assets they reference (self-contained offline state).
 * - Navigations: network only; when offline, show the cached offline page for that language.
 * - Static assets: cache first, then network (and store a copy for next time).
 * - Task data, RSC payloads and mutations are NEVER cached (PWA without offline data, PRD UX-04).
 * Bump VERSION when deploy-time assets change so stale caches are dropped.
 */
const VERSION = "taskflow-shell-v2";
const OFFLINE_PAGES = ["/en/offline", "/id/offline"];
const STATIC_PREFIXES = ["/_next/static/", "/icons/"];

async function cachePageWithAssets(cache, url) {
  const response = await fetch(url, { cache: "reload" });
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(url, response);

  const assets = new Set();
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const ref = match[1];
    if (ref.startsWith("/_next/static/") || ref.startsWith("/icons/")) assets.add(ref);
  }
  await Promise.all(
    [...assets].map(async (asset) => {
      if (await cache.match(asset)) return;
      try {
        const assetResponse = await fetch(asset);
        if (assetResponse.ok) await cache.put(asset, assetResponse);
      } catch {
        // Best effort: the page still works with whatever was cached.
      }
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => Promise.all(OFFLINE_PAGES.map((url) => cachePageWithAssets(cache, url).catch(() => undefined))))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Navigations: always network (no task HTML in cache). Offline -> cached offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(VERSION);
        const isIndonesian = url.pathname === "/id" || url.pathname.startsWith("/id/");
        const locale = isIndonesian ? "id" : "en";
        const offline = await cache.match(`/${locale}/offline`);
        if (offline) return offline;
        return new Response("Offline", {
          status: 503,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }),
    );
    return;
  }

  // 2. Static assets: cache first, then network (and store a copy for next time).
  if (STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(VERSION);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) await cache.put(request, response.clone());
          return response;
        } catch (error) {
          return cached ?? Response.error();
        }
      })(),
    );
  }
});
