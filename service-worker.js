const CACHE_NAME = 'bez-tormozov-offline-v12';
const DOCUMENT = new URL('./index.html', self.registration.scope).href;
const ROOT = new URL('./', self.registration.scope).href;
const OPTIONAL = [
  new URL('./manifest.webmanifest', self.registration.scope).href,
  new URL('./assets/icon-192.png', self.registration.scope).href,
  new URL('./assets/icon-512.png', self.registration.scope).href,
  new URL('./assets/apple-touch-icon.png', self.registration.scope).href
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Game graphics and audio are embedded in this file, so index.html is the only mandatory resource.
    const response = await fetch(DOCUMENT, {cache:'reload'});
    if (!response.ok) throw new Error('Failed to download game: '+response.status);
    await cache.put(DOCUMENT, response);
    await Promise.allSettled(OPTIONAL.map(async url => {
      const r = await fetch(url);
      if (r.ok) await cache.put(url, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('bez-tormozov-') && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(ROOT)) return;
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(DOCUMENT);
      if (cached) return cached;
      try {
        const response = await fetch(DOCUMENT, {cache:'reload'});
        if (response.ok) { await cache.put(DOCUMENT, response.clone()); return response; }
        return response;
      } catch(e) { return new Response('Offline game not yet installed', {status:503}); }
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, {ignoreSearch:true});
    if (cached) return cached;
    return fetch(req);
  })());
});
