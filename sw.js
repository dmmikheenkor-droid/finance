const CACHE = 'finance-pwa-v6';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './js/app.js',
  './js/db/schema.js',
  './js/db/index.js',
  './js/ui/format.js',
  './js/models/account.js',
  './js/models/category.js',
  './js/models/transaction.js',
  './js/views/home.js',
  './js/views/onboarding.js',
  './icons/icon.svg',
  './test/moex.html',
  './icons/generate.html',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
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

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Внешние запросы (MOEX и т.п.) не кэшируем
  if (url.origin !== self.location.origin) return;

  // Network-first: свежие файлы с сервера, офлайн — из кэша
  e.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});
