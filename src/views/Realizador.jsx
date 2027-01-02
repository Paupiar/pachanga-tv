import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { urlCamara, urlEspectador } from '../net/peer.js'
import { MAX_ESPECTADORES } from '../net/emisora.js'
import { useSala } from '../net/useSala.js'
import { Compositor } from '../realizacion/compositor.js'
import { crearPintorMarcador, ganadorSet } from '../realizacion/marcador.js'
import { atajoDeTecla, esEscribiendo } from '../realizacion/atajos.js'
import AyudaAtajos from '../realizacion/AyudaAtajos.jsx'
import { ESTADISTICAS_MS, pintarEstadisticas } from '../realizacion/estadisticas.js'
import { GOL_MS, pintarGol } from '../realizacion/gol.js'
import { useMarcador } from '../realizacion/useMarcador.js'
import { useRepeticion } from '../replay/useRepeticion.js'
import PanelMarcador from '../realizacion/PanelMarcador.jsx'
import { useMezclador } from '../audio/useMezclador.js'
import PanelAudio from '../audio/PanelAudio.jsx'
import Icono from '../ui/Icono.jsx'
import BotonCopiar from '../ui/BotonCopiar.jsx'
import { usePantallaEncendida } from '../ui/usePantallaEncendida.js'


// La función que sirve para mostrar el video en directo dentro de las miniaturas de las cámaras
function VideoStream({ stream, className }) {
  const ref = useRef(null)

  useEffect(() => {
    // Compruba si la etiqueta <video> ya exista y el vídeo que está reproduciendo ahora no es el mismo stream
    // Si cumple las dos condiciones, asigna el nuevo vídeo a la etiqueta <video>
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream
  }, [stream])

  // Devuelve la etiqueta <video> con el nuevo contenido
  return <video ref={ref} className={className} autoPlay playsInline muted />
}

// Semáforo y datos de la conexión de una cámara (medidos en net/calidad.js)
function Calidad({ datos }) {
  if (!datos) return <p className="calidad">Midiendo…</p>
  return (
    <p className="calidad">
      <i className={`semaforo ${datos.color}`} role="img" aria-label={`Conexión: ${datos.color}`} />
      {datos.ancho}×{datos.alto} · {datos.fps} fps · {(datos.kbps / 1000).toFixed(1)} Mb/s
      <br />
      {datos.perdida.toFixed(1)} % perdidos{datos.ruta && ` · ${datos.ruta}`}
    </p>
  )
}

