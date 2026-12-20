const SHELL = 'rawmaps-shell-b4b906742fab54b9';
const ASSETS = [
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './maskable-512.png',
  './favicon.ico',
];
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await cache.addAll(ASSETS.map((path) => new Request(path, { cache: 'reload' })));
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('rawmaps-shell-') && key !== SHELL) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const request = event.request,
    u = new URL(request.url);
  if (request.method !== 'GET') return;
  if (['thumb.wikimedia.org', 'upload.wikimedia.org'].includes(u.hostname)) {
    event.respondWith(
      (async () => {
        const photos = await caches.open('rawmaps-photos');
        const saved = await photos.match(request.url);
        if (saved) return saved;
        return fetch(request);
      })(),
    );
  } else if (u.origin === location.origin) {
    const path = u.pathname.endsWith('/') ? './index.html' : './' + u.pathname.split('/').pop();
    if (ASSETS.includes(path))
      event.respondWith(
        caches.open(SHELL).then(async (c) => (await c.match(path)) || fetch(request)),
      );
  }
});
