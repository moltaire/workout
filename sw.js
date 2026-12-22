/* Offline support: newest version when online, last good copy otherwise.
   GitHub Pages apps share one cache storage, so only touch our own prefix. */
const CACHE = 'workout-v1';
const FILES = ['./', 'index.html', 'catalog.js', 'engine.js', 'store.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('workout-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fresh = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    fresh.catch(() => {});
    const slow = new Promise((_, no) => setTimeout(no, 3000));
    try { return await Promise.race([fresh, slow]); }
    catch { return (await cache.match(e.request, { ignoreSearch: true })) || fresh; }
  })());
});