export default function Realizador() {
  // Si el portátil se suspende, se corta la emisión para todos
  usePantallaEncendida(true)

  // La red (sala, cámaras y espectadores) vive en net/useSala.js
  const {
    sala, estado, hayError, camaras, enDirectoId, elegirCamara, quitarCamara, espectadores, emisora,
    calidad,
  } = useSala()

  // Sonido de la emisión. Va antes que el compositor: su efecto usa mezclador.stream
  const audio = useMezclador(camaras, enDirectoId)
  const { mezclador } = audio

  const qrRef = useRef(null)
  const canvasRef = useRef(null)

  const compositorRef = useRef(null)
  const [marcador, enviarAlMarcador] = useMarcador()
  const [pintarMarcador] = useState(crearPintorMarcador)
  const { repetir, volver, repitiendo, aviso } = useRepeticion(compositorRef, camaras)

  // Obtener el objeto de la cámara activa
  const camaraActiva = camaras.find((c) => c.id === enDirectoId)

  useEffect(() => {
    // Crear e iniciar una instancia de Compositor
    const compositor = new Compositor(canvasRef.current, { fps: 30 })
    compositorRef.current = compositor
    compositor.iniciar()
    // Se emite lo que se ve en el canvas y lo que sale del mezclador
    emisora.setSalida(new MediaStream([
      ...(compositor.stream?.getVideoTracks() ?? []),
      ...mezclador.stream.getAudioTracks(),
    ]))

    // Cuando cierra o desmonta el componente
    return () => {
      compositor.detener() // Detiene el Compositor
      // Borra la referencia de compositor
      if (compositorRef.current === compositor) compositorRef.current = null
    }
  }, [emisora, mezclador])

  useEffect(() => {
    const compositor = compositorRef.current // Obtener el compositor
    if (!compositor) return

    // Creamos un conjunto con los id de todas las cámaras conectadas
    const conectadas = camaras.filter((c) => c.conectada)
    const idsActuales = new Set(conectadas.map((c) => c.id))

    // Recorremos y registramos todas las cámaras del estado de React
    for (const camara of conectadas) {
      compositor.setFuente(camara.id, camara.stream)
    }

    // Ahora recorremos los id de las cámaras que tienen almacenadas el compositor
    for (const id of compositor.idsFuentes()) {
      // Si algún id de cámara no está, significa que ha desconectado, lo quitamos
      if (!idsActuales.has(id)) compositor.quitarFuente(id)
    }
  }, [camaras]) // Se ejecuta cada vez que cambia la lista de cámaras (al entrar o salir)

  useEffect(() => {
    // Si el compositor existe, actualizamos el estado
    compositorRef.current?.setEstado({ camaraActivaId: enDirectoId })
  }, [enDirectoId]) // Se ejecuta cada vez que cambia enDirectoId

  // Pintar el marcador sobre el vídeo
  useEffect(() => {
    compositorRef.current?.setCapa('marcador', (ctx, w, _h, ahora) => pintarMarcador(ctx, w, ahora, marcador))
  }, [marcador, pintarMarcador])

  // Resumen del partido durante 5 s en la emisión (null = oculto)
  const [estadisticasDesde, setEstadisticasDesde] = useState(null)
  useEffect(() => {
    if (estadisticasDesde === null) return
    const compositor = compositorRef.current
    compositor?.setCapa('estadisticas', (ctx, w, h, ahora) => (
      pintarEstadisticas(ctx, w, h, ahora - estadisticasDesde, marcador)
    ))
    const fin = setTimeout(() => setEstadisticasDesde(null), estadisticasDesde + ESTADISTICAS_MS - performance.now())
    return () => {
      clearTimeout(fin)
      compositor?.setCapa('estadisticas', null)
    }
  }, [estadisticasDesde, marcador])

  // Animación de gol: { equipo, desde } mientras dura, o null
  const [gol, setGol] = useState(null)
  useEffect(() => {
    if (!gol) return
    const compositor = compositorRef.current
    compositor?.setCapa('gol', (ctx, w, h, ahora) => pintarGol(ctx, w, h, ahora - gol.desde, marcador, gol.equipo))
    const fin = setTimeout(() => setGol(null), gol.desde + GOL_MS - performance.now())
    return () => {
      clearTimeout(fin)
      compositor?.setCapa('gol', null)
    }
  }, [gol, marcador])

  // Todo lo que cambia el marcador (botones y atajos) pasa por aquí
  function enviarMarcador(accion) {
    enviarAlMarcador(accion)
    if (accion.tipo === 'suma' && marcador.deporte === 'futsal') {
      setGol({ equipo: accion.equipo, desde: performance.now() })
    } else if (accion.tipo === 'resta' || accion.tipo === 'reiniciar') {
      setGol(null) // Era un error: la celebración se corta
    }
  }

  // Dibujar el QR cuando ya tenemos sala
  useEffect(() => {
    // Si tenemos una sala y un canvas
    if (sala && qrRef.current) {
      // Generar el QR y dibujarlo dentro del canvas
      QRCode.toCanvas(qrRef.current, urlCamara(sala), { width: 180, margin: 1 })
    }
  }, [sala]) // Se ejecuta cada vez que cambia el id de la sala

  // ─── Atajos de teclado ────────────────────────────────────────────────────
  // Se registra un único oyente. useEffectEvent permite leer el estado más
  // reciente (marcador, cámaras, repetición…) sin volver a suscribirse.
  const alPulsarTecla = useEffectEvent((e) => {
    // Si se está escribiendo (nombre de equipo, fader…), la tecla es para el campo
    if (esEscribiendo(e.target)) return
    const atajo = atajoDeTecla(e)
    if (!atajo) return

    switch (atajo.tipo) {
      case 'camara': {
        const camara = camaras[atajo.numero - 1]
        if (!camara?.conectada) return
        e.preventDefault()
        elegirCamara(camara.id)
        break
      }
      case 'suma':
      case 'resta':
        e.preventDefault()
        enviarMarcador({ tipo: atajo.tipo, equipo: atajo.equipo })
        break
      case 'reloj-o-set':
        if (marcador.deporte === 'futsal') {
          e.preventDefault()
          enviarMarcador({ tipo: 'reloj', ahora: Date.now() })
          break
        }
        if (!ganadorSet(marcador)) return
        e.preventDefault()
        enviarMarcador({ tipo: 'cerrar-set' })
        break
      case 'estadisticas':
        e.preventDefault()
        setEstadisticasDesde(performance.now())
        break
      case 'repetir':
        // La misma tecla inicia la repetición o vuelve al directo
        if (repitiendo) {
          e.preventDefault()
          volver()
        } else if (camaraActiva?.conectada) {
          e.preventDefault()
          repetir(camaraActiva)
        }
        break
      case 'silencio':
        if (audio.estado.micro !== 'encendido') return
        e.preventDefault()
        mezclador.silenciar(!audio.estado.silenciado)
        break
    }
  })

  useEffect(() => {
    const oyente = (e) => alPulsarTecla(e)
    window.addEventListener('keydown', oyente)
    return () => window.removeEventListener('keydown', oyente)
  }, [])

  return (
    <main className="realizador">
      <header className="barra-superior">
        <h1><span className="logo">Pachanga TV</span> Realización</h1>
        <span className={`insignia ${hayError ? 'error' : sala ? 'online' : 'offline'}`}>{estado}</span>
      </header>

      <section className="monitor">
        <h2>Salida ({camaraActiva ? camaraActiva.nombre : 'sin cámara'})</h2>
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="monitor-video monitor-canvas"
        />
        <div className="repeticion">
          {repitiendo ? (
            <button className="boton boton-grande" onClick={volver} title="Atajo: R"><Icono nombre="parar" /> Volver al directo</button>
          ) : (
            <button className="boton boton-grande" onClick={() => repetir(camaraActiva)} disabled={!camaraActiva} title="Atajo: R">
              <Icono nombre="repetir" /> REPETICIÓN
            </button>
          )}
          {aviso && <span className="pequeno" role="status">{aviso}</span>}
        </div>

        <AyudaAtajos futsal={marcador.deporte === 'futsal'} />
      </section>

      <section className="camaras">
        <h2>Cámaras ({camaras.filter((c) => c.conectada).length})</h2>
        <div className="camaras-lista">
          {camaras.map((c, i) => (
            <div key={c.id} className="miniatura-caja">
              <button
                className={`miniatura ${c.id === enDirectoId ? 'en-directo' : ''} ${c.conectada ? '' : 'caida'}`}
                onClick={() => elegirCamara(c.id)}
                disabled={!c.conectada}
                title={i < 9 ? `Atajo: ${i + 1}` : undefined}
              >
                <VideoStream stream={c.stream} />
                <span>
                  {i < 9 && <kbd>{i + 1}</kbd>} {c.nombre}{c.conectada ? '' : ' · Reconectando…'}
                </span>
              </button>
              {c.conectada && (
                <button className="boton boton-secundario boton-repetir" onClick={() => repetir(c)} disabled={repitiendo}>
                  <Icono nombre="repetir" /> Repetir {c.nombre}
                </button>
              )}
              {c.conectada && <Calidad datos={calidad.camaras[c.id]} />}
              {!c.conectada && (
                <button className="miniatura-quitar" onClick={() => quitarCamara(c.id)} aria-label={`Quitar ${c.nombre}`}>
                  <Icono nombre="cerrar" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="unir">
          <h2>Unir cámaras</h2>
          <canvas ref={qrRef} className="qr" />
          {sala && (
            <>
              <p className="pequeno">Sala: <code>{sala}</code></p>
              <BotonCopiar className="boton boton-secundario" texto={urlCamara(sala)}>
                Copiar enlace de cámara
              </BotonCopiar>
            </>
          )}
        </div>
      </section>

      <aside className="lateral">
        <PanelMarcador
          marcador={marcador}
          enviar={enviarMarcador}
          alMostrarEstadisticas={() => setEstadisticasDesde(performance.now())}
        />
        <PanelAudio audio={audio} camaras={camaras} />
        {sala && (
          <>
            <h2>Espectadores</h2>
            <p className="contador-espectadores">
              <Icono nombre="ojo" /> {espectadores} {espectadores === 1 ? 'espectador' : 'espectadores'}
              <span className="pequeno"> (máx. {MAX_ESPECTADORES})</span>
            </p>
            {espectadores > 0 && (
              <p className="pequeno">Subida: {(calidad.subidaKbps / 1000).toFixed(1)} Mb/s</p>
            )}
            <BotonCopiar className="boton boton-secundario" texto={urlEspectador(sala)}>
              Copiar enlace para la familia
            </BotonCopiar>
          </>
        )}
        <p className="pequeno">
          <Link to="/privacidad" target="_blank" rel="noreferrer">Aviso de privacidad</Link>
        </p>
      </aside>
    </main>
  )
}
