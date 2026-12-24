// Guarda la propia app y la librería de cuentas; la música siempre viene de la red y las portadas se guardan aparte.
const C = 'frontealo-26', F = ['./', 'abrir.html', 'css/app.css', 'js/main.js', 'js/store.js', 'js/sources.js', 'js/player.js', 'js/cuenta.js', 'js/fusion.js', 'js/config.js', 'js/importar.js', 'js/listas.js', 'js/descargas.js', 'js/drive.js', 'js/encuadre.js', 'js/catalogo.js', 'flotante.html', 'js/bajador.js', 'manifest.webmanifest', 'icons/marca.png', 'icons/favicon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/pantera.jpg'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('frontealo-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  // Librería de cuentas: tiene versión fija, así que basta con guardarla una vez.
  if (e.request.url.startsWith('https://www.gstatic.com/firebasejs/')) return e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put(e.request, c))); } return r; })));
  // Portadas: se guardan para que las canciones descargadas las tengan sin conexión.
  if (e.request.url.startsWith('https://cdn-images.dzcdn.net/')) return e.respondWith(caches.open('portadas').then(async c => await c.match(e.request.url) || fetch(e.request.url, { mode: 'cors', credentials: 'omit' }).then(r => { if (r.ok) e.waitUntil(c.put(e.request.url, r.clone())); return r; })));
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put(e.request, c))); } return r; })
    .catch(async () => await caches.match(e.request) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
