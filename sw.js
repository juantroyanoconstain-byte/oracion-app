// Service worker: guarda la app en el teléfono para que abra al instante y funcione sin conexión.
// Al publicar una versión nueva, cambia VERSION para que los teléfonos descarguen los archivos nuevos.
const VERSION = '0.1.2'
const CACHE = 'orar-y-amar-' + VERSION
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/config.js', './js/calendario.js', './js/santoral.js', './js/biblia.js', './js/almacen.js',
  './js/ordo.js', './js/cripto.js', './js/horas.js', './js/fuentes.js',
  './data/lecturas-2027.json', './data/dh-ccc.json', './data/ccc-paginas.json', './data/intenciones.json',
  './icons/icono.svg', './icons/icono-192.png', './icons/icono-512.png', './icons/icono-maskable-512.png',
]

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))))
})

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('orar-y-amar-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// La página pide activar la versión nueva cuando la persona toca «Actualizar»
self.addEventListener('message', e => { if (e.data === 'activar') self.skipWaiting() })

self.addEventListener('fetch', e => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).catch(() => {
      if (req.mode === 'navigate') return caches.match('./index.html')
      return Response.error()
    })),
  )
})
