import { pintarCortinilla, pintarRotuloRepeticion } from './rotulos.js'

const CORTINILLA_MS = 900

// El fuente de letras que se usará en nuestro canvas
const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

// La función para dibujar el video dentro de canvas
export function dibujarCubrir(ctx, fuente, w, h) {
  // El ancho y el alto del lienzo
  const sw = fuente.videoWidth || fuente.width
  const sh = fuente.videoHeight || fuente.height

  if (!sw || !sh) return false // Si ancho o alto valen 0, deja de dibujar

  // Calcular cuánto hay que agrandar o encoger el vídeo para encajar
  const escala = Math.max(w / sw, h / sh)

  // Calculamos el ancho y el alto finales
  const dw = sw * escala
  const dh = sh * escala

  // Dibujar el vídeo en el lienzo
  ctx.drawImage(fuente, (w - dw) / 2, (h - dh) / 2, dw, dh)

  return true
}

export class Compositor {
  constructor(canvas, { fps = 30 } = {}) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.fps = fps

    this.fuentes = new Map() // id -> { video, stream }
    this.estado = { camaraActivaId: null } // Estado actual del compositor

    this.transicion = null
    this.repeticion = null // { pintar, camara, alAcabar } mientras se emite una repetición
    this.cortinilla = null // { inicio, alTapar }
    this.raf = null
    this.capas = new Map() // nombre -> función que pinta encima del vídeo (marcador, rótulos…)

    // Comprobar si el navegador soporta la función de captureStream
    this.stream = typeof canvas.captureStream === 'function' ? canvas.captureStream(fps) : null

    // Los <video> que leen los streams tienen que estar en el DOM para que el navegador siga decodificando
    this.contenedor = document.createElement('div')

    // Lo escondemos fuera de la pantalla (cambiando display, algunos navegadores dejan de codificar el vídeo)
    this.contenedor.setAttribute('aria-hidden', 'true')
    this.contenedor.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;overflow:hidden;opacity:0.01;pointer-events:none'

    document.body.appendChild(this.contenedor)

    this.animar = this.animar.bind(this)
    this.activo = false
    this.intervalo = null

