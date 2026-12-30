// ─── /camara?sala=ID · Móvil en la grada ────────────────────────────────────
// Captura la cámara (trasera por defecto) y el micro, y los envía al
// realizador con PeerJS. Recibe por un canal de datos el aviso «EN DIRECTO».
// ────────────────────────────────────────────────────────────────────────────
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { idDeCamara } from '../net/peer.js'
import { crearEnlace, MAX_INTENTOS } from '../net/enlace.js'

export default function Camara() {
  const [params] = useSearchParams()
  const sala = params.get('sala')

  const [empezado, setEmpezado] = useState(false)
  const [estado, setEstado] = useState('Pulsa «Empezar» para conectar')
  const [fase, setFase] = useState('conectando') // Fases de net/enlace.js
  const conectado = fase === 'conectado'
  const [fallo, setFallo] = useState('') // Problema con la cámara del móvil
  const [enDirecto, setEnDirecto] = useState(false)
  const [trasera, setTrasera] = useState(true)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const enlaceRef = useRef(null)
  const callRef = useRef(null)
  const traseraRef = useRef(true) // Igual que `trasera`, para leerla desde los eventos
  const recuperandoRef = useRef(false)

  // Pedir cámara + micro con la cámara elegida
  async function abrirCamara(usarTrasera) {
    return navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: usarTrasera ? 'environment' : 'user',
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: true,
    })
  }

  const vigilar = useEffectEvent(vigilarPistas)

  useEffect(() => {
    if (!empezado || !sala) return
    let cancelado = false

    async function iniciar() {
      try {
        setEstado('Abriendo la cámara…')
        const stream = await abrirCamara(true)
        if (cancelado) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream
        videoRef.current.srcObject = stream
        vigilar(stream)

        const metadata = { tipo: 'camara', idCamara: idDeCamara() }
        enlaceRef.current = crearEnlace({
          sala,
          metadata,
          // En cada conexión (y reconexión) le mandamos nuestra cámara al realizador
          alAbrir: (peer) => {
            callRef.current = peer.call(sala, streamRef.current, { metadata })
          },
          // El realizador nos avisa si estamos en directo
          alMensaje: (msg) => {
            if (msg?.tipo === 'en-directo') setEnDirecto(Boolean(msg.valor))
          },
          alEstado: ({ fase: nueva, intento, motivo }) => {
            setFase(nueva)
            if (nueva !== 'conectado') setEnDirecto(false)
            setEstado({
              conectando: 'Conectando…',
              conectado: 'Conectado',
              reconectando: `Reconectando… (${intento}/${MAX_INTENTOS})`,
              perdido: motivo,
            }[nueva])
          },
        })
      } catch (err) {
        console.error(err)
        setEstado(
          err.name === 'NotAllowedError'
            ? 'Has denegado el permiso de cámara. Actívalo en los ajustes del navegador.'
            : 'No se ha podido abrir la cámara. ¿Estás en HTTPS?',
        )
      }
    }

    iniciar()
    return () => {
      cancelado = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
      enlaceRef.current?.cerrar()
    }
  }, [empezado, sala])

  // Cambia las pistas que se están enviando sin cortar la llamada (replaceTrack)
  async function sustituirPistas(nuevas) {
    const stream = streamRef.current
    const emisores = callRef.current?.peerConnection?.getSenders() ?? []
    for (const pista of nuevas) {
      const vieja = stream.getTracks().find((t) => t.kind === pista.kind)
      // Un sender conserva su pista aunque haya terminado, así se le reconoce
      await emisores.find((s) => s.track?.kind === pista.kind)?.replaceTrack(pista)
      if (vieja) { vieja.stop(); stream.removeTrack(vieja) }
      stream.addTrack(pista)
    }
    videoRef.current.srcObject = stream
    vigilarPistas(stream)
    setFallo('')
  }

  // El móvil puede cortar la cámara o el micro por su cuenta (pantalla
  // bloqueada, una llamada…). La conexión sigue viva pero la imagen se congela,
  // así que se vuelven a abrir. 'ended' no salta cuando paramos nosotros la pista.
  function vigilarPistas(stream) {
    stream.getTracks().forEach((t) => { t.onended = recuperarCamara })
  }

  async function recuperarCamara() {
    if (recuperandoRef.current || !streamRef.current || document.hidden) return
    if (streamRef.current.getTracks().every((t) => t.readyState === 'live')) return
    recuperandoRef.current = true
    try {
      const nuevo = await abrirCamara(traseraRef.current)
      await sustituirPistas(nuevo.getTracks())
    } catch (err) {
      console.error(err)
      setFallo('⚠ La cámara se ha parado. Pulsa 🔄 o recarga')
    } finally {
      recuperandoRef.current = false
    }
  }

  // Al volver a la página (p. ej. tras desbloquear el móvil), comprobar la cámara
  const recuperar = useEffectEvent(recuperarCamara)
  useEffect(() => {
    if (!empezado) return
    const alVolver = () => recuperar()
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [empezado])

  async function cambiarCamara() {
    const nueva = !trasera
    try {
      const nuevoStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nueva ? 'environment' : 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      await sustituirPistas(nuevoStream.getVideoTracks())
      traseraRef.current = nueva
      setTrasera(nueva)
    } catch (err) {
      console.error(err)
      setFallo('⚠ No se ha podido cambiar de cámara')
    }
  }

  if (!sala) {
    return (
      <main className="centrado">
        <h1>Falta la sala</h1>
        <p>Abre esta página escaneando el QR del realizador.</p>
        <Link className="boton" to="/">Volver al inicio</Link>
      </main>
    )
  }

  if (!empezado) {
    return (
      <main className="centrado">
        <h1>📱 Cámara de Pachanga TV</h1>
        <p>
          Vas a emitir en directo para la sala <code>{sala}</code>.
        </p>
        <p className="aviso">
          Asegúrate de tener permiso de las personas que salgan en la imagen,
          sobre todo si hay menores. La app no guarda el vídeo en ningún servidor.
        </p>
        <button className="boton boton-grande" onClick={() => setEmpezado(true)}>
          Empezar
        </button>
      </main>
    )
  }

  return (
    <main className="camara">
      <video ref={videoRef} className="camara-video" autoPlay playsInline muted />
      <div className="camara-barra">
        <span className={`insignia ${fallo ? 'error' : enDirecto ? 'directo' : conectado ? 'online' : 'offline'}`}>
          {fallo || (enDirecto ? '● EN DIRECTO' : estado)}
        </span>
        {fase === 'perdido' && (
          <button className="boton" onClick={() => enlaceRef.current?.reintentar()}>Reintentar</button>
        )}
        <button className="boton" onClick={cambiarCamara} disabled={!conectado}>
          🔄 {trasera ? 'Delantera' : 'Trasera'}
        </button>
      </div>
    </main>
  )
}
