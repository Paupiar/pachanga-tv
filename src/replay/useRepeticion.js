import { useEffect, useRef, useState } from 'react'
import { crearBuffer, soltarFotogramas } from './buffer.js'
import { crearPintorRepeticion } from './replay.js'

const MINIMO_MS = 1000 // Con menos imagen guardada no merece la pena repetir

/** Guarda los últimos segundos de cada cámara conectada y los emite al pedirlo. */
export function useRepeticion(compositorRef, camaras) {
  const [buffers] = useState(() => new Map()) // id de cámara -> búfer
  const emitiendoRef = useRef(null) // Fotogramas de la repetición en curso
  const [repitiendo, setRepitiendo] = useState(false)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    const ids = new Set(camaras.filter((c) => c.conectada).map((c) => c.id))
    for (const id of ids) {
      if (buffers.has(id)) continue
      const buffer = crearBuffer(() => compositorRef.current?.getVideo(id))
      buffer.iniciar()
      buffers.set(id, buffer)
    }
    for (const [id, buffer] of buffers) {
      if (ids.has(id)) continue
      buffer.parar()
      buffers.delete(id)
    }
  }, [buffers, camaras, compositorRef])

  // Al salir del realizador, liberar toda la memoria
  useEffect(() => () => {
    buffers.forEach((buffer) => buffer.parar())
    buffers.clear()
    soltarFotogramas(emitiendoRef.current ?? [])
    emitiendoRef.current = null
  }, [buffers])

  function repetir(camara) {
    const compositor = compositorRef.current
    if (!compositor || emitiendoRef.current) return
    const fotogramas = buffers.get(camara.id)?.obtenerFotogramas() ?? []
    if (!fotogramas.length || fotogramas.at(-1).t - fotogramas[0].t < MINIMO_MS) {
      soltarFotogramas(fotogramas)
      setAviso(`Aún no hay imagen guardada de ${camara.nombre}`)
      return
    }
    setAviso('')
    setRepitiendo(true)
    emitiendoRef.current = fotogramas
    compositor.iniciarRepeticion({
      pintar: crearPintorRepeticion(fotogramas),
      camara: camara.nombre,
      alAcabar: () => {
        soltarFotogramas(fotogramas)
        emitiendoRef.current = null
        setRepitiendo(false)
      },
    })
  }

  return { repetir, volver: () => compositorRef.current?.terminarRepeticion(), repitiendo, aviso }
}
