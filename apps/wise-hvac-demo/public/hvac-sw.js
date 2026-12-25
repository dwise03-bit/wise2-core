/* WISE² HVAC field tech: offline shell only — never cache auth or API. */
const STATIC_CACHE = 'wise-hvac-shell-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function isApiOrAuth(url) {
  return (
    url.pathname.includes('/api/') ||
    url.pathname.includes('/signin') ||
    url.pathname.includes('/oauth') ||
    url.pathname.includes('/auth/')
  );
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || isApiOrAuth(url)) {
    return;
  }
  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cached = await cache.match(event.request);
      const network = fetch(event.request)
        .then((response) => {
          if (response.ok && url.origin === self.location.origin) {
            cache.put(event.request, response.clone());
          }
          return response;
        })
        .catch(() => cached);
      return cached ?? network;
    }),
  );
});