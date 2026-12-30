// ─── realizacion/marcador.js · Rol B (Realización) ──────────────────────────
// Estado del marcador de vóley (puntos y sets), sus reglas y cómo se pinta en
// el canvas. Al ir dentro del vídeo, los espectadores lo ven sin hacer nada.
// ────────────────────────────────────────────────────────────────────────────
const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const ANIMACION_MS = 450

export const EQUIPOS = {
  local: { nombre: 'LOC', color: '#e85d04' },
  visitante: { nombre: 'VIS', color: '#3a86ff' },
}

export const marcadorInicial = {
  local: { puntos: 0, sets: 0 },
  visitante: { puntos: 0, sets: 0 },
  historial: [], // Sets terminados: [{ local: 25, visitante: 23 }]
  racha: { equipo: null, puntos: 0 }, // Puntos seguidos del mismo equipo
}

const SETS_PARA_GANAR = 3

export function numeroDeSet({ local, visitante }) {
  return local.sets + visitante.sets + 1
}

/** Equipo que ha ganado el partido, o null si sigue en juego. */
export function ganadorPartido(m) {
  if (m.local.sets >= SETS_PARA_GANAR) return 'local'
  if (m.visitante.sets >= SETS_PARA_GANAR) return 'visitante'
  return null
}

/**
 * Equipo que ya puede cerrar el set, o null. El set se gana a 25 puntos (15 en
 * el quinto) con 2 de diferencia. Solo avisa: lo cierra el realizador.
 */
export function ganadorSet(m) {
  const objetivo = numeroDeSet(m) === 5 ? 15 : 25
  const { puntos: l } = m.local
  const { puntos: v } = m.visitante
  if (Math.max(l, v) < objetivo || Math.abs(l - v) < 2) return null
  return l > v ? 'local' : 'visitante'
}

export function marcadorReducer(m, accion) {
  const { equipo } = accion
  switch (accion.tipo) {
    case 'suma':
      if (ganadorPartido(m)) return m
      return {
        ...m,
        [equipo]: { ...m[equipo], puntos: m[equipo].puntos + 1 },
        racha: { equipo, puntos: m.racha.equipo === equipo ? m.racha.puntos + 1 : 1 },
      }
    // Restar corrige un error, así que también descuenta de la racha
    case 'resta':
      return {
        ...m,
        [equipo]: { ...m[equipo], puntos: Math.max(0, m[equipo].puntos - 1) },
        racha: m.racha.equipo === equipo
          ? { equipo, puntos: Math.max(0, m.racha.puntos - 1) }
          : m.racha,
      }
    case 'cerrar-set': {
      const ganador = ganadorSet(m)
      if (!ganador) return m
      const sets = (e) => m[e].sets + (e === ganador ? 1 : 0)
      return {
        ...m,
        local: { puntos: 0, sets: sets('local') },
        visitante: { puntos: 0, sets: sets('visitante') },
        historial: [...m.historial, { local: m.local.puntos, visitante: m.visitante.puntos }],
        racha: marcadorInicial.racha,
      }
    }
    case 'reiniciar':
      return marcadorInicial
    default:
      return m
  }
}

/**
 * Crea la función que pinta el marcador en cada fotograma. Recuerda los valores
 * anteriores para animar el número que acaba de cambiar.
 */
export function crearPintorMarcador() {
  const cambios = {} // 'local.puntos' -> { valor, desde }

  // De 1 (recién cambiado) a 0 (animación terminada)
  function impulso(clave, valor, ahora) {
    const previo = cambios[clave]
    if (!previo) cambios[clave] = { valor, desde: -Infinity }
    else if (previo.valor !== valor) cambios[clave] = { valor, desde: ahora }
    return Math.max(0, 1 - (ahora - cambios[clave].desde) / ANIMACION_MS)
  }

  return function pintar(ctx, w, ahora, marcador, equipos = EQUIPOS) {
    const s = w / 1280 // Escala, para que sirva con cualquier tamaño de canvas
    const x = 32 * s
    const y = 28 * s
    const alto = 44 * s
    const colNombre = 118 * s
    const colSets = 40 * s
    const colPuntos = 62 * s

    ctx.save()
    ctx.textBaseline = 'middle'
    for (const [i, equipo] of ['local', 'visitante'].entries()) {
      const { puntos, sets } = marcador[equipo]
      const { nombre, color } = equipos[equipo]
      const fila = y + i * (alto + 3 * s)
      const centro = fila + alto / 2 + s

      ctx.fillStyle = 'rgba(8, 12, 26, .78)'
      ctx.fillRect(x, fila, colNombre + colSets + colPuntos, alto)
      ctx.fillStyle = color
      ctx.fillRect(x, fila, 8 * s, alto)

      ctx.fillStyle = 'white'
      ctx.textAlign = 'left'
      ctx.font = `800 ${24 * s}px ${FUENTE}`
      ctx.fillText(nombre, x + 20 * s, centro, colNombre - 24 * s)

      ctx.textAlign = 'center'
      const subeSets = impulso(`${equipo}.sets`, sets, ahora)
      ctx.fillStyle = '#ffd166'
      ctx.font = `700 ${(22 + 10 * subeSets) * s}px ${FUENTE}`
      ctx.fillText(sets, x + colNombre + colSets / 2, centro)

      // Los puntos crecen y su casilla se ilumina con el color del equipo
      const subePuntos = impulso(`${equipo}.puntos`, puntos, ahora)
      const xPuntos = x + colNombre + colSets
      ctx.fillStyle = 'rgba(255, 255, 255, .14)'
      ctx.fillRect(xPuntos, fila, colPuntos, alto)
      ctx.globalAlpha = subePuntos
      ctx.fillStyle = color
      ctx.fillRect(xPuntos, fila, colPuntos, alto)
      ctx.globalAlpha = 1
      ctx.fillStyle = 'white'
      ctx.font = `800 ${(28 + 12 * subePuntos) * s}px ${FUENTE}`
      ctx.fillText(puntos, xPuntos + colPuntos / 2, centro)
    }
    ctx.restore()
  }
}
