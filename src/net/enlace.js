// ─── net/enlace.js · Rol A (Conexiones) ─────────────────────────────────────
// Mantiene vivo el enlace de un móvil (cámara o espectador) con la sala.
// En un pabellón la red falla: si se corta, se reintenta solo cada 3 s.
//
// Cómo se detecta un corte: los dos extremos se mandan un «latido» cada 2 s por
// el canal de datos. Si en 8 s no llega nada, el enlace se da por caído. Es más
// rápido que esperar a que WebRTC pase a «failed» (puede tardar 30 s).
// ────────────────────────────────────────────────────────────────────────────
import { crearPeer, explicarError } from './peer.js'

export const LATIDO_MS = 2000
export const SIN_LATIDO_MS = 8000
const ESPERA_MS = 3000
const APERTURA_MS = 12000 // Tiempo máximo de un intento antes de darlo por fallido
export const MAX_INTENTOS = 10

/** Vigila un canal de datos y llama a `alCaer` si el otro extremo se calla. */
export function vigilar(conn, alCaer) {
  let ultimo = Date.now()
  const alRecibir = () => { ultimo = Date.now() }
  conn.on('data', alRecibir)

  const reloj = setInterval(() => {
    if (conn.open) conn.send({ tipo: 'latido' })
    if (Date.now() - ultimo > SIN_LATIDO_MS) {
      parar()
      alCaer()
    }
  }, LATIDO_MS)

  function parar() {
    clearInterval(reloj)
    conn.off('data', alRecibir)
  }
  return parar
}

/** Si se pierde el servidor de señalización, vuelve a él sin cortar el vídeo. */
export function mantenerSenal(peer) {
  peer.on('disconnected', () => {
    setTimeout(() => {
      if (peer.disconnected && !peer.destroyed) peer.reconnect()
    }, ESPERA_MS)
  })
}

/**
 * Abre el enlace con la sala y lo mantiene.
 *   metadata   → datos que recibe el realizador ({ tipo, … })
 *   alAbrir    → (peer, datos) al conectar y en cada reconexión
 *   alMensaje  → mensajes del realizador
 *   alLlamada  → llamadas del realizador (emisión)
 *   alEstado   → { fase, intento, motivo }
 *                fase: 'conectando' | 'conectado' | 'reconectando' | 'perdido'
 * Devuelve { reintentar, cerrar }.
 */
export function crearEnlace({ sala, metadata, alAbrir, alMensaje, alLlamada, alEstado }) {
  let peer = null
  let intento = 0
  let cerrado = false
  let espera = null
  let limite = null
  let pararVigilancia = null

  function soltar() {
    clearTimeout(espera)
    clearTimeout(limite)
    pararVigilancia?.()
    pararVigilancia = null
    const viejo = peer
    peer = null // Los eventos del peer viejo ya no cuentan
    viejo?.destroy()
  }

  function caer(motivo) {
    soltar()
    if (cerrado) return
    intento += 1
    if (intento > MAX_INTENTOS) {
      alEstado?.({ fase: 'perdido', intento: MAX_INTENTOS, motivo })
      return
    }
    alEstado?.({ fase: 'reconectando', intento, motivo })
    espera = setTimeout(abrir, ESPERA_MS)
  }

  function abrir() {
    soltar()
    const mio = crearPeer()
    peer = mio
    let datos = null
    let conectado = false
    const vigente = () => peer === mio

    limite = setTimeout(() => {
      if (vigente() && !conectado) caer('No hay respuesta del realizador')
    }, APERTURA_MS)

    mantenerSenal(mio)

    mio.on('open', () => {
      if (!vigente() || datos) return // 'open' se repite al recuperar la señalización
      datos = mio.connect(sala, { metadata, reliable: true })
      datos.on('open', () => {
        if (!vigente()) return
        conectado = true
        intento = 0
        clearTimeout(limite)
        pararVigilancia = vigilar(datos, () => vigente() && caer('Se ha perdido la conexión'))
        alEstado?.({ fase: 'conectado', intento: 0, motivo: '' })
        alAbrir?.(mio, datos)
      })
      datos.on('data', (msg) => {
        if (vigente() && msg?.tipo !== 'latido') alMensaje?.(msg)
      })
      datos.on('close', () => vigente() && caer('Se ha cortado la conexión con el realizador'))
    })

    mio.on('call', (call) => vigente() && alLlamada?.(call))

    mio.on('error', (err) => {
      // Con el enlace abierto, un fallo de la señalización no corta el vídeo
      if (vigente() && !conectado) caer(explicarError(err))
    })
  }

  // Al cerrar la página, avisar al realizador en vez de desaparecer sin más.
  // Si el navegador la recupera de su caché (botón «atrás»), se vuelve a abrir.
  const alOcultar = () => soltar()
  const alVolver = (e) => { if (e.persisted && !cerrado) reintentar() }
  window.addEventListener('pagehide', alOcultar)
  window.addEventListener('pageshow', alVolver)

  function reintentar() {
    intento = 0
    alEstado?.({ fase: 'conectando', intento: 0, motivo: '' })
    abrir()
  }

  function cerrar() {
    cerrado = true
    window.removeEventListener('pagehide', alOcultar)
    window.removeEventListener('pageshow', alVolver)
    soltar()
  }

  reintentar()
  return { reintentar, cerrar }
}
