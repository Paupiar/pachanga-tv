// ─── net/calidad.js · Rol A (Conexiones) ────────────────────────────────────
// Mide la calidad de las conexiones con RTCPeerConnection.getStats().
// Los contadores de WebRTC son acumulados, así que hay que restar la medida
// anterior para saber qué ha pasado en los últimos segundos.
// ────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react'

const CADA_MS = 2000

/** Verde, amarillo o rojo según los paquetes perdidos y los fps. */
export function semaforo({ perdida, fps }) {
  if (perdida > 5 || fps < 10) return 'rojo'
  if (perdida > 1 || fps < 20) return 'amarillo'
  return 'verde'
}

/** ¿El vídeo va directo o pasa por el servidor TURN (candidato «relay»)? */
function rutaDe(stats) {
  let par = null
  stats.forEach((s) => {
    if (s.type === 'transport' && s.selectedCandidatePairId) par = stats.get(s.selectedCandidatePairId)
  })
  // Firefox no publica «transport»: se busca el par en uso
  if (!par) stats.forEach((s) => { if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') par = s })
  if (!par) return null
  const tipos = [stats.get(par.localCandidateId), stats.get(par.remoteCandidateId)].map((c) => c?.candidateType)
  return tipos.includes('relay') ? 'TURN' : 'directa'
}

/** Compara dos informes del vídeo ('inbound-rtp' u 'outbound-rtp'). */
export function comparar(antes, ahora) {
  const segundos = (ahora.timestamp - antes.timestamp) / 1000
  if (segundos <= 0) return null
  const bytes = (s) => s.bytesReceived ?? s.bytesSent ?? 0
  const fotogramas = (s) => s.framesDecoded ?? s.framesEncoded ?? 0
  const recibidos = (ahora.packetsReceived ?? 0) - (antes.packetsReceived ?? 0)
  const perdidos = Math.max(0, (ahora.packetsLost ?? 0) - (antes.packetsLost ?? 0))
  return {
    kbps: Math.max(0, Math.round(((bytes(ahora) - bytes(antes)) * 8) / 1000 / segundos)),
    fps: Math.max(0, Math.round((fotogramas(ahora) - fotogramas(antes)) / segundos)),
    perdida: recibidos + perdidos > 0 ? (100 * perdidos) / (recibidos + perdidos) : 0,
    ancho: ahora.frameWidth ?? 0,
    alto: ahora.frameHeight ?? 0,
  }
}

async function leer(pc, tipo) {
  const stats = await pc.getStats()
  let video = null
  stats.forEach((s) => { if (s.type === tipo && s.kind === 'video') video = s })
  return { video, ruta: rutaDe(stats) }
}

/**
 * Mide cada 2 s las cámaras (lo que llega) y los espectadores (lo que sale).
 * `llamadas` y `emisora` no cambian de identidad durante la sesión.
 */
export function useCalidad(llamadas, emisora) {
  const [calidad, setCalidad] = useState({ camaras: {}, subidaKbps: 0 })

  useEffect(() => {
    const anteriores = new WeakMap() // RTCPeerConnection -> último informe
    let midiendo = false
    let parado = false

    async function medir(pc, tipo) {
      if (!pc || pc.connectionState === 'closed') return null
      const { video, ruta } = await leer(pc, tipo)
      if (!video) return null
      const antes = anteriores.get(pc)
      anteriores.set(pc, video)
      const datos = antes && comparar(antes, video)
      return datos && { ...datos, ruta }
    }

    const reloj = setInterval(async () => {
      if (midiendo) return
      midiendo = true
      try {
        const camaras = {}
        for (const [id, call] of llamadas) {
          const datos = await medir(call.peerConnection, 'inbound-rtp')
          if (datos) camaras[id] = { ...datos, color: semaforo(datos) }
        }
        let subidaKbps = 0
        for (const { call } of emisora.espectadores.values()) {
          subidaKbps += (await medir(call?.peerConnection, 'outbound-rtp'))?.kbps ?? 0
        }
        if (!parado) setCalidad({ camaras, subidaKbps })
      } catch (err) {
        console.warn('No se ha podido medir la calidad', err)
      } finally {
        midiendo = false
      }
    }, CADA_MS)

    return () => {
      parado = true
      clearInterval(reloj)
    }
  }, [llamadas, emisora])

  return calidad
}
