const CACHE = 'finance-pwa-v18';
const SCOPE = self.registration.scope;
const ASSETS = [
  new URL('./', SCOPE).href,
  new URL('./index.html', SCOPE).href,
  new URL('./manifest.webmanifest', SCOPE).href,
  new URL('./icons/icon.svg', SCOPE).href
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const url of ASSETS) {
      try {
        const res = await fetch(url, { cache: 'reload' });
        if (res && res.ok) await cache.put(url, res.clone());
      } catch (err) {}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) {
      if (navigator.onLine) {
        e.waitUntil((async () => {
          try {
            const res = await fetch(new Request(request.url, { cache: 'no-store' }));
            if (res && res.ok) {
              const c = await caches.open(CACHE);
              await c.put(request, res.clone());
            }
          } catch (err) {}
        })());
      }
      return cached;
    }
    try {
      const res = await fetch(request);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy));
      }
      return res;
    } catch (err) {
      return (await caches.match(new URL('./index.html', SCOPE).href, { ignoreSearch: true }))
        || (await caches.match(new URL('./', SCOPE).href, { ignoreSearch: true }))
        || new Response('Офлайн', { status: 503 });
    }
  })());
});
