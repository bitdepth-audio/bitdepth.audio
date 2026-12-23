const VERSION = 'frostlight-v1';
const CACHE = `${VERSION}-core`;
const CORE = [
  './',
  './holiday.css',
  './village.css?v=9',
  './festival/style.css?v=6',
  './render.js?v=w2',
  './play.js?v=allages1',
  './world.js?v=rq1',
  './snowflakes.js',
  './festival/stages.js?v=10',
  './season.js?v=1',
  './store.js',
  './scheduler.js',
  './elves.js',
  './world-rules.js',
  './game.js?v=allages1',
  './guide.js',
  './quests.js',
  './daily.mjs',
  './festival/builders.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('frostlight-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

async function update(cache, request) {
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
  } catch {}
}

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (request.mode === 'navigate' || /\/holiday\/$/.test(path) || path.endsWith('/holiday/index.html')) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) (await caches.open(CACHE)).put('./', response.clone());
        return response;
      } catch {
        return (await caches.open(CACHE)).match('./');
      }
    })());
    return;
  }
  if (!/\.(?:js|mjs|css)$/.test(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE), cached = await cache.match(request);
    if (cached) {
      event.waitUntil(update(cache, request));
      return cached;
    }
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  })());
});
