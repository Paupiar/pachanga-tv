// ─── net/peer.js · Rol A (Conexiones) ───────────────────────────────────────
// Todo lo relacionado con PeerJS vive aquí, para que el resto de la app no
// tenga que saber cómo funciona la conexión.
// ────────────────────────────────────────────────────────────────────────────
import { Peer } from 'peerjs'

// Servidores ICE. STUN sirve para descubrir la IP pública de cada dispositivo.
// TURN hace de intermediario cuando la red bloquea la conexión directa (wifi de
// pabellón, eduroam, algunas operadoras). VITE_TURN_URL admite varias URL
// separadas por comas (p. ej. UDP, TCP y TLS por el puerto 443).
const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }]
const urlsTurn = (import.meta.env.VITE_TURN_URL ?? '').split(',').map((u) => u.trim()).filter(Boolean)
if (urlsTurn.length > 0) {
  iceServers.push({
    urls: urlsTurn,
    username: import.meta.env.VITE_TURN_USER,
    credential: import.meta.env.VITE_TURN_PASS,
  })
}

// Para probar el TURN sin una red restrictiva: añadiendo ?relay=1 a la URL se
// prohíbe la conexión directa. Si aun así se ve el vídeo, el TURN funciona.
const forzarRelay = new URLSearchParams(window.location.search).get('relay') === '1'

// Prefijo para que los ID de sala sean reconocibles (pachanga-ab12cd).
const PREFIJO = 'pachanga-'

function idAleatorio() {
  return PREFIJO + Math.random().toString(36).slice(2, 8)
}

/**
 * Crea un Peer. Si se pasa un id lo usa (el realizador crea la sala con un id
 * corto); si no, PeerJS asigna uno (cámaras y espectadores).
 */
export function crearPeer(id) {
  return new Peer(id, {
    config: { iceServers, iceTransportPolicy: forzarRelay ? 'relay' : 'all' },
  })
}

// Guarda un id en la pestaña para conservarlo al recargar la página.
function idGuardado(clave, crear) {
  const guardado = sessionStorage.getItem(clave)
  if (guardado) return guardado
  const nuevo = crear()
  sessionStorage.setItem(clave, nuevo)
  return nuevo
}

/** Id corto y legible de la sala. Se conserva si el realizador recarga. */
export function idDeSala() {
  return idGuardado('pachanga-sala', idAleatorio)
}

/** Olvida la sala guardada y crea otra. */
export function nuevoIdDeSala() {
  sessionStorage.removeItem('pachanga-sala')
  return idDeSala()
}

/** Id fijo de este móvil, para que al reconectar siga siendo la misma cámara. */
export function idDeCamara() {
  return idGuardado('pachanga-camara', () => Math.random().toString(36).slice(2, 10))
}

/** URL que se pone en el QR para que un móvil entre como cámara. */
export function urlCamara(sala) {
  return `${window.location.origin}/camara?sala=${encodeURIComponent(sala)}`
}

/** URL que se comparte con la familia para ver el partido. */
export function urlEspectador(sala) {
  return `${window.location.origin}/ver?sala=${encodeURIComponent(sala)}`
}

/** Mensaje de error comprensible a partir de un error de PeerJS. */
export function explicarError(err) {
  switch (err?.type) {
    case 'peer-unavailable':
      return 'No se encuentra la sala. ¿Está abierto el realizador?'
    case 'network':
    case 'server-error':
    case 'socket-error':
      return 'Problema de red. Comprueba la conexión a internet.'
    case 'unavailable-id':
      return 'Ese id de sala ya está en uso. Recarga la página.'
    case 'browser-incompatible':
      return 'Este navegador no es compatible con WebRTC.'
    default:
      return `Error de conexión (${err?.type ?? 'desconocido'})`
  }
}
