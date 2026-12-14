/* Service worker for the periodic table PWA.
 * Precaches the app shell exactly once; heavy GLB models are cached
 * on demand (cache-first) so we don't download ~300 MB up front.
 */
const CACHE = 'pt-pwa-v16';
const PRECACHE = [
  './index.html',
  './assets/app.css',
  './assets/app.js',
  './assets/core.js',
  './assets/pwa-data.js',
  './assets/model-viewer.min.js',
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
  if (url.origin !== location.origin) return; // other origins are not intercepted

  // Element resources and app shell: cache-first, filling the cache on the way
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
        // fully offline: serve the shell for navigations
        if (req.mode === 'navigate') {
          const shell = await cache.match('./index.html');
          if (shell) return shell;
        }
        throw e;
      }
    })
  );
});
