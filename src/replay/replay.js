import { dibujarCubrir } from '../realizacion/compositor.js'

export const VELOCIDAD = 0.5 // Cámara lenta: 5 s guardados duran 10 s

/**
 * Función `pintar` para compositor.iniciarRepeticion(). Elige el fotograma por
 * el momento en que se grabó, así la velocidad no depende de los fps.
 */
export function crearPintorRepeticion(fotogramas, velocidad = VELOCIDAD) {
  const grabado = fotogramas[0].t
  const duracion = (fotogramas.at(-1).t - grabado) / velocidad
  let inicio = null // Empieza a contar cuando la cortinilla ya tapa la imagen
  let actual = 0

  return (ctx, w, h, ahora) => {
    inicio ??= ahora
    const t = grabado + (ahora - inicio) * velocidad
    while (actual < fotogramas.length - 1 && fotogramas[actual + 1].t <= t) actual += 1
    dibujarCubrir(ctx, fotogramas[actual].imagen, w, h)
    return ahora - inicio < duracion // Al acabar se queda en el último fotograma
  }
}
