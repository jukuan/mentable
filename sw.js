/* Service Worker — перыядычная табліца (PWA)
 */
const CACHE = 'pt-pwa-v8';
const PRECACHE = [
  './index.html',
  './pwa-data.js',
  './model-viewer.min.js',
  './pwa.webmanifest',
  './favicon.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // іншыя крыніцы не перахопліваем

  // Рэсурсы элементаў і абалонка: cache-first з дапаўненнем кэша
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: url.pathname.includes('/resources/') });
      if (hit) return hit;
      try {
        const resp = await fetch(req);
        if (resp && resp.ok && (url.pathname.includes('/resources/') || req.headers.get('accept')?.includes('text/html'))) {
          cache.put(req, resp.clone());
        }
        return resp;
      } catch (e) {
        // поўнасцю афлайн: аддаём абалонку для навігацыі
        if (req.mode === 'navigate') {
          const shell = await cache.match('./index.html');
          if (shell) return shell;
        }
        throw e;
      }
    })
  );
});
