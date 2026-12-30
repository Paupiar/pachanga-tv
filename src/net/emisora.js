// ─── net/emisora.js · Rol A (Conexiones) ────────────────────────────────────
// Reparte la salida del realizador entre los espectadores. Cada espectador
// abre un canal de datos y pide «quiero-ver»; la emisora le responde con una
// llamada PeerJS que lleva la salida (vídeo del canvas + audio mezclado).
// ────────────────────────────────────────────────────────────────────────────

import { vigilar } from './enlace.js'

// El portátil envía un vídeo a cada espectador, así que la subida y la CPU
// crecen con cada uno. Se puede cambiar con VITE_MAX_ESPECTADORES.
export const MAX_ESPECTADORES = Number(import.meta.env.VITE_MAX_ESPECTADORES) || 5

export class Emisora {
  constructor({ maximo = MAX_ESPECTADORES, alCambiar } = {}) {
    this.maximo = maximo
    this.alCambiar = alCambiar // Función que recibe el número de espectadores
    this.salida = null // MediaStream que se emite
    this.espectadores = new Map() // id del peer -> { conn, call }
  }

  /**
   * Cambia lo que se emite. Se puede llamar en cualquier momento, por ejemplo
   * cuando esté lista la pista de audio del mezclador:
   *   setSalida(new MediaStream([...video.getVideoTracks(), ...audio.getAudioTracks()]))
   */
  setSalida(stream) {
    this.salida = stream
    for (const id of this.espectadores.keys()) this.actualizar(id)
  }

  /** Registra el canal de datos de un espectador y espera a que pida ver. */
  atender(peer, conn) {
    conn.on('data', (msg) => {
      if (msg?.tipo !== 'quiero-ver') return
      if (!this.espectadores.has(conn.peer) && this.espectadores.size >= this.maximo) {
        conn.send({ tipo: 'sala-llena', maximo: this.maximo })
        return
      }
      this.espectadores.set(conn.peer, { peer, conn, call: null })
      this.alCambiar?.(this.espectadores.size)
      this.llamar(conn.peer)
    })
    let parar = null
    conn.on('open', () => {
      parar = vigilar(conn, () => { this.quitar(conn); conn.close() })
    })
    conn.on('close', () => { parar?.(); this.quitar(conn) })
    conn.on('error', () => this.quitar(conn))
  }

  llamar(id) {
    const espectador = this.espectadores.get(id)
    if (!espectador || !this.salida) return
    espectador.call?.close()
    espectador.call = espectador.peer.call(id, this.salida, { metadata: { tipo: 'emision' } })
  }

  // Si el espectador ya recibe una pista de cada tipo, se sustituyen sin cortar
  // (replaceTrack). Si hay una pista nueva (p. ej. el audio), se vuelve a llamar.
  actualizar(id) {
    const { call } = this.espectadores.get(id)
    const emisores = call?.peerConnection?.getSenders().filter((s) => s.track) ?? []
    const pistas = this.salida?.getTracks() ?? []
    const mismosTipos =
      emisores.length === pistas.length &&
      pistas.every((p) => emisores.some((s) => s.track.kind === p.kind))

    if (!mismosTipos) {
      this.llamar(id)
      return
    }
    for (const pista of pistas) {
      emisores
        .find((s) => s.track.kind === pista.kind)
        .replaceTrack(pista)
        .catch(() => this.llamar(id))
    }
  }

  quitar(conn) {
    const espectador = this.espectadores.get(conn.peer)
    if (espectador?.conn !== conn) return
    this.espectadores.delete(conn.peer)
    espectador.call?.close()
    this.alCambiar?.(this.espectadores.size)
  }
}
