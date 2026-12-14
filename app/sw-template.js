// The service worker (Morysoft.Studio docs/web/pwa.md). vite.config.ts fills in the version and the file list and
// writes it as sw.js in builds only. Every built file is cached per version; hashed files (assets/) are copied from
// the previous version's cache when they did not change. A new version waits until the app asks it to take over
// (Update in Settings or on Rooms), so it never switches in the middle of a round.
const VERSION = '__VERSION__';
const APP_VERSION = '__APP_VERSION__';
const FILES = '__FILES__';
const CACHE = `rungly-${VERSION}`;
const scope = new URL(self.registration.scope);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Progress for Settings ("Downloading version 2.1.0… 42%"); the first install has no page that shows it.
    const tell = async (done) => {
      for (const client of await self.clients.matchAll({ includeUncontrolled: true })) {
        client.postMessage({ type: 'download', version: APP_VERSION, done, total: FILES.length });
      }
    };
    let done = 0;
    await tell(0);
    for (const file of FILES) {
      if (++done % 4 === 0) await tell(done);
      const url = new URL(file, scope).href;
      if (file.startsWith('assets/')) {
        const old = await caches.match(url);
        if (old) { await cache.put(url, old); continue; }
      }
      const response = await fetch(url, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      await cache.put(url, response);
    }
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip') self.skipWaiting();
  // A waiting version says which it is.
  if (event.data === 'version') event.ports[0]?.postMessage({ version: APP_VERSION });
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('rungly-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const file = url.pathname.slice(scope.pathname.length);
  // Never from the cache: the API, the live privacy policy, the version check and the worker itself.
  if (file.startsWith('api/') || file === 'privacy.html' || file === 'version.json' || file === 'sw.js') return;
  const key = file === '' ? new URL('index.html', scope).href : url.origin + url.pathname;
  event.respondWith((async () => (await caches.match(key, { cacheName: CACHE })) ?? fetch(request))());
});
