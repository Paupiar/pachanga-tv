// ─── /camara?sala=ID · Móvil en la grada ────────────────────────────────────
// Captura la cámara trasera y el micro, y los envía al realizador con PeerJS.
// Recibe por un canal de datos el aviso «EN DIRECTO». Solo se graba en
// horizontal: la emisión es 16:9 y un vídeo vertical perdería casi toda la imagen.
// ────────────────────────────────────────────────────────────────────────────
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { idDeCamara } from '../net/peer.js'
import { crearEnlace, MAX_INTENTOS } from '../net/enlace.js'
import { useVertical } from '../net/useVertical.js'
import Icono from '../ui/Icono.jsx'
import ZoomCamara from '../ui/ZoomCamara.jsx'
import { usePantallaEncendida } from '../ui/usePantallaEncendida.js'

// Android permite girar la pantalla desde la web si está a pantalla completa.
// El iPhone no: ahí se pide a la persona que gire el móvil.
async function ponerEnHorizontal() {
  try {
    await document.documentElement.requestFullscreen()
    await screen.orientation.lock('landscape')
  } catch {
    // No disponible en este navegador: se queda el aviso de girar
  }
}

// `environment` sin `exact`: en un móvil siempre da la trasera, y en un portátil,
// que no tiene, da la webcam para poder hacer pruebas.
function abrirCamara() {
  return navigator.mediaDevices.getUserMedia({
    // `zoom: true` pide permiso para el zoom; si la cámara no tiene, se ignora
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, zoom: true },
    audio: true,
  })
}

export default function Camara() {
  const [params] = useSearchParams()
  const sala = params.get('sala')

  const [empezado, setEmpezado] = useState(false)
  const [aceptado, setAceptado] = useState(false) // Consentimiento antes de abrir la cámara
  const [estado, setEstado] = useState('Pulsa «Empezar» para conectar')
  const [fase, setFase] = useState('conectando') // Fases de net/enlace.js
  const conectado = fase === 'conectado'
  const [fallo, setFallo] = useState('') // Problema con la cámara del móvil
  const [enDirecto, setEnDirecto] = useState(false)
  const [pistaVideo, setPistaVideo] = useState(null) // La que se está enviando, para el zoom

  // La cámara no se abre hasta que el móvil está en horizontal. Una vez abierta,
  // si se gira un momento no se corta la emisión: solo se tapa con el aviso.
  const vertical = useVertical()
  const [abierta, setAbierta] = useState(false)
  if (empezado && !vertical && !abierta) setAbierta(true)
  usePantallaEncendida(abierta)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const enlaceRef = useRef(null)
  const callRef = useRef(null)
  const recuperandoRef = useRef(false)

  const vigilar = useEffectEvent(vigilarPistas)

  useEffect(() => {
    if (!abierta || !sala) return
    let cancelado = false

    async function iniciar() {
      try {
        setEstado('Abriendo la cámara…')
        const stream = await abrirCamara()
        if (cancelado) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream
        videoRef.current.srcObject = stream
        vigilar(stream)
        setPistaVideo(stream.getVideoTracks()[0])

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
  }, [abierta, sala])

  // Cambia las pistas que se están enviando sin cortar la llamada (replaceTrack)
  async function sustituirPistas(nuevas) {
    const actuales = streamRef.current.getTracks()
    const emisores = callRef.current?.peerConnection?.getSenders() ?? []
    for (const pista of nuevas) {
      // Un sender conserva su pista aunque haya terminado, así se le reconoce
      await emisores.find((s) => s.track?.kind === pista.kind)?.replaceTrack(pista)
    }
    const tipos = nuevas.map((t) => t.kind)
    actuales.filter((t) => tipos.includes(t.kind)).forEach((t) => t.stop())
    // Un MediaStream nuevo: Safari no refresca la vista previa si es el mismo objeto
    const stream = new MediaStream([...actuales.filter((t) => !tipos.includes(t.kind)), ...nuevas])
    streamRef.current = stream
    videoRef.current.srcObject = stream
    vigilarPistas(stream)
    setPistaVideo(stream.getVideoTracks()[0])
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
      const nuevo = await abrirCamara()
      await sustituirPistas(nuevo.getTracks())
    } catch (err) {
      console.error(err)
      setFallo('La cámara se ha parado. Recarga la página')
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

  if (!sala) {
    return (
      <main className="centrado claro">
        <h1>Falta la sala</h1>
        <p>Abre esta página escaneando el QR del realizador.</p>
        <Link className="boton" to="/">Volver al inicio</Link>
      </main>
    )
  }

  if (!empezado) {
    return (
      <main className="centrado claro camara-previa">
        <div>
          <h1><Icono nombre="movil" /> Cámara de Pachanga TV</h1>
          <p>
            Vas a emitir imagen y sonido en directo para la sala <code>{sala}</code>.
          </p>
          <p className="aviso">
            Asegúrate de tener permiso de las personas que salgan en la imagen,
            sobre todo si hay menores. La app no guarda el vídeo en ningún servidor:
            las cámaras viajan directamente al realizador.
          </p>
        </div>
        <div>
          <label className="consentimiento">
            <input
              type="checkbox"
              checked={aceptado}
              onChange={(e) => setAceptado(e.target.checked)}
            />
            <span>
              He leído el{' '}
              <Link to="/privacidad" target="_blank" rel="noreferrer">
                aviso de privacidad
              </Link>{' '}
              y tengo permiso de las personas que aparecen en cámara.
            </span>
          </label>
          <p><Icono nombre="girar" /> Pon el móvil en horizontal.</p>
          <button
            className="boton boton-grande"
            onClick={() => { setEmpezado(true); ponerEnHorizontal() }}
            disabled={!aceptado}
          >
            Empezar
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="camara">
      <video ref={videoRef} className="camara-video" autoPlay playsInline muted />
      {pistaVideo && <ZoomCamara pista={pistaVideo} />}
      <div className="camara-barra">
        <span className={`insignia ${fallo ? 'error' : enDirecto ? 'directo' : conectado ? 'online' : 'offline'}`}>
          {fallo || (enDirecto ? '● EN DIRECTO' : estado)}
        </span>
        {fase === 'perdido' && (
          <button className="boton" onClick={() => enlaceRef.current?.reintentar()}>Reintentar</button>
        )}
      </div>
      {vertical && (
        <div className="camara-girar" role="alert">
          <span className="camara-girar-icono" aria-hidden="true"><Icono nombre="movil" /></span>
          <h1>Gira el móvil</h1>
          <p>Solo se puede grabar en horizontal.</p>
          <p className="pequeno">¿No gira? Quita el bloqueo de rotación del móvil.</p>
        </div>
      )}
    </main>
  )
}
