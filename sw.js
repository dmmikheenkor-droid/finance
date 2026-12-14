const CACHE = 'finance-pwa-v14';
const SCOPE = self.registration.scope;

const ASSETS = [
  new URL('./', SCOPE).href,
  new URL('./index.html', SCOPE).href,
  new URL('./manifest.webmanifest', SCOPE).href,
  new URL('./icons/icon.svg', SCOPE).href
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      for (const url of ASSETS) {
        try {
          const res = await fetch(url, { cache: 'reload' });
          if (res && res.ok) await cache.put(url, res.clone());
        } catch (err) {}
      }
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) {
        // Фоном обновляем кэш, если есть сеть
        if (navigator.onLine) {
          e.waitUntil(
            fetch(new Request(request.url, { cache: 'no-store' }))
              .then((res) => {
                if (res && res.ok) {
                  return caches.open(CACHE).then((c) => c.put(request, res.clone()));
                }
              }).catch(() => {})
          );
        }
        return cached;
      }
      return fetch(request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return res;
      }).catch(() =>
        caches.match(new URL('./index.html', SCOPE).href, { ignoreSearch: true })
          .then((m) => m || caches.match(new URL('./', SCOPE).href, { ignoreSearch: true }))
      );
    })
  );
});
