/* Offline support: newest version when online, last good copy otherwise.
   GitHub Pages apps share one cache storage, so only touch our own prefix.

   Releasing: raise V here and every ?v= in index.html together (tests.js checks this).
   Versioned addresses stop a new page from ever loading an old script. */
const V = 45;
const CACHE = 'workout-v' + V;
const FILES = ['./', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  ...['catalog.js', 'engine.js', 'themes.js', 'pictos.js', 'store.js', 'demo.js'].map(f => `${f}?v=${V}`)];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('workout-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (url.searchParams.has('v')) {               // versioned files never change
      const hit = await cache.match(e.request);
      if (hit) return hit;
    }
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    fresh.catch(() => {});
    const slow = new Promise((_, no) => setTimeout(no, 3000));
    try { return await Promise.race([fresh, slow]); }
    catch {
      const page = e.request.mode === 'navigate' && /\/(index\.html)?$/.test(url.pathname) ? await cache.match('./') : null;
      return (await cache.match(e.request)) || page || fresh;
    }
  })());
});