    // La función que se ejecuta cuando el usuario minimice el navegador o cambie a otra pestaña
    this.alCambiarVisibilidad = () => {
      if (!this.activo) return

      // Cuando la pestaña no se está viendo en pantalla 
      if (document.hidden) {
        // Si había hay un requestAnimationFrame pendiente, lo cancela y borra su referencia
        if (this.raf) {
          cancelAnimationFrame(this.raf)
          this.raf = null
        }

        // Si no había un temporizador activo
        if (!this.intervalo) {
          // Calculamos cada cuántos milisegundos toca dibujar un fotograma
          const ms = Math.max(10, Math.round(1000 / this.fps))

          // Arrancar el temporizador
          this.intervalo = setInterval(() => {
            if (this.activo) this.dibujar(performance.now())
          }, ms)
        }
        // Cuando el usuario vuelve a la pestaña
      } else {
        // Si estaba usando el temporizador, lo detiene
        if (this.intervalo) {
          clearInterval(this.intervalo)
          this.intervalo = null
        }
        // Si no estaba corriendo requestAnimationFrame, lo vuelve a arrancar
        if (!this.raf) this.raf = requestAnimationFrame(this.animar)
      }
    }
  }

  iniciar() {
    if (this.activo) return // Si ya estaba encendido, no hace nada

    this.activo = true // Lo marca como encendido
    this.dibujar(performance.now()) // Dibuja el primer fotograma al instante

    // Empieza a escuchar si la pestaña pasa a segundo plano o vuelve
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad)

    // Si la pestaña está oculta, llama la función alCambiarVisibilidad
    if (document.hidden) this.alCambiarVisibilidad()
    // Si está visible y no hay animación activa, arranca el bucle de requestAnimationFrame
    else if (!this.raf) this.raf = requestAnimationFrame(this.animar)
  }

  // Hacemos una limpieza para apagar todo
  detener() {
    this.activo = false
    document.removeEventListener('visibilitychange', this.alCambiarVisibilidad)

    if (this.intervalo) {
      clearInterval(this.intervalo)
      this.intervalo = null
    }

    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = null

    // detiene todas las pistas de vídeo
    this.stream?.getTracks().forEach((pista) => pista.stop())

    // Recorre todas las cámaras guardadas
    for (const fuente of this.fuentes.values()) {
      fuente.video.pause()
      fuente.video.srcObject = null
      fuente.video.remove()
    }

    this.fuentes.clear()
    this.contenedor.remove()
    this.transicion = null
    this.repeticion = null
    this.cortinilla = null
  }

  // Devuelve los id de todas las cámaras guardadas
  // ej. ['cam1', 'cam2']
  idsFuentes() {
    return Array.from(this.fuentes.keys())
  }

  setFuente(id, stream) {
    const actual = this.fuentes.get(id)

    // Buscamos si ya teníamos una cámara guardada con ese id
    if (actual && actual.stream === stream) return
    // Si existe el id pero con un stream distinto, quitamos la antigua
    if (actual) this.quitarFuente(id)

    // Crear una nueva etiqueta <video>
    const video = document.createElement('video')
    video.muted = true
    video.defaultMuted = true
    video.playsInline = true
    video.autoplay = true
    video.dataset.fuente = id
    video.srcObject = stream

    this.contenedor.appendChild(video) // Añadir al <div> oculto para que el navegador la decodifique
    video.play().catch(() => { }) // Reproducir
    this.fuentes.set(id, { video, stream }) // Guardar en el diccionario
  }

  quitarFuente(id) {
    const fuente = this.fuentes.get(id) // Busca la cámara por su id
    if (!fuente) return // Si no existe, no hace nada

    // Si existe, hacer una limpieza
    fuente.video.pause()
    fuente.video.srcObject = null
    fuente.video.remove()
    this.fuentes.delete(id)
  }

  // Método para obtener el <video> de una cámara concreta por su id
  getVideo(id) {
    return this.fuentes.get(id)?.video ?? null
  }

  // Añade (o quita, con null) una capa que se pinta sobre el vídeo en cada fotograma
  setCapa(nombre, pintar) {
    if (pintar) this.capas.set(nombre, pintar)
    else this.capas.delete(nombre)
  }

  // Método para cambiar el estado y activar la transición
  setEstado(parcial) {
    // El objeto nuevo que mezcla el estado anterior con los cambios recibidos
    const nuevo = { ...this.estado, ...parcial }

    // cambiaCamara solo es true si:
    // Ahora hay una cámara activa + antes también había una cámara activa + la nueva es distinta de la anterior
    const cambiaCamara =
      nuevo.camaraActivaId &&
      this.estado.camaraActivaId &&
      nuevo.camaraActivaId !== this.estado.camaraActivaId

    // Hacemos la transición
    // (durante una repetición no: el plano nuevo se verá al volver al directo)
    if (cambiaCamara && !this.repeticion) this.dispararTransicion()
    this.estado = nuevo
  }

  // Emite una repetición en lugar del directo, con cortinilla y rótulo.
  //   pintar(ctx, w, h, ahora) → pinta el fotograma que toque y devuelve false
  //     cuando ha terminado (se le sigue llamando hasta que la cortinilla tapa)
  //   camara   → nombre que sale en el rótulo, p. ej. «Cam 2»
  //   alAcabar → se llama al volver al directo
  iniciarRepeticion({ pintar, camara = '', alAcabar }) {
    this.lanzarCortinilla(() => {
      const anterior = this.repeticion
      this.repeticion = { pintar, camara, alAcabar, terminando: false }
      anterior?.alAcabar?.()
    })
  }

  // Vuelve al directo (sola al acabar, o con el botón «Volver al directo»)
  terminarRepeticion() {
    // Ya está volviendo. Sin esto, la segunda llamada (dibujar la repite en cada
    // fotograma) resolvería la cortinilla de salida antes de que tape la imagen
    if (this.repeticion?.terminando) return
    this.resolverCortinilla() // Por si se pulsa mientras está entrando
    if (!this.repeticion) return
    this.repeticion.terminando = true
    this.lanzarCortinilla(() => {
      const { alAcabar } = this.repeticion
      this.repeticion = null
      alAcabar?.()
    })
  }

  // `alTapar` se ejecuta cuando la cortinilla cubre toda la imagen
  lanzarCortinilla(alTapar) {
    this.resolverCortinilla()
    this.cortinilla = { inicio: performance.now(), alTapar }
  }

  // Ejecuta el cambio pendiente de la cortinilla, una sola vez
  resolverCortinilla() {
    const alTapar = this.cortinilla?.alTapar
    if (!alTapar) return
    this.cortinilla.alTapar = null
    alTapar()
  }

  // Congela el fotograma actual para fundirlo suavemente con el plano nuevo
  dispararTransicion(duracion = 420) {
    // Hacemos una foto congelada
    const snapshot = document.createElement('canvas')
    snapshot.width = this.canvas.width
    snapshot.height = this.canvas.height
    snapshot.getContext('2d').drawImage(this.canvas, 0, 0)

    // Guardar esa foto, el instante que ha empezado y la duración
    this.transicion = { snapshot, inicio: performance.now(), duracion }
  }

  animar(ahora) {
    if (!this.activo) return // Si no está activo, se detiene

    this.dibujar(ahora) // Calcula el progreso de las transiciones
    // Solicitamos el siguiente ciclo de renderizado
    this.raf = requestAnimationFrame(this.animar)
  }

  // Dibujar la pantalla de espera
  dibujarFondo(ctx, w, h) {
    const s = w / 1280 // Factor de escala para adptar los tamaños del texto

    // Degradado diagonal del fondo
    const degradado = ctx.createLinearGradient(0, 0, w, h)
    degradado.addColorStop(0, '#111b3d')
    degradado.addColorStop(1, '#070b18')
    ctx.fillStyle = degradado
    ctx.fillRect(0, 0, w, h)

    // Centrar los textos horizontalmente y verticalmente
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    // Dibujar "PACHANGA TV"
    ctx.fillStyle = 'rgba(232, 236, 245, .8)'
    ctx.font = `800 ${Math.round(52 * s)}px ${FUENTE}`
    ctx.fillText('PACHANGA TV', w / 2, h / 2 - 16 * s)

    // Dibujar "Esperando cámaras"
    ctx.font = `600 ${Math.round(24 * s)}px ${FUENTE}`
    ctx.fillStyle = 'rgba(154, 164, 191, .95)'
    ctx.fillText('Esperando cámaras…', w / 2, h / 2 + 28 * s)
  }

  // Método principal que combina todos los elementes anteriores
  dibujar(ahora) {
    // Obtener el contexto, el canvas y sus dimensiones
    const ctx = this.ctx
    const canvas = this.canvas
    const w = canvas.width
    const h = canvas.height

    // Guardamos el estado actual del ctx
    ctx.save()
    ctx.globalAlpha = 1 // Fijar la opacidad al 100%

    // Si tenemos un id de cámara activa, buscamos su información. En caso contrario, asignamos null
    const fuente = this.estado.camaraActivaId ? this.fuentes.get(this.estado.camaraActivaId) : null
    const video = fuente?.video // Obtener el <video>
    
    // Comprobar si está listo (existe + ya tiene cargado el fotograma actual + no está vacío)
    const listo = video && video.readyState >= 2 && video.videoWidth > 0
    
    if (this.repeticion) {
      const sigue = this.repeticion.pintar(ctx, w, h, ahora)
      if (sigue === false) this.terminarRepeticion()
    } else if (listo) dibujarCubrir(ctx, video, w, h) // Si está listo, dibuja el vídeo
    else this.dibujarFondo(ctx, w, h) // Si no, dibuja el fondo de espera

    // Comprobamos si hay una transición
    if (this.transicion) {
      // Calcular el progreso (qué porcentaje de transición ha transcurrido)
      const progreso = (ahora - this.transicion.inicio) / this.transicion.duracion
      
      // Si ha terminado, eliminamos su información
      if (progreso >= 1) {
        this.transicion = null
      
        // Si todavía no ha terminado
      } else {
        ctx.save() // Guardamos el estado actual de ctx
        // Calcular la transparencia de la foto antigua, garantizando que el intervalo de opacidad es [0,1]
        ctx.globalAlpha = Math.max(0, Math.min(1, 1 - progreso))
        
        // Dibujar la imagen congelada de la cámara vieja encima de la cámara nueva (cada vez más transparente)
        ctx.drawImage(this.transicion.snapshot, 0, 0, w, h)
        ctx.restore() // Recuperar el pincel (opacidad a 1)
      }
    }

    // Capas: van después de la transición para que no se fundan con el plano
    for (const pintar of this.capas.values()) pintar(ctx, w, h, ahora)
    if (this.repeticion) pintarRotuloRepeticion(ctx, w, h, ahora, this.repeticion.camara)

    if (this.cortinilla) {
      const progreso = (ahora - this.cortinilla.inicio) / CORTINILLA_MS
      if (progreso >= 0.5) this.resolverCortinilla()
      if (progreso >= 1) this.cortinilla = null
      else pintarCortinilla(ctx, w, h, progreso)
    }

    // Marca de agua
    const s = w / 1280
    ctx.save()

    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.font = `700 ${Math.round(18 * s)}px ${FUENTE}`
    ctx.fillStyle = 'rgba(255, 255, 255, .55)'
    ctx.shadowColor = 'rgba(0, 0, 0, .5)'
    ctx.shadowBlur = 6 * s
    ctx.fillText('PACHANGA TV', w - 26 * s, h - 24 * s)
    ctx.restore() // Deshace los ajustes de la marca de agua

    ctx.restore() // Recuperar el save que realizamos al principio
  }
}
