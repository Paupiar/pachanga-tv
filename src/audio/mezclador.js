// ─── audio/mezclador.js · Rol C (Repetición y audio) ────────────────────────
// Mezcla con Web Audio el sonido de la pista (el micro de una cámara) y el del
// comentarista (el micro del portátil):
//
//   cámara elegida ─► fader pista ────────┐
//                                         ├─► limitador ─► destino (emisión)
//   micro portátil ─► fader comentarista ─┘
//
// Nada se conecta a ctx.destination: si el portátil sonara por sus altavoces, el
// micro del comentarista lo recogería y habría eco.
// ────────────────────────────────────────────────────────────────────────────

const SUAVIZADO_S = 0.05 // Los cambios de volumen son graduales para que no haya «clics»
export const VOLUMEN_MAX = 1.5

export class Mezclador {
  constructor({ alCambiar } = {}) {
    this.alCambiar = alCambiar // Función que recibe { sonando, micro, silenciado, error }
    this.estado = { sonando: false, micro: 'apagado', silenciado: false, error: '' }
    this.volumenes = { pista: 0.8, comentarista: 1 }
    this.ctx = null
  }

  /** MediaStream con la mezcla, para añadirlo al vídeo que se emite. */
  get stream() {
    return this.destino?.stream ?? null
  }

  abrir() {
    const ctx = new AudioContext()
    this.ctx = ctx
    this.destino = ctx.createMediaStreamDestination()

    // Si la pista y el comentarista suben a la vez, evita que la suma sature
    const limitador = ctx.createDynamicsCompressor()
    limitador.threshold.value = -6
    limitador.ratio.value = 12
    limitador.attack.value = 0.003
    limitador.release.value = 0.25
    limitador.connect(this.destino)

    const crearFader = () => {
      const fader = ctx.createGain()
      fader.connect(limitador)
      return fader
    }
    this.faders = { pista: crearFader(), comentarista: crearFader() }

    // Un medidor por fuente y otro en la salida
    const crearMedidor = (nodo) => {
      const analizador = ctx.createAnalyser()
      analizador.fftSize = 1024
      nodo.connect(analizador)
      return { analizador, muestras: new Uint8Array(analizador.fftSize) }
    }
    this.medidores = {
      pista: crearMedidor(this.faders.pista),
      comentarista: crearMedidor(this.faders.comentarista),
      salida: crearMedidor(limitador),
    }

    this.pista = null // { stream, nodo } de la cámara que suena
    this.micro = null // { stream, nodo } del portátil
    this.aplicarVolumenes()

    // Los navegadores no dejan sonar a la web hasta que el usuario hace un gesto.
    // Vale cualquiera, no hace falta un botón propio.
    ctx.onstatechange = () => this.cambiar({ sonando: ctx.state === 'running' })
    this.reanudar = () => {
      if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => { })
    }
    document.addEventListener('click', this.reanudar)
    document.addEventListener('keydown', this.reanudar)
    this.reanudar()
  }

  cerrar() {
    document.removeEventListener('click', this.reanudar)
    document.removeEventListener('keydown', this.reanudar)
    this.apagarMicro()
    this.pista?.nodo.disconnect()
    this.pista = null
    this.ctx.onstatechange = null
    this.ctx.close()
    this.ctx = null
    this.destino = null
  }

  cambiar(parcial) {
    this.estado = { ...this.estado, ...parcial }
    this.alCambiar?.(this.estado)
  }

  /** Elige de qué cámara viene el sonido de la pista (null = ninguna). */
  setPista(stream) {
    if (!this.ctx || (this.pista?.stream ?? null) === stream) return
    this.pista?.nodo.disconnect()
    this.pista = null
    // Una cámara sin micro daría error al crear el nodo
    if (!stream?.getAudioTracks().length) return
    const nodo = this.ctx.createMediaStreamSource(stream)
    nodo.connect(this.faders.pista)
    this.pista = { stream, nodo }
  }

  /** `canal` es 'pista' o 'comentarista'; `valor` va de 0 a VOLUMEN_MAX. */
  setVolumen(canal, valor) {
    this.volumenes[canal] = valor
    this.aplicarVolumenes()
  }

  /** Para que el comentarista pueda hablar sin salir en antena. */
  silenciar(silenciado) {
    this.cambiar({ silenciado })
    this.aplicarVolumenes()
  }

  aplicarVolumenes() {
    if (!this.ctx) return
    const { pista, comentarista } = this.volumenes
    const poner = (fader, valor) => fader.gain.setTargetAtTime(valor, this.ctx.currentTime, SUAVIZADO_S)
    poner(this.faders.pista, pista)
    poner(this.faders.comentarista, this.estado.silenciado ? 0 : comentarista)
  }

  async encenderMicro() {
    const { ctx } = this
    if (!ctx || this.estado.micro !== 'apagado') return
    this.cambiar({ micro: 'abriendo', error: '' })
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Mientras se pedía permiso se ha podido cerrar el realizador
      if (this.ctx !== ctx) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const nodo = ctx.createMediaStreamSource(stream)
      nodo.connect(this.faders.comentarista)
      this.micro = { stream, nodo }
      // P. ej. si se desenchufan los auriculares. No salta cuando lo paramos nosotros
      stream.getAudioTracks()[0].onended = () => {
        this.apagarMicro()
        this.cambiar({ error: 'El micro se ha desconectado' })
      }
      this.cambiar({ micro: 'encendido' })
    } catch (err) {
      console.error(err)
      if (this.ctx !== ctx) return
      this.cambiar({
        micro: 'apagado',
        error: err.name === 'NotAllowedError'
          ? 'Has denegado el permiso del micro. Actívalo en el navegador.'
          : 'No se ha podido abrir el micro',
      })
    }
  }

  apagarMicro() {
    this.micro?.nodo.disconnect()
    this.micro?.stream.getTracks().forEach((t) => t.stop())
    this.micro = null
    this.cambiar({ micro: 'apagado' })
  }

  /** Pico actual de 'pista', 'comentarista' o 'salida', de 0 a 1. */
  nivel(canal) {
    if (!this.ctx) return 0
    const { analizador, muestras } = this.medidores[canal]
    analizador.getByteTimeDomainData(muestras) // 128 es el silencio
    let pico = 0
    for (const m of muestras) pico = Math.max(pico, Math.abs(m - 128) / 128)
    return pico
  }
}
