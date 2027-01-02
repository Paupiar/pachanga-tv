// ─── ui/ZoomCamara.jsx ──────────────────────────────────────────────────────
// Zoom de la cámara del móvil: deslizador y gesto de pellizco. Usa el zoom del
// propio dispositivo (applyConstraints), así que lo ven el realizador, los
// espectadores y la repetición. Si la cámara no lo permite, no se muestra.
// ────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react'

const AUMENTO_MAX = 6 // A partir de aquí la imagen pierde demasiado detalle
const INTENTOS = 10 // Android tarda un momento en decir si la cámara tiene zoom
const ESPERA_MS = 500

function rangoDe(pista) {
  const zoom = pista.getCapabilities?.().zoom
  if (!zoom || !(zoom.max > zoom.min)) return null
  // Hay cámaras que miden el zoom en «veces» y otras en porcentaje (100 = 1×)
  const base = zoom.min >= 100 ? 100 : 1
  return { min: zoom.min, max: Math.min(zoom.max, base * AUMENTO_MAX), paso: zoom.step || 0.1, base }
}

async function aplicarZoom(pista, zoom) {
  // Se repiten las condiciones originales para que no cambie la resolución
  const actuales = { ...pista.getConstraints() }
  delete actuales.zoom
  try {
    await pista.applyConstraints({ ...actuales, advanced: [{ zoom }] })
  } catch {
    // Hay versiones de Chrome que no dejan mezclar el zoom con otras condiciones
    await pista.applyConstraints({ advanced: [{ zoom }] })
  }
}

export default function ZoomCamara({ pista }) {
  const [rango, setRango] = useState(null)
  const [zoom, setZoom] = useState(null)
  const zoomRef = useRef(null) // El último pedido; se conserva si la cámara se reabre
  const ocupadoRef = useRef(false)
  const dedosRef = useRef(new Map()) // pointerId -> { x, y }
  const pellizcoRef = useRef(null) // { distancia, zoom } al empezar el gesto

  useEffect(() => {
    let espera = null
    let quedan = INTENTOS
    function buscar() {
      const nuevo = rangoDe(pista)
      if (nuevo) {
        setRango(nuevo)
        if (zoomRef.current === null) setZoom(pista.getSettings().zoom ?? nuevo.min)
        else aplicarZoom(pista, zoomRef.current).catch(() => { })
      } else if (--quedan > 0) espera = setTimeout(buscar, ESPERA_MS)
    }
    buscar()
    return () => clearTimeout(espera)
  }, [pista])

  if (!rango || zoom === null) return null

  async function cambiar(valor) {
    const nuevo = Math.min(rango.max, Math.max(rango.min, valor))
    setZoom(nuevo)
    zoomRef.current = nuevo
    // De uno en uno: al arrastrar llegan más cambios de los que admite la cámara
    if (ocupadoRef.current) return
    ocupadoRef.current = true
    try {
      let aplicado = null
      while (aplicado !== zoomRef.current) {
        aplicado = zoomRef.current
        await aplicarZoom(pista, aplicado)
      }
    } catch (err) {
      console.warn('No se ha podido cambiar el zoom', err)
    } finally {
      ocupadoRef.current = false
    }
  }

  const distancia = () => {
    const [a, b] = [...dedosRef.current.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }

  function tocar(e) {
    dedosRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    pellizcoRef.current = dedosRef.current.size === 2 ? { distancia: distancia(), zoom } : null
  }

  function mover(e) {
    if (!dedosRef.current.has(e.pointerId)) return
    dedosRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const inicio = pellizcoRef.current
    if (inicio?.distancia > 0) cambiar(inicio.zoom * (distancia() / inicio.distancia))
  }

  function soltar(e) {
    dedosRef.current.delete(e.pointerId)
    pellizcoRef.current = null
  }

  const aumento = `${(zoom / rango.base).toFixed(1).replace('.', ',')}×`
  const salto = (rango.max - rango.min) / 10

  return (
    <>
      <div
        className="zoom-zona"
        onPointerDown={tocar}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
      />
      <div className="zoom-mandos">
        <button className="boton boton-secundario" onClick={() => cambiar(zoom - salto)} disabled={zoom <= rango.min} aria-label="Alejar">−</button>
        <input
          type="range"
          min={rango.min}
          max={rango.max}
          step={rango.paso}
          value={zoom}
          aria-label="Zoom"
          aria-valuetext={aumento}
          onChange={(e) => cambiar(Number(e.target.value))}
        />
        <button className="boton boton-secundario" onClick={() => cambiar(zoom + salto)} disabled={zoom >= rango.max} aria-label="Acercar">+</button>
        <output>{aumento}</output>
      </div>
    </>
  )
}
