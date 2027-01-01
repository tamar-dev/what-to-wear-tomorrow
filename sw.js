// שומר את קבצי האתר לשימוש בלי רשת. קודם רשת, ואם אין: העותק השמור.
// נתוני מזג אוויר אינם עוברים כאן.
const V = '?v=5'; // אותו מספר בכל הקבצים. ראו README
const CACHE = 'malilbosh-shell-5';
const FILES = ['./', ...['style.css', 'app.js', 'art.js', 'engine.js', 'place.js', 'store.js', 'text.js', 'thresholds.js', 'weather.js'].map((f) => f + V),
  'manifest.webmanifest', 'fonts/fredoka-1.woff2', 'fonts/fredoka-2.woff2', 'icons/icon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('malilbosh-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = () => cache.match(e.request).then((r) => r ?? (e.request.mode === 'navigate' ? cache.match('./') : undefined));
    try {
      const res = await fetch(e.request, { signal: AbortSignal.timeout(4000) });
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      const r = await saved();
      if (r) return r;
      throw err;
    }
  })());
});
