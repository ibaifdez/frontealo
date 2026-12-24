// Solo guarda la propia app; la música y las portadas siempre vienen de la red.
const C = 'frontealo-1', F = ['./', 'css/app.css', 'js/main.js', 'js/store.js', 'js/sources.js', 'js/player.js', 'manifest.webmanifest', 'icons/marca.png', 'icons/favicon.png', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('frontealo-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put(e.request, c))); } return r; })
    .catch(async () => await caches.match(e.request) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
