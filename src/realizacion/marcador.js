// ─── realizacion/marcador.js · Rol B (Realización) ──────────────────────────
// Estado del marcador de fútbol sala y vóley, sus reglas y cómo se pinta en
// el canvas. Al ir dentro del vídeo, los espectadores lo ven sin hacer nada.
// ────────────────────────────────────────────────────────────────────────────
const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const ANIMACION_MS = 450

// Equipos por defecto: nombre y color de cada lado. El realizador puede
// cambiarlos desde el panel; estos valores se usan al arrancar por primera vez.
export const EQUIPOS = {
  local: { nombre: 'LOCAL', color: '#e85d04' },
  visitante: { nombre: 'VISITANTE', color: '#3a86ff' },
}

export const DURACION_PARTE = 20 * 60 * 1000
export const TIEMPO_MAX = (99 * 60 + 59) * 1000

export const marcadorInicial = {
  deporte: 'futsal',
  parte: 1,
  restante: DURACION_PARTE,
  mostrarTiempo: false, // Solo afecta al vídeo que reciben los espectadores.
  fin: null, // Instante de fin en milisegundos; null mientras está parado.
  descanso: null, // Goles de cada equipo al terminar la primera parte.
  local: { puntos: 0, sets: 0 },
  visitante: { puntos: 0, sets: 0 },
  equipos: EQUIPOS, // Nombre y color de cada equipo (editables)
  historial: [], // Sets terminados: [{ local: 25, visitante: 23 }]
  racha: { equipo: null, puntos: 0 }, // Puntos seguidos del mismo equipo
}

const SETS_PARA_GANAR = 3

// Usamos la hora de fin para que el reloj siga en hora al recargar la pestaña.
export function tiempoRestante(m, ahora) {
  return m.fin == null ? m.restante : Math.max(0, m.fin - ahora)
}

export function textoReloj(ms) {
  const segundos = Math.ceil(ms / 1000)
  const dos = n => String(n).padStart(2, '0')
  return `${dos(Math.floor(segundos / 60))}:${dos(segundos % 60)}`
}

export function fase(m, ms) {
  if (!ms) return m.parte === 1 ? 'Descanso' : 'Final'
  return `${m.parte}.ª parte`
}

/** Nombre visible de un equipo; si el campo está vacío, usa el de por defecto. */
export function nombreEquipo(equipos, equipo) {
  const nombre = (equipos?.[equipo]?.nombre ?? '').trim()
  return nombre || (equipo === 'local' ? 'Local' : 'Visitante')
}

export function numeroDeSet({ local, visitante }) {
  return local.sets + visitante.sets + 1
}

/** Equipo que ha ganado el partido, o null si sigue en juego. */
export function ganadorPartido(m) {
  if (m.deporte === 'futsal') return null
  if (m.local.sets >= SETS_PARA_GANAR) return 'local'
  if (m.visitante.sets >= SETS_PARA_GANAR) return 'visitante'
  return null
}

/**
 * Equipo que ya puede cerrar el set, o null. El set se gana a 25 puntos (15 en
 * el quinto) con 2 de diferencia. Solo avisa: lo cierra el realizador.
 */
export function ganadorSet(m) {
  if (m.deporte === 'futsal') return null
  const objetivo = numeroDeSet(m) === 5 ? 15 : 25
  const { puntos: l } = m.local
  const { puntos: v } = m.visitante
  if (Math.max(l, v) < objetivo || Math.abs(l - v) < 2) return null
  return l > v ? 'local' : 'visitante'
}

