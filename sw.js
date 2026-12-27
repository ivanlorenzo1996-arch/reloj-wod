/* Copia la app entera al instalarse y la sirve desde el móvil. Si cambias algún archivo, cambia también V. */
const V = 'reloj-wod-8b9b1c04c3';
const FILES = ['./', 'style.css', 'pwa.js', 'engine.js', 'app.js', 'archivo.woff2', 'manifest.webmanifest', 'pesa-180.png', 'pesa-192.png', 'pesa-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('reloj-wod-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
