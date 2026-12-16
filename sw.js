const CACHE = 'finance-pwa-v55';
// build: 2026-12-16T12:00:00Z
const BASE = new URL('./', self.location.href).href;
const ASSETS = [
  BASE, BASE + 'index.html', BASE + 'manifest.webmanifest',
  BASE + 'icons/icon.svg', BASE + 'libs/xlsx.full.min.js'
];
const ICON_ASSETS = [
  'SU.png','Rubl.png','RUB.png','CNY.png','USD.png',
  'AFLT.png','VTBR.png','SBER.png','LKOH.png','GAZPN.png','SIBN.png',
  'ROSN.png','GMKN.png','SNGSP.png','TRNFP.png','PHOR.png','PLZL.png',
  'RZD.png','X5.png','MMK.png','MAGN.png','MDMG.png','NMTP.png','FLOT.png',
  'RTKMP.png','LSNG.png','ENPG.png','RAGR.png','RU000A10CMR3.png','RU000A10F108.png'
].map(f => BASE + 'icons/issuers/' + f);
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const url of [...ASSETS, ...ICON_ASSETS]) {
      try {
        const r = await fetch(url, { cache: 'reload' });
        if (r && r.ok) await cache.put(url, r.clone());
      } catch {}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (e.data?.type === 'GET_VERSION' && e.ports?.[0]) {
    e.ports[0].postMessage({version: CACHE});
  }
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) {
      if (navigator.onLine) e.waitUntil((async () => {
        try {
          const r = await fetch(new Request(request.url, { cache: 'no-store' }));
          if (r && r.ok) {
            const c = await caches.open(CACHE);
            await c.put(request, r.clone());
          }
        } catch {}
      })());
      return cached;
    }
    try {
      const r = await fetch(request);
      if (r && r.ok) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(request, copy));
      }
      return r;
    } catch {
      return (await caches.match(BASE + 'index.html', { ignoreSearch: true }))
        || (await caches.match(BASE, { ignoreSearch: true }))
        || new Response('Офлайн', { status: 503 });
    }
  })());
});
