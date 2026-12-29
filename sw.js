const CACHE = 'finance-pwa-v273';
const BASE = new URL('./', self.location.href).href;

const ASSETS = [
  BASE, BASE + 'index.html', BASE + 'manifest.webmanifest',
  BASE + 'icons/icon.svg',
  BASE + 'icons/icon-180.png',
  BASE + 'icons/icon-192.png',
  BASE + 'icons/icon-512.png',
  BASE + 'icons/icon-maskable-512.png',
  BASE + 'libs/xlsx.full.min.js'
];
const ICON_ASSETS = [
  'SU.png', 'BELU.png','Commission.png','Rubl.png','RUB.png','CNY.png','USD.png',
  'AFLT.png','VTBR.png','SBER.png','LKOH.png','GAZPN.png','SIBN.png',
  'ROSN.png','GMKN.png','SNGSP.png','TRNFP.png','PHOR.png','PLZL.png',
  'RZD.png','X5.png','MMK.png','MAGN.png','MDMG.png','NMTP.png','FLOT.png',
  'RTKMP.png','LSNG.png','ENPG.png','RAGR.png','RU000A10CMR3.png','RU000A10F108.png','Replenishment.png'
].map(f => BASE + 'icons/issuers/' + f);

const isHeavyAsset = (url) =>
  url.pathname.includes('/icons/issuers/') ||
  url.pathname.endsWith('/libs/xlsx.full.min.js');

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const critical = [BASE, BASE + 'index.html', BASE + 'manifest.webmanifest'];
    const optional = [...ASSETS, ...ICON_ASSETS].filter(u => !critical.includes(u));
    let criticalOk = true;
    await Promise.all(critical.map(async (url) => {
      try {
        const r = await fetch(url, { cache: 'reload' });
        if (r && r.ok) await cache.put(url, r.clone());
        else criticalOk = false;
      } catch { criticalOk = false; }
    }));
    await Promise.allSettled(optional.map(async (url) => {
      try {
        const r = await fetch(url, { cache: 'reload' });
        if (r && r.ok) await cache.put(url, r.clone());
      } catch {}
    }));
    if (!criticalOk) {
      // Не активируем новый SW, если не смогли закешировать критичное —
      // останется предыдущая рабочая версия.
      throw new Error('install: critical assets failed');
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(k => k.startsWith('finance-pwa-') && k !== CACHE)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (e.data?.type === 'GET_VERSION' && e.ports?.[0]) {
    e.ports[0].postMessage({ version: CACHE });
  }
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request, { ignoreSearch: true });

    if (cached) {
      if (!isHeavyAsset(url) && navigator.onLine) {
        e.waitUntil((async () => {
          try {
            const r = await fetch(new Request(request.url, { cache: 'no-store' }));
            if (r && r.ok) await cache.put(request, r.clone());
          } catch {}
        })());
      }
      return cached;
    }

    try {
      const r = await fetch(request);
      if (r && r.ok) {
        const copy = r.clone();
        cache.put(request, copy).catch(() => {});
      }
      return r;
    } catch {
      return (await cache.match(BASE + 'index.html', { ignoreSearch: true }))
        || (await cache.match(BASE, { ignoreSearch: true }))
        || new Response('Офлайн', { status: 503 });
    }
  })());
});