export function marcadorReducer(m, accion) {
  const { equipo } = accion
  switch (accion.tipo) {
    case 'mostrar-tiempo':
      return { ...m, mostrarTiempo: accion.visible }
    case 'reloj': {
      if (m.deporte !== 'futsal') return m
      const restante = tiempoRestante(m, accion.ahora)
      const arrancar = m.fin === null && restante > 0
      return { ...m, restante, fin: arrancar ? accion.ahora + restante : null }
    }
    // El realizador corrige el tiempo a mano. El reloj se queda parado.
    case 'ajustar-tiempo':
      if (m.deporte !== 'futsal') return m
      return { ...m, restante: Math.min(TIEMPO_MAX, Math.max(0, accion.ms)), fin: null }
    case 'segunda-parte':
      if (m.deporte !== 'futsal' || m.parte !== 1) return m
      return {
        ...m, parte: 2, restante: DURACION_PARTE, fin: null,
        descanso: { local: m.local.puntos, visitante: m.visitante.puntos },
      }
    case 'finalizar':
      if (m.deporte !== 'futsal' || m.parte !== 2) return m
      return { ...m, restante: 0, fin: null }
    case 'suma':
      if (ganadorPartido(m)) return m
      return {
        ...m,
        [equipo]: { ...m[equipo], puntos: m[equipo].puntos + 1 },
        racha: { equipo, puntos: m.racha.equipo === equipo ? m.racha.puntos + 1 : 1 },
      }
    // Restar corrige un error, así que también descuenta de la racha
    case 'resta': {
      const puntos = Math.max(0, m[equipo].puntos - 1)
      // Si ya no quedan goles de la segunda parte, se corrige la primera.
      const descanso = m.descanso && puntos < m.descanso[equipo]
        ? { ...m.descanso, [equipo]: puntos }
        : m.descanso
      return {
        ...m,
        descanso,
        [equipo]: { ...m[equipo], puntos },
        racha: m.racha.equipo === equipo
          ? { equipo, puntos: Math.max(0, m.racha.puntos - 1) }
          : m.racha,
      }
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
    // Cambiar el nombre o el color de un equipo: no toca puntos, sets ni racha.
    case 'equipo': {
      const equipos = m.equipos ?? EQUIPOS
      return {
        ...m,
        equipos: {
          ...equipos,
          [equipo]: { ...equipos[equipo], ...accion.cambios },
        },
      }
    }
    // Poner el partido a cero, pero conservar los nombres y colores elegidos.
    case 'reiniciar':
      return { ...marcadorInicial, deporte: accion.deporte ?? m.deporte, equipos: m.equipos ?? EQUIPOS }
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

  // `equipos` se toma del propio marcador para dibujar los nombres y colores
  // que el realizador haya elegido.
  return function pintar(ctx, w, ahora, marcador, equipos = marcador.equipos ?? EQUIPOS) {
    const s = w / 1280 // Escala, para que sirva con cualquier tamaño de canvas
    const x = 32 * s
    const y = 28 * s
    const alto = 44 * s
    const colNombre = 170 * s // Más ancho para que quepan nombres largos
    const futsal = marcador.deporte === 'futsal'
    const colSets = futsal ? 0 : 40 * s
    const colPuntos = 62 * s

    ctx.save()
    ctx.textBaseline = 'middle'
    for (const [i, equipo] of ['local', 'visitante'].entries()) {
      const { puntos, sets } = marcador[equipo]
      const { color } = equipos[equipo]
      const nombre = nombreEquipo(equipos, equipo)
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
      if (!futsal) {
        const subeSets = impulso(`${equipo}.sets`, sets, ahora)
        ctx.fillStyle = '#ffd166'
        ctx.font = `700 ${(22 + 10 * subeSets) * s}px ${FUENTE}`
        ctx.fillText(sets, x + colNombre + colSets / 2, centro)
      }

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
    if (futsal) {
      const ms = tiempoRestante(marcador, Date.now())
      const fila = y + 2 * (alto + 3 * s)
      ctx.fillStyle = 'rgba(8, 12, 26, .88)'
      ctx.fillRect(x, fila, colNombre + colPuntos, 36 * s)
      ctx.font = `700 ${19 * s}px ${FUENTE}`
      ctx.textAlign = marcador.mostrarTiempo ? 'left' : 'center'
      ctx.fillStyle = 'white'
      const ancho = colNombre + colPuntos
      const xFase = marcador.mostrarTiempo ? 12 * s : ancho / 2
      ctx.fillText(fase(marcador, ms), x + xFase, fila + 18 * s)
      if (marcador.mostrarTiempo) {
        ctx.textAlign = 'right'
        ctx.fillStyle = '#ffd166'
        ctx.fillText(textoReloj(ms), x + ancho - 12 * s, fila + 18 * s)
      }
    }
    ctx.restore()
  }
}
