const CACHE = 'tt-app-v3';
const SHELL = ['app/offline.html', 'app/icon-192.png', 'app/icon-maskable-192.png', 'app/icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(p => new URL(p, self.registration.scope)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tt-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/engine/') || req.headers.get('upgrade') === 'websocket') return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req, /\.(js|css|html|json|webmanifest)$/.test(url.pathname) || req.mode === 'navigate' ? { cache: 'no-cache' } : undefined);
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match(new URL('app/offline.html', self.registration.scope));
      throw err;
    }
  })());
});
