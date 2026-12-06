const CACHE_NAME = 'bez-tormozov-github-v11';
const PAGE = './index.html';
const OPTIONAL = ['./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/apple-touch-icon.png'];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Essential offline game; fail installation if the document itself cannot be saved.
    await cache.add(PAGE);
    await Promise.allSettled(OPTIONAL.map(path => cache.add(path)));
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
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin || !url.pathname.startsWith(new URL('./',self.registration.scope).pathname)) return;
  if(req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(PAGE);
      // Cache-first prevents a network dependence for installed home-screen launches.
      if(cached) return cached;
      try { const response = await fetch(req); if(response.ok) await cache.put(PAGE,response.clone()); return response; }
      catch(e) { return Response.error(); }
    })());
  } else {
    event.respondWith((async () => {
      const cached = await caches.match(req, {ignoreSearch:true});
      if(cached) return cached;
      try { return await fetch(req); }
      catch(e) { return Response.error(); }
    })());
  }
});
