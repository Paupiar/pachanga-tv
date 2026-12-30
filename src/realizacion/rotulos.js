// ─── realizacion/rotulos.js · Rol B (Realización) ───────────────────────────
// Gráficos de televisión que se pintan encima del vídeo.
// ────────────────────────────────────────────────────────────────────────────
const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

/** Banda «▶ REPETICIÓN · Cam 2», abajo a la izquierda. */
export function pintarRotuloRepeticion(ctx, w, h, ahora, camara) {
  const s = w / 1280
  const alto = 48 * s
  const x = 32 * s
  const y = h - alto - 36 * s

  ctx.save()
  ctx.font = `800 ${24 * s}px ${FUENTE}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  const texto = camara ? `REPETICIÓN · ${camara}` : 'REPETICIÓN'
  const ancho = ctx.measureText(texto).width + 74 * s

  ctx.fillStyle = '#e5383b'
  ctx.fillRect(x, y, ancho, alto)

  // El triángulo parpadea despacio para que se note que no es el directo
  const m = y + alto / 2
  ctx.fillStyle = 'white'
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(ahora / 250)
  ctx.beginPath()
  ctx.moveTo(x + 18 * s, m - 11 * s)
  ctx.lineTo(x + 38 * s, m)
  ctx.lineTo(x + 18 * s, m + 11 * s)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillText(texto, x + 52 * s, m + s)
  ctx.restore()
}

/**
 * Cortinilla con el nombre de la tele que cruza la imagen en diagonal.
 * `progreso` va de 0 a 1. Entre 0,4 y 0,6 tapa toda la imagen: ahí es donde el
 * compositor cambia del directo a la repetición sin que se vea el corte.
 */
export function pintarCortinilla(ctx, w, h, progreso) {
  const inclinacion = h * 0.35
  const total = w + inclinacion
  // El borde delantero entra de 0 a 0,4 y el trasero sale de 0,6 a 1
  const suave = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
  const delante = suave(progreso / 0.4) * total
  const detras = suave((progreso - 0.6) / 0.4) * total

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(detras, 0)
  ctx.lineTo(delante, 0)
  ctx.lineTo(delante - inclinacion, h)
  ctx.lineTo(detras - inclinacion, h)
  ctx.closePath()
  ctx.clip()

  const fondo = ctx.createLinearGradient(0, 0, w, h)
  fondo.addColorStop(0, '#e85d04')
  fondo.addColorStop(1, '#14213d')
  ctx.fillStyle = fondo
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = 'white'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `900 ${w * 0.075}px ${FUENTE}`
  ctx.fillText('PACHANGA TV', w / 2, h / 2)
  ctx.restore()
}
