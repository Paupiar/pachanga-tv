import { useEffect, useRef, useState } from 'react'
import Icono from '../ui/Icono.jsx'
import { VOLUMEN_MAX } from './mezclador.js'
import { EN_DIRECTO } from './useMezclador.js'

const DB_MIN = -48 // Por debajo, la barra está vacía
const DB_AMARILLO = -12
const DB_ROJO = -3
const CAIDA = 0.02 // Lo que baja la barra por fotograma: sube de golpe y baja despacio

const altura = (db) => Math.min(1, Math.max(0, 1 - db / DB_MIN))

// Barra vertical: verde, amarilla desde −12 dB y roja desde −3 dB (casi satura)
function Vumetro({ mezclador, canal, nombre }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const { width: w, height: h } = canvas
    const tramos = [
      ['#2bb673', 0, altura(DB_AMARILLO)],
      ['#ffb703', altura(DB_AMARILLO), altura(DB_ROJO)],
      ['#e5383b', altura(DB_ROJO), 1],
    ]
    let barra = 0
    let raf = 0
    function pintar() {
      raf = requestAnimationFrame(pintar)
      barra = Math.max(altura(20 * Math.log10(mezclador.nivel(canal))), barra - CAIDA)
      ctx.clearRect(0, 0, w, h)
      for (const [color, desde, hasta] of tramos) {
        const tope = Math.min(barra, hasta)
        if (tope <= desde) break
        ctx.fillStyle = color
        ctx.fillRect(0, h * (1 - tope), w, h * (tope - desde))
      }
    }
    pintar()
    return () => cancelAnimationFrame(raf)
  }, [mezclador, canal])

  return <canvas ref={ref} width={12} height={90} className="vumetro" role="img" aria-label={`Nivel de ${nombre}`} />
}

function Canal({ mezclador, canal, nombre }) {
  const [volumen, setVolumen] = useState(mezclador.volumenes[canal])

  return (
    <div className="canal-audio">
      <div className="canal-controles">
        <input
          type="range"
          className="fader"
          min="0"
          max={VOLUMEN_MAX}
          step="0.05"
          value={volumen}
          aria-label={`Volumen de ${nombre}`}
          onChange={(e) => {
            const valor = Number(e.target.value)
            setVolumen(valor)
            mezclador.setVolumen(canal, valor)
          }}
        />
        <Vumetro mezclador={mezclador} canal={canal} nombre={nombre} />
      </div>
      <span>{nombre}</span>
      <small>{Math.round(volumen * 100)} %</small>
    </div>
  )
}

export default function PanelAudio({ audio, camaras }) {
  const { mezclador, estado, origen, setOrigen } = audio
  const { sonando, micro, silenciado, error } = estado

  return (
    <section className="panel-audio">
      <h2>Audio</h2>
      {!sonando && <p className="aviso-set" role="status"><Icono nombre="silencio" /> Haz clic en la página para activar el sonido</p>}
      <div className="canales-audio">
        <Canal mezclador={mezclador} canal="pista" nombre="Pista" />
        <Canal mezclador={mezclador} canal="comentarista" nombre="Comentarista" />
        <div className="canal-audio">
          <Vumetro mezclador={mezclador} canal="salida" nombre="Salida" />
          <span>Salida</span>
        </div>
      </div>
      <label className="pequeno origen-pista">
        Sonido de la pista
        <select value={origen} onChange={(e) => setOrigen(e.target.value)}>
          <option value={EN_DIRECTO}>La cámara en directo</option>
          {camaras.map((c) => <option key={c.id} value={c.id}>Siempre {c.nombre}</option>)}
        </select>
      </label>
      {micro === 'encendido' ? (
        <div className="fila-botones">
          <button className={`boton ${silenciado ? '' : 'boton-secundario'}`} onClick={() => mezclador.silenciar(!silenciado)} title="Atajo: A">
            <Icono nombre={silenciado ? 'micro' : 'silencio'} /> {silenciado ? 'Volver a antena' : 'Silenciar'}
          </button>
          <button className="boton boton-secundario" onClick={() => mezclador.apagarMicro()}>Apagar micro</button>
        </div>
      ) : (
        <button className="boton" onClick={() => mezclador.encenderMicro()} disabled={micro === 'abriendo'}>
          <Icono nombre="micro" /> Activar comentarista
        </button>
      )}
      {error && <p className="aviso-set" role="alert">{error}</p>}
    </section>
  )
}
