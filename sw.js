/* Rutas de Dirección de Arte: guarda todas las páginas para usarlas sin conexión.
   Si cambias el contenido, sube el número de VERSION para que los teléfonos descarguen lo nuevo. */
const VERSION = 'rutas-da-v27';
const ARCHIVOS = [
  "./",
  "./cierre-unidad-1.html",
  "./cierre-unidad-2.html",
  "./cierre-unidad-3.html",
  "./entregas.html",
  "./index.html",
  "./ruta-01.html",
  "./ruta-02.html",
  "./ruta-03.html",
  "./ruta-04.html",
  "./ruta-05.html",
  "./ruta-06.html",
  "./ruta-07.html",
  "./ruta-08.html",
  "./ruta-09.html",
  "./ruta-10.html",
  "./ruta-11.html",
  "./ruta-12.html",
  "./ruta-13.html",
  "./ruta-14.html",
  "./ruta-15.html",
  "./ruta-16.html",
  "./ruta-17.html",
  "./ruta-18.html",
  "./ruta-19.html",
  "./ruta-20.html",
  "./ruta-21.html",
  "./ruta-22.html",
  "./ruta-23.html",
  "./ruta-24.html",
  "./ruta-25.html",
  "./ruta-26.html",
  "./ruta-27.html",
  "./ruta-28.html",
  "./ruta-29.html",
  "./ruta-30.html",
  "./ruta-31.html",
  "./ruta-32.html",
  "./ruta-33.html",
  "./ruta-34.html",
  "./ruta-35.html",
  "./ruta-36.html",
  "./ruta-37.html",
  "./ruta-38.html",
  "./ruta-39.html",
  "./ruta-40.html",
  "./ruta-41.html",
  "./ruta-42.html",
  "./ruta-43.html",
  "./ruta-44.html",
  "./ruta-45.html",
  "./ruta-46.html",
  "./ruta-47.html",
  "./ruta-48.html",
  "./manifest.webmanifest",
  "./calendario.js",
  "./rutas-estado.js",
  "./solicitudes.js",
  "./evaluacion.html",
  "./evaluacion.js",
  "./evaluacion-datos.js",
  "./logo-ute.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-512.png",
  "./icons/icon.svg"
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Páginas: primero la red (para ver cambios), si no hay conexión, la copia guardada.
    if (req.mode === 'navigate') {
      e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
      return;
    }
    // Scripts y manifiesto: primero la red, para que los cambios lleguen sin pasos extra.
    if (/\.(js|webmanifest)$/.test(url.pathname)) {
      e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; })
        .catch(() => caches.match(req, { ignoreSearch: true })));
      return;
    }
    e.respondWith(caches.match(req).then(r => r || fetch(req)));
    return;
  }
  // Tipografía de Google Fonts: se guarda la primera vez que se descarga.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSION).then(c => c.match(req).then(r => r || fetch(req).then(n => { c.put(req, n.clone()); return n; }))));
  }
});
