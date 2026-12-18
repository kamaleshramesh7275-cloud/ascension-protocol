// Ascensions PWA Service Worker
const CACHE_NAME = 'ascensions-v2';

const SERVER_HTML_PREFIXES = [
  '/templates',
  '/kits',
  '/kit/',
  '/neet-kit',
  '/dsa-kit',
  '/focus-reset',
  '/creator-deal-kit',
  '/refund',
  '/neet-score-calculator',
  '/jee-score-calculator',
  '/gate-score-calculator',
  '/placement-readiness-calculator',
  '/creator-income-calculator',
  '/solo-leveling-notion-template',
];

// Files to cache on install
const STATIC_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/favicon.png',
];

// Install event — cache static shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(() => {
        // Silently fail if some assets aren't available
      });
    })
  );
  self.skipWaiting();
});

// Activate event — clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch event — network first, fallback to cache
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Skip non-GET requests, API calls, and server-rendered storefront/kit/SEO routes
  if (
    event.request.method !== 'GET' ||
    url.pathname.startsWith('/api/') ||
    SERVER_HTML_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(p))
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache successful responses
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache when offline
        return caches.match(event.request).then((cached) => {
          if (cached) return cached;
          // For navigation requests, return the cached index.html
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
        });
      })
  );
});
