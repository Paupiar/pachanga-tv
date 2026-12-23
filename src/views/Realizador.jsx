// ─── /realizador · Mesa de realización (portátil) ───────────────────────────
// Crea la sala, enseña el QR para las cámaras y recibe sus vídeos.
// De momento el «monitor de salida» es un <video>; el rol B lo sustituirá por
// el compositor en canvas (tarjeta «Pintar una cámara en un canvas»).
// ────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { crearSala, urlCamara, urlEspectador, explicarError } from '../net/peer.js'

// <video> que muestra un MediaStream
function VideoStream({ stream, muted = true, className }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream
  }, [stream])
  return <video ref={ref} className={className} autoPlay playsInline muted={muted} />
}

export default function Realizador() {
  const [sala, setSala] = useState('')
  const [estado, setEstado] = useState('Creando la sala…')
  const [hayError, setHayError] = useState(false)
  const [camaras, setCamaras] = useState([]) // [{ id, nombre, stream }]
  const [activa, setActiva] = useState(null) // id de la cámara en directo

  const qrRef = useRef(null)
  const datosRef = useRef(new Map()) // id cámara → DataConnection
  const contadorRef = useRef(0)
  const activaRef = useRef(null)

  useEffect(() => {
    const peer = crearSala()

    peer.on('open', (id) => {
      setSala(id)
      setHayError(false)
      setEstado('Sala abierta. Escanea el QR con los móviles de la grada.')
    })

    // Llamada entrante de una cámara: contestamos sin enviar nada de vuelta
    peer.on('call', (call) => {
      if (call.metadata?.tipo !== 'camara') return
      call.answer()
      call.on('stream', (stream) => {
        setCamaras((prev) => {
          if (prev.some((c) => c.id === call.peer)) return prev
          contadorRef.current += 1
          return [...prev, { id: call.peer, nombre: `Cam ${contadorRef.current}`, stream }]
        })
      })
      const quitar = () => {
        setCamaras((prev) => prev.filter((c) => c.id !== call.peer))
      }
      call.on('close', quitar)
      call.on('error', quitar)
    })

    // Canal de datos de cada cámara (para avisarle de que está en directo)
    peer.on('connection', (conn) => {
      if (conn.metadata?.tipo !== 'camara') return
      conn.on('open', () => {
        datosRef.current.set(conn.peer, conn)
        conn.send({ tipo: 'en-directo', valor: conn.peer === activaRef.current })
      })
      conn.on('close', () => datosRef.current.delete(conn.peer))
    })

    peer.on('error', (err) => {
      setHayError(true)
      setEstado(explicarError(err))
    })

    return () => peer.destroy()
  }, [])

  // Pintar el QR cuando ya tenemos sala
  useEffect(() => {
    if (sala && qrRef.current) {
      QRCode.toCanvas(qrRef.current, urlCamara(sala), { width: 180, margin: 1 })
    }
  }, [sala])

  // Cámara en directo: la elegida o, si no hay ninguna (o se ha ido), la primera
  const enDirectoId = camaras.some((c) => c.id === activa) ? activa : (camaras[0]?.id ?? null)

  // Avisar a todas las cámaras de cuál está en directo
  useEffect(() => {
    activaRef.current = enDirectoId
    datosRef.current.forEach((conn, id) => {
      if (conn.open) conn.send({ tipo: 'en-directo', valor: id === enDirectoId })
    })
  }, [enDirectoId])

  const camaraActiva = camaras.find((c) => c.id === enDirectoId)

  return (
    <main className="realizador">
      <header className="barra-superior">
        <h1>🎬 Pachanga TV · Realización</h1>
        <span className={`insignia ${hayError ? 'error' : sala ? 'online' : 'offline'}`}>{estado}</span>
      </header>

      <section className="monitor">
        <h2>Salida</h2>
        {camaraActiva ? (
          <VideoStream stream={camaraActiva.stream} className="monitor-video" />
        ) : (
          <div className="monitor-video vacio">Esperando cámaras…</div>
        )}
      </section>

      <section className="camaras">
        <h2>Cámaras ({camaras.length})</h2>
        <div className="camaras-lista">
          {camaras.map((c) => (
            <button
              key={c.id}
              className={`miniatura ${c.id === enDirectoId ? 'en-directo' : ''}`}
              onClick={() => setActiva(c.id)}
            >
              <VideoStream stream={c.stream} />
              <span>{c.nombre}</span>
            </button>
          ))}
        </div>
      </section>

      <aside className="lateral">
        <h2>Unir cámaras</h2>
        <canvas ref={qrRef} className="qr" />
        {sala && (
          <>
            <p className="pequeno">Sala: <code>{sala}</code></p>
            <button className="boton" onClick={() => navigator.clipboard.writeText(urlCamara(sala))}>
              Copiar enlace de cámara
            </button>
            <h2>Espectadores</h2>
            <button className="boton boton-secundario" onClick={() => navigator.clipboard.writeText(urlEspectador(sala))}>
              Copiar enlace para la familia
            </button>
          </>
        )}
      </aside>
    </main>
  )
}
