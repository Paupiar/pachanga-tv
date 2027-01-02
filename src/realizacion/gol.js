// ─── realizacion/gol.js ─────────────────────────────────────────────────────
// Animación de «¡GOL!» a pantalla completa. Se pinta en el canvas, así que la
// ven los espectadores. Dura poco para no tapar el juego.
// ────────────────────────────────────────────────────────────────────────────
import { nombreEquipo } from './marcador.js'

const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const ENTRADA_MS = 350
const SALIDA_MS = 400
const CONFETI = 70

export const GOL_MS = 3000

const limitar = (t) => Math.min(1, Math.max(0, t))
// Se pasa un poco del tamaño final y vuelve, como un rebote
const rebote = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
// Número «al azar» pero fijo para cada papelito, igual en todos los fotogramas
const azar = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v) }

/** `transcurrido` son los milisegundos desde el gol; `equipo`, quién ha marcado. */
export function pintarGol(ctx, w, h, transcurrido, marcador, equipo) {
  if (transcurrido >= GOL_MS) return
  const s = w / 1280
  const { color } = marcador.equipos[equipo]
  const entrada = limitar(transcurrido / ENTRADA_MS)
  const salida = limitar((GOL_MS - transcurrido) / SALIDA_MS)

  ctx.save()
  ctx.globalAlpha = salida
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // Franja inclinada con el color del equipo, que cruza de izquierda a derecha
  const alto = 250 * s
  const y = h / 2 - alto / 2
  const ancho = (w + 200 * s) * entrada
  ctx.beginPath()
  ctx.moveTo(-100 * s, y + 30 * s)
  ctx.lineTo(-100 * s + ancho, y - 30 * s)
  ctx.lineTo(-100 * s + ancho, y + alto - 30 * s)
  ctx.lineTo(-100 * s, y + alto + 30 * s)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.fillStyle = 'rgba(8, 12, 26, .35)' // Para que se lea con equipos de color claro
  ctx.fill()

  // Confeti que cae
  const segundos = transcurrido / 1000
  for (let i = 0; i < CONFETI; i += 1) {
    const caida = (azar(i) * 1.2 - 1 + segundos * (0.35 + azar(i + 200) * 0.4)) * h
    ctx.save()
    ctx.translate(azar(i + 100) * w, caida)
    ctx.rotate(segundos * (2 + azar(i + 300) * 5))
    ctx.fillStyle = [color, 'white', '#ffd166'][i % 3]
    ctx.fillRect(-7 * s, -4 * s, 14 * s, 8 * s)
    ctx.restore()
  }

  // Texto: entra creciendo y luego late
  const latido = 1 + 0.03 * Math.sin(transcurrido / 110)
  ctx.translate(w / 2, h / 2)
  ctx.scale(rebote(entrada) * latido, rebote(entrada) * latido)
  ctx.fillStyle = 'white'
  ctx.shadowColor = 'rgba(0, 0, 0, .5)'
  ctx.shadowBlur = 14 * s
  ctx.font = `900 ${150 * s}px ${FUENTE}`
  ctx.fillText('¡GOL!', 0, -28 * s)
  ctx.font = `800 ${44 * s}px ${FUENTE}`
  const { local, visitante } = marcador
  ctx.fillText(`${nombreEquipo(marcador.equipos, equipo)} · ${local.puntos}-${visitante.puntos}`, 0, 76 * s, w * 0.9)
  ctx.restore()
}
