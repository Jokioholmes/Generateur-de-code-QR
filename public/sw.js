const CACHE_NAME = 'qr-atelier-v2';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icons/icon-192.png', './icons/icon-512.png'];

async function precacheApp() {
  const cache = await caches.open(CACHE_NAME);
  const indexResponse = await fetch('./index.html');
  if (!indexResponse.ok) throw new Error('Unable to precache the app shell');
  const html = await indexResponse.clone().text();
  await cache.put('./index.html', indexResponse);
  await cache.addAll(APP_SHELL.filter((path) => path !== './index.html'));

  // Vite fingerprints its JS/CSS filenames. Discover them from the built HTML
  // so the very first visit is already sufficient for offline use.
  const assets = [...html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"']+)["']/g)]
    .map((match) => match[1]);
  if (assets.length) await cache.addAll(assets);
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheApp().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html').then((response) => response || caches.match('./'))),
    );
    return;
  }

  event.respondWith(
    // Vite's development/preview server varies responses by Origin, while
    // precache requests and crossorigin script tags do not always send the
    // same Origin header. These are same-origin static assets, so Vary must
    // not prevent the precached response from being used offline.
    caches.match(event.request, { ignoreVary: true }).then((cached) => cached || fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    })),
  );
});
