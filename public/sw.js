const CACHE_NAME = 'colheita-estaticos-v3';

const CORE_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/sprites/ground/empty.png',
  '/sprites/ground/dry.png',
  '/sprites/ground/watered.png',
  '/sprites/ground/cover_green.png',
  '/sprites/ground/weed.png',
  '/sprites/ground/pest.png',
  '/sprites/ground/withered.png',
  '/sprites/props/house.png',
  '/sprites/props/fence_h.png',
  '/sprites/props/fence_v.png',
  '/sprites/props/sign.png',
  '/sprites/props/chest.png',
  '/sprites/tools/inspect.png',
  '/sprites/tools/shovel.png',
  '/sprites/tools/bag.png',
  '/sprites/tools/water.png',
  '/sprites/tools/weed_remover.png',
  '/sprites/tools/pesticide.png',
  '/sprites/tools/glove.png',
  '/sprites/hud/coin.png',
  '/sprites/hud/xp.png',
  '/sprites/hud/popularity.png',
  '/sprites/hud/shop.png',
  '/sprites/hud/warehouse.png',
  '/sprites/hud/neighbors.png',
  '/sprites/hud/decor.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => undefined))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/sprites/') ||
    url.pathname.startsWith('/icons/');

  if (isStaticAsset) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // Network-first for HTML/navigation so updates land smoothly
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && event.request.mode === 'navigate') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
        }
        return response;
      })
      .catch(() => caches.match('/'))
  );
});
