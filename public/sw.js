// Service Worker - TemuUsaha PWA
const CACHE_NAME = 'temuusaha-cache-v10';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192x192.png',
  '/icon-512x512.png',
  '/apple-touch-icon.png'
];

// Install event: cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate event: cleanup old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event: Network-first with offline cache fallback for documents, Cache-first for static assets
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Skip non-GET requests and cross-origin external API calls
  if (req.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Bypass Service Worker cache/SPA fallback for public store routes & API
  if (url.pathname.startsWith('/toko/') || url.pathname.startsWith('/api/')) {
    return;
  }

  // Video (permintaan Range/206) langsung ke jaringan; HTTP cache browser yang menyimpannya
  if (url.pathname.startsWith('/video/')) {
    return;
  }

  // Network-First for index.html, navigation requests, and hashed /assets/*.js or /assets/*.css
  if (
    req.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname === '/index.html' ||
    (url.pathname.startsWith('/assets/') && (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')))
  ) {
    event.respondWith(
      fetch(req).then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const responseToCache = networkResponse.clone();
          const cacheKey = req.mode === 'navigate' ? '/index.html' : req;
          return caches.open(CACHE_NAME)
            .then((cache) => cache.put(cacheKey, responseToCache).catch(() => {}))
            .then(() => networkResponse);
        }
        return networkResponse;
      }).catch(() => {
        if (req.mode === 'navigate') {
          return caches.match('/index.html');
        }
        return caches.match(req);
      })
    );
    return;
  }

  // Static assets: cache first, then network fallback
  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch in background to revalidate cache
        fetch(req).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => cache.put(req, networkResponse));
          }
        }).catch(() => {});
        return cachedResponse;
      }

      return fetch(req).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, responseToCache));
        return networkResponse;
      }).catch(() => {
        // Offline fallback
        if (req.headers.get('accept')?.includes('text/html')) {
          return caches.match('/index.html');
        }
      });
    })
  );
});
