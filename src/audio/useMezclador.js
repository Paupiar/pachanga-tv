import { useEffect, useState } from 'react'
import { Mezclador } from './mezclador.js'

export const EN_DIRECTO = 'en-directo'

/**
 * Mezclador de la emisión. El sonido de la pista viene de la cámara elegida o,
 * por defecto, de la que esté en directo.
 */
export function useMezclador(camaras, enDirectoId) {
  const [estado, setEstado] = useState(null)
  const [mezclador] = useState(() => new Mezclador({ alCambiar: setEstado }))
  const [origen, setOrigen] = useState(EN_DIRECTO) // EN_DIRECTO o el id de una cámara

  useEffect(() => {
    mezclador.abrir()
    return () => mezclador.cerrar()
  }, [mezclador])

  // Si la cámara elegida se cae, suena la que está en directo hasta que vuelva
  const conectada = (id) => camaras.find((c) => c.id === id && c.conectada)
  const stream = (conectada(origen) ?? conectada(enDirectoId))?.stream ?? null
  useEffect(() => mezclador.setPista(stream), [mezclador, stream])

  return { mezclador, estado: estado ?? mezclador.estado, origen, setOrigen }
}
