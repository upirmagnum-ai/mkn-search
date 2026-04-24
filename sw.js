/* ============================================================
   MKN-10 Service Worker
   Strategy:
   - Cache-first for app shell (HTML, CSS, JS, fonts)
   - Stale-while-revalidate for data JSON
   - Network-only for API calls (Anthropic)
   ============================================================ */

const VERSION = 'mkn10-v1.0.0';
const SHELL_CACHE = `${VERSION}-shell`;
const DATA_CACHE  = `${VERSION}-data`;

const SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
];

const DATA_ASSETS = [
  './data/mkn10-meta.json',
  './data/mkn10-core.json',
  // external.json loaded lazily, cached on first access
];

// ============================================================
// INSTALL
// ============================================================
self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const shellCache = await caches.open(SHELL_CACHE);
      await shellCache.addAll(SHELL_ASSETS);
      const dataCache = await caches.open(DATA_CACHE);
      await dataCache.addAll(DATA_ASSETS);
      self.skipWaiting();
    })()
  );
});

// ============================================================
// ACTIVATE — clean old caches
// ============================================================
self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => {
        if (!k.startsWith(VERSION)) return caches.delete(k);
      }));
      await self.clients.claim();
    })()
  );
});

// ============================================================
// FETCH
// ============================================================
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // 1) API calls (Anthropic) — always network, never cache
  if (url.hostname === 'api.anthropic.com') {
    return; // default behavior
  }

  // 2) Google Fonts — cache-first
  if (url.hostname.includes('fonts.g')) {
    event.respondWith(cacheFirst(event.request, SHELL_CACHE));
    return;
  }

  // 3) Same-origin requests
  if (url.origin === self.location.origin) {
    // Data JSON files — stale-while-revalidate
    if (url.pathname.includes('/data/') && url.pathname.endsWith('.json')) {
      event.respondWith(staleWhileRevalidate(event.request, DATA_CACHE));
      return;
    }
    // HTML, CSS, JS, manifest — cache-first
    event.respondWith(cacheFirst(event.request, SHELL_CACHE));
  }
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const fresh = await fetch(request);
    if (fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    return cached || new Response('Offline', { status: 503 });
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request).then(fresh => {
    if (fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  }).catch(() => cached);
  return cached || fetchPromise;
}
