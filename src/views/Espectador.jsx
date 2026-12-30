// ─── /ver?sala=ID · Espectador en casa ──────────────────────────────────────
// Pide la emisión al realizador por un canal de datos y muestra el vídeo que
// llega en su llamada. El diseño final es la tarjeta [D] «Vista del espectador».
// ────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { crearPeer, explicarError } from '../net/peer.js'

export default function Espectador() {
  const [params] = useSearchParams()
  const sala = params.get('sala')

  const [stream, setStream] = useState(null)
  const [estado, setEstado] = useState('Conectando…')
  const videoRef = useRef(null)

  useEffect(() => {
    if (!sala) return
    const peer = crearPeer()

    peer.on('open', () => {
      const datos = peer.connect(sala, { metadata: { tipo: 'espectador' } })
      datos.on('open', () => {
        setEstado('El partido empezará pronto')
        datos.send({ tipo: 'quiero-ver' })
      })
      datos.on('data', (msg) => {
        if (msg?.tipo === 'sala-llena') {
          setEstado(`Sala llena: ya hay ${msg.maximo} personas viendo el partido`)
        }
      })
      datos.on('close', () => {
        setStream(null)
        setEstado('La emisión ha terminado')
      })
    })

    peer.on('call', (call) => {
      if (call.metadata?.tipo !== 'emision') return
      call.answer() // Solo recibimos: contestamos sin enviar nada
      call.on('stream', setStream)
    })

    peer.on('error', (err) => setEstado(explicarError(err)))
    return () => peer.destroy()
  }, [sala])

  useEffect(() => {
    if (videoRef.current && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  if (!sala) {
    return (
      <main className="centrado">
        <h1>📺 Pachanga TV</h1>
        <p>Abre el enlace que te ha pasado el realizador para ver el partido.</p>
        <Link className="boton" to="/">Volver al inicio</Link>
      </main>
    )
  }

  return (
    <main className="espectador">
      {/* Empieza en silencio porque los navegadores bloquean el autoplay con sonido */}
      <video ref={videoRef} className="espectador-video" autoPlay playsInline muted controls={Boolean(stream)} />
      {!stream && (
        <div className="espectador-espera">
          <h1>📺 Pachanga TV</h1>
          <p>{estado}</p>
        </div>
      )}
    </main>
  )
}
