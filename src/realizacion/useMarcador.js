import { useEffect, useReducer } from 'react'
import { marcadorInicial, marcadorReducer } from './marcador.js'

const CLAVE = 'pachanga-marcador'

// Se guarda en la pestaña, como la sala: recargar no pierde el partido
function cargar() {
  try {
    return { ...marcadorInicial, ...JSON.parse(sessionStorage.getItem(CLAVE)) }
  } catch {
    return marcadorInicial
  }
}

export function useMarcador() {
  const [marcador, enviar] = useReducer(marcadorReducer, null, cargar)
  useEffect(() => sessionStorage.setItem(CLAVE, JSON.stringify(marcador)), [marcador])
  return [marcador, enviar]
}
