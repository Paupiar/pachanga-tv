// ─── realizacion/atajos.js · Rol B (Realización) ────────────────────────────
// Traduce una pulsación de teclado a una acción del realizador. Aquí solo se
// decide «qué tecla hace qué»; quien ejecuta la acción es la vista Realizador.
//
// Distribución pensada para la mano izquierda, sin separar los dedos de la
// zona de reposo (A S D F) y con las funciones parecidas juntas:
//
//            E  R     estadísticas · repetición
//      A  S  D  F     micro · cerrar set · +1 local · +1 visitante
//            C  V     −1 local · −1 visitante
//
// Las cámaras siguen en la fila de números (1–9).
// ────────────────────────────────────────────────────────────────────────────

// Etiquetas de los campos donde se escribe: mientras el foco esté en uno de
// ellos, las teclas deben escribir con normalidad y no lanzar atajos.
const CAMPOS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

/** ¿El foco está en un campo de texto, un deslizador o un desplegable? */
export function esEscribiendo(objetivo) {
  return CAMPOS.has(objetivo?.tagName) || Boolean(objetivo?.isContentEditable)
}

/**
 * Devuelve la acción asociada a una tecla, o null si esa tecla no es un atajo.
 * Se usa `code` (posición física de la tecla) en lugar de `key` para que
 * funcione igual con Bloq Mayús activado o con el teclado numérico.
 */
export function atajoDeTecla(e) {
  // Los atajos nunca pisan combinaciones del navegador (Ctrl+C, Cmd+R…)
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return null
  // Mantener una tecla pulsada no debe sumar puntos en cadena
  if (e.repeat) return null

  // 1–9: cambiar de cámara (fila de números o teclado numérico)
  const numero = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
  if (numero) return { tipo: 'camara', numero: Number(numero[1]) }

  switch (e.code) {
    // Puntos: la fila de arriba suma y la de abajo resta, en la misma columna.
    case 'KeyD': return { tipo: 'suma', equipo: 'local' }
    case 'KeyC': return { tipo: 'resta', equipo: 'local' }
    case 'KeyF': return { tipo: 'suma', equipo: 'visitante' }
    case 'KeyV': return { tipo: 'resta', equipo: 'visitante' }

    // Resto de la mano izquierda
    case 'KeyS': return { tipo: 'cerrar-set' } // S de Set
    case 'KeyE': return { tipo: 'estadisticas' } // E de Estadísticas
    case 'KeyR': return { tipo: 'repetir' } // R de Repetición (iniciar / volver)
    case 'KeyA': return { tipo: 'silencio' } // A de Audio (micro)

    default: return null
  }
}
