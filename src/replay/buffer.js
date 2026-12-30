// ─── replay/buffer.js · Rol C (Repetición y audio) ──────────────────────────
// Guarda siempre los últimos segundos de una cámara: entra un fotograma nuevo
// por un lado y salen los viejos por el otro.
//
// Memoria: cada fotograma sin comprimir ocupa ancho × alto × 4 bytes. A 640×360
// son 0,9 MB, así que 5 s a 30 fps son unos 140 MB por cámara. Por eso se guarda
// a 640 de ancho y se libera cada fotograma con close() en cuanto sobra.
// ────────────────────────────────────────────────────────────────────────────

/**
 * `obtenerVideo` devuelve el <video> de la cámara (o null). Es una función porque
 * el compositor crea otro <video> cuando la cámara se reconecta.
 */
export function crearBuffer(obtenerVideo, { segundos = 5, fps = 30, ancho = 640 } = {}) {
  let fotogramas = [] // [{ imagen: ImageBitmap, t }], del más viejo al más nuevo
  let reloj = null
  const lienzo = new OffscreenCanvas(ancho, Math.round((ancho * 9) / 16))
  const ctx = lienzo.getContext('2d', { alpha: false })

  function capturar() {
    const ahora = performance.now()
    const video = obtenerVideo()
    if (video?.readyState >= 2 && video.videoWidth > 0) {
      const alto = Math.round((ancho * video.videoHeight) / video.videoWidth)
      if (lienzo.height !== alto) lienzo.height = alto
      ctx.drawImage(video, 0, 0, ancho, alto)
      fotogramas.push({ imagen: lienzo.transferToImageBitmap(), t: ahora })
    }
    // Se tira por tiempo y no por cantidad: si el portátil va justo y captura
    // menos fotogramas, siguen siendo los últimos 5 segundos
    while (fotogramas.length && ahora - fotogramas[0].t > segundos * 1000) {
      fotogramas.shift().imagen.close()
    }
  }

  return {
    iniciar() {
      reloj ??= setInterval(capturar, 1000 / fps)
    },
    parar() {
      clearInterval(reloj)
      reloj = null
      soltarFotogramas(fotogramas)
      fotogramas = []
    },
    /**
     * Entrega lo guardado y empieza de cero. No se copia: quien lo recibe se
     * queda los fotogramas y tiene que liberarlos con soltarFotogramas().
     */
    obtenerFotogramas() {
      const guardados = fotogramas
      fotogramas = []
      return guardados
    },
  }
}

export function soltarFotogramas(fotogramas) {
  for (const { imagen } of fotogramas) imagen.close()
}
