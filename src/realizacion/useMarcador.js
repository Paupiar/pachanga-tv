import { useEffect, useReducer } from 'react'
import { EQUIPOS, marcadorInicial, marcadorReducer } from './marcador.js'

const CLAVE = 'pachanga-marcador'

// Se guarda en la pestaña, como la sala: recargar no pierde el partido.
function cargar() {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE))
    if (!guardado) return marcadorInicial
    return {
      ...marcadorInicial,
      ...guardado,
      // Antes del selector todos los partidos guardados eran de vóley.
      deporte: guardado.deporte ?? 'voley',
      // Se mezclan los equipos por si el marcador guardado es de antes de que
      // se pudieran editar los nombres y colores: así nunca falta un campo.
      equipos: {
        local: { ...EQUIPOS.local, ...guardado.equipos?.local },
        visitante: { ...EQUIPOS.visitante, ...guardado.equipos?.visitante },
      },
    }
  } catch {
    return marcadorInicial
  }
}

export function useMarcador() {
  const [marcador, enviar] = useReducer(marcadorReducer, null, cargar)
  useEffect(() => sessionStorage.setItem(CLAVE, JSON.stringify(marcador)), [marcador])
  return [marcador, enviar]
}
