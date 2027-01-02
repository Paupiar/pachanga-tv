// ─── realizacion/estadisticas.js · Rol B (Realización) ──────────────────────
// Banda inferior con goles por parte o sets y racha de vóley.
// ────────────────────────────────────────────────────────────────────────────
import { EQUIPOS, nombreEquipo } from './marcador.js'

const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const FUNDIDO_MS = 300
const RACHA_MINIMA = 3

export const ESTADISTICAS_MS = 5000

export function pintarEstadisticas(ctx, w, h, transcurrido, marcador, equipos = marcador.equipos ?? EQUIPOS) {
  const s = w / 1280
  const { historial, racha } = marcador
  const actual = { local: marcador.local.puntos, visitante: marcador.visitante.puntos, enJuego: true }
  const hayActual = actual.local + actual.visitante > 0 || historial.length === 0
  const columnas = hayActual ? [...historial, actual] : historial

  const alto = 150 * s
  const x = 140 * s
  const y = h - alto - 50 * s
  const ancho = w - 2 * x

  ctx.save()
  // Aparece y desaparece con un fundido
  ctx.globalAlpha = Math.max(0, Math.min(1, transcurrido / FUNDIDO_MS, (ESTADISTICAS_MS - transcurrido) / FUNDIDO_MS))
  ctx.fillStyle = 'rgba(8, 12, 26, .88)'
  ctx.fillRect(x, y, ancho, alto)
  ctx.textBaseline = 'middle'

  const texto = (t, tx, ty, tam, color = 'white', alinear = 'left', max) => {
    ctx.font = `800 ${tam * s}px ${FUENTE}`
    ctx.fillStyle = color
    ctx.textAlign = alinear
    ctx.fillText(t, tx, ty, max)
  }

  const cabecera = y + 26 * s
  const filas = { local: y + 66 * s, visitante: y + 112 * s }
  const futsal = marcador.deporte === 'futsal'
  const hayRacha = !futsal && racha.puntos >= RACHA_MINIMA
  texto('ASÍ VA EL PARTIDO', x + 28 * s, cabecera, 16, '#ffd166')

  for (const [equipo, fy] of Object.entries(filas)) {
    ctx.fillStyle = equipos[equipo].color
    ctx.fillRect(x, fy - 19 * s, 8 * s, 38 * s)
    texto(nombreEquipo(equipos, equipo), x + 28 * s, fy, 26, 'white', 'left', 200 * s)
  }

  if (futsal) {
    const titulos = ['1.ª PARTE', '2.ª PARTE', 'TOTAL']
    titulos.forEach((titulo, i) => {
      const cx = x + (370 + i * 230) * s
      texto(titulo, cx, cabecera, 16, '#ffd166', 'center')
      for (const [equipo, fy] of Object.entries(filas)) {
        const total = actual[equipo]
        const primera = marcador.descanso?.[equipo] ?? total
        const goles = [primera, marcador.descanso ? total - primera : '–', total]
        texto(goles[i], cx, fy, 28, 'white', 'center')
      }
    })
    ctx.restore()
    return
  }

  columnas.forEach((set, i) => {
    const cx = x + (290 + i * 90) * s
    texto(`SET ${i + 1}`, cx, cabecera, 14, '#9aa4bf', 'center')
    for (const [equipo, fy] of Object.entries(filas)) {
      const rival = equipo === 'local' ? 'visitante' : 'local'
      const destacado = set.enJuego || set[equipo] > set[rival]
      texto(set[equipo], cx, fy, 28, destacado ? 'white' : '#9aa4bf', 'center')
    }
  })

  if (hayRacha) {
    const cx = x + ancho - 130 * s
    texto(`🔥 ${racha.puntos}`, cx, filas.local, 34, 'white', 'center')
    texto(`seguidos de ${nombreEquipo(equipos, racha.equipo)}`, cx, filas.visitante, 18, '#ffd166', 'center', 230 * s)
  }
  ctx.restore()
}
