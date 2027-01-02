// ─── /ver?sala=ID · Espectador en casa ──────────────────────────────────────
// Pide la emisión al realizador por un canal de datos y muestra el vídeo que
// llega en su llamada. El diseño final es la tarjeta [D] «Vista del espectador».
// ────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icono from '../ui/Icono.jsx'
import { crearEnlace, MAX_INTENTOS } from '../net/enlace.js'

export default function Espectador() {
  const [params, setParams] = useSearchParams()
  const sala = params.get('sala')

  const [stream, setStream] = useState(null)
  const [estado, setEstado] = useState('Conectando…')
  const [puedeReintentar, setPuedeReintentar] = useState(false)
  const [silencio, setSilencio] = useState(true)
  const videoRef = useRef(null)
  const enlaceRef = useRef(null)

  useEffect(() => {
    if (!sala) return
    const enlace = crearEnlace({
      sala,
      metadata: { tipo: 'espectador' },
      alAbrir: (_peer, datos) => datos.send({ tipo: 'quiero-ver' }),
      alMensaje: (msg) => {
        if (msg?.tipo === 'sala-llena') {
          setEstado(`Sala llena: ya hay ${msg.maximo} personas viendo el partido`)
          setPuedeReintentar(true)
        }
      },
      alLlamada: (call) => {
        if (call.metadata?.tipo !== 'emision') return
        call.answer() // Solo recibimos: contestamos sin enviar nada
        call.on('stream', setStream)
      },
      alEstado: ({ fase, intento, motivo }) => {
        if (fase !== 'conectado') setStream(null)
        setPuedeReintentar(fase === 'perdido')
        setEstado({
          conectando: 'Conectando…',
          conectado: 'El partido empezará pronto',
          reconectando: `Reconectando… (${intento}/${MAX_INTENTOS})`,
          perdido: motivo,
        }[fase])
      },
    })
    enlaceRef.current = enlace
    return () => enlace.cerrar()
  }, [sala])

  useEffect(() => {
    if (videoRef.current && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  if (!sala) {
    return (
      <main className="centrado claro">
        <h1 className="logo">Pachanga TV</h1>
        <p>Abre el enlace que te ha pasado el realizador o escribe el código de la sala.</p>
        <form
          className="codigo-sala"
          onSubmit={(e) => {
            e.preventDefault()
            const codigo = new FormData(e.currentTarget).get('sala').trim().toLowerCase()
            if (codigo) setParams({ sala: codigo })
          }}
        >
          <input
            name="sala"
            placeholder="pachanga-ab12cd"
            aria-label="Código de la sala"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck="false"
            required
          />
          <button className="boton">Ver</button>
        </form>
        <Link className="boton boton-secundario" to="/">Volver al inicio</Link>
        <Link className="pequeno" to="/privacidad">Aviso de privacidad</Link>
      </main>
    )
  }

  return (
    <main className="espectador">
      {/* Empieza en silencio porque los navegadores bloquean el autoplay con sonido */}
      <video
        ref={videoRef}
        className="espectador-video"
        autoPlay
        playsInline
        muted={silencio}
        controls={Boolean(stream)}
        onVolumeChange={(e) => setSilencio(e.currentTarget.muted)}
      />
      {stream && silencio && (
        <button
          className="boton boton-grande espectador-sonido"
          onClick={() => {
            // En el propio clic: si no, el navegador no permite el sonido
            videoRef.current.muted = false
            setSilencio(false)
          }}
        >
          <Icono nombre="sonido" /> Activar sonido
        </button>
      )}
      {!stream && (
        <div className="espectador-espera claro">
          <h1 className="logo">Pachanga TV</h1>
          <p>{estado}</p>
          {puedeReintentar && (
            <button className="boton" onClick={() => enlaceRef.current?.reintentar()}>Reintentar</button>
          )}
          <Link className="pequeno" to="/privacidad" target="_blank" rel="noreferrer">
            Aviso de privacidad
          </Link>
        </div>
      )}
    </main>
  )
}
