// ─── sw.js · Rol D (Producto) ───────────────────────────────────────────────
// Service worker de la PWA. Guarda solo la «carcasa» (HTML, JS, CSS, iconos)
// para que la app abra rápido y también sin red. El directo no pasa por aquí:
// WebRTC y PeerJS van por su cuenta y siempre necesitan conexión.
// ────────────────────────────────────────────────────────────────────────────
// Hay que subir el número si cambia un archivo sin hash, como los iconos
const CACHE = 'pachanga-v2'
const FIJOS = ['/manifest.webmanifest', '/iconos/icono.svg', '/iconos/icono-192.png']

// Vite pone un hash en los nombres de /assets, así que se leen del propio HTML
async function guardarCarcasa() {
  const cache = await caches.open(CACHE)
  const respuesta = await fetch('/', { cache: 'no-cache' })
  if (!respuesta.ok) throw new Error('No se ha podido guardar la portada')
  const html = await respuesta.clone().text()
  const recursos = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((r) => r[1])
  await cache.put('/', respuesta)
  await cache.addAll([...FIJOS, ...recursos])
  // Las letras solo aparecen dentro del CSS
  for (const ruta of recursos.filter((r) => r.endsWith('.css'))) {
    const css = await (await cache.match(ruta, { ignoreVary: true })).text()
    await cache.addAll([...css.matchAll(/url\((\/assets\/[^)]+\.woff2)\)/g)].map((r) => r[1]))
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(guardarCarcasa().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  )
})

// Páginas: primero la red, para tener siempre la última versión publicada.
// Todas las rutas son el mismo index.html, así que basta con guardar «/».
async function pagina(peticion) {
  const cache = await caches.open(CACHE)
  try {
    const respuesta = await fetch(peticion)
    if (respuesta.ok) await cache.put('/', respuesta.clone())
    return respuesta
  } catch {
    return (await cache.match('/', { ignoreVary: true })) ?? Response.error()
  }
}

// Archivos con hash e iconos: no cambian, así que primero la caché
async function recurso(peticion) {
  const cache = await caches.open(CACHE)
  // Sin ignoreVary no coincide si el servidor responde con «Vary: Origin»
  const guardado = await cache.match(peticion, { ignoreVary: true })
  if (guardado) return guardado
  const respuesta = await fetch(peticion)
  if (respuesta.ok) await cache.put(peticion, respuesta.clone())
  return respuesta
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (e.request.mode === 'navigate') e.respondWith(pagina(e.request))
  else if (/^\/(assets|iconos)\//.test(url.pathname)) e.respondWith(recurso(e.request))
})
