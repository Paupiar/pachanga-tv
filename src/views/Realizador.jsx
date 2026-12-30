import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { urlCamara, urlEspectador } from '../net/peer.js'
import { MAX_ESPECTADORES } from '../net/emisora.js'
import { useSala } from '../net/useSala.js'
import { Compositor } from '../realizacion/compositor.js'
import { crearPintorMarcador } from '../realizacion/marcador.js'
import { ESTADISTICAS_MS, pintarEstadisticas } from '../realizacion/estadisticas.js'
import { useMarcador } from '../realizacion/useMarcador.js'
import { useRepeticion } from '../replay/useRepeticion.js'
import PanelMarcador from '../realizacion/PanelMarcador.jsx'
import { useMezclador } from '../audio/useMezclador.js'
import PanelAudio from '../audio/PanelAudio.jsx'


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
  const [marcador, enviarMarcador] = useMarcador()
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

  // Dibujar el QR cuando ya tenemos sala
  useEffect(() => {
    // Si tenemos una sala y un canvas
    if (sala && qrRef.current) {
      // Generar el QR y dibujarlo dentro del canvas
      QRCode.toCanvas(qrRef.current, urlCamara(sala), { width: 180, margin: 1 })
    }
  }, [sala]) // Se ejecuta cada vez que cambia el id de la sala

  return (
    <main className="realizador">
      <header className="barra-superior">
        <h1>🎬 Pachanga TV · Realización</h1>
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
            <button className="boton boton-grande" onClick={volver}>■ Volver al directo</button>
          ) : (
            <button className="boton boton-grande" onClick={() => repetir(camaraActiva)} disabled={!camaraActiva}>
              ⟲ REPETICIÓN
            </button>
          )}
          {aviso && <span className="pequeno" role="status">{aviso}</span>}
        </div>
      </section>

      <section className="camaras">
        <h2>Cámaras ({camaras.filter((c) => c.conectada).length})</h2>
        <div className="camaras-lista">
          {camaras.map((c) => (
            <div key={c.id} className="miniatura-caja">
              <button
                className={`miniatura ${c.id === enDirectoId ? 'en-directo' : ''} ${c.conectada ? '' : 'caida'}`}
                onClick={() => elegirCamara(c.id)}
                disabled={!c.conectada}
              >
                <VideoStream stream={c.stream} />
                <span>{c.nombre}{c.conectada ? '' : ' · Reconectando…'}</span>
              </button>
              {c.conectada && (
                <button className="boton boton-secundario boton-repetir" onClick={() => repetir(c)} disabled={repitiendo}>
                  ⟲ Repetir {c.nombre}
                </button>
              )}
              {c.conectada && <Calidad datos={calidad.camaras[c.id]} />}
              {!c.conectada && (
                <button className="miniatura-quitar" onClick={() => quitarCamara(c.id)} aria-label={`Quitar ${c.nombre}`}>
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <aside className="lateral">
        <PanelMarcador
          marcador={marcador}
          enviar={enviarMarcador}
          alMostrarEstadisticas={() => setEstadisticasDesde(performance.now())}
        />
        <PanelAudio audio={audio} camaras={camaras} />
        <h2>Unir cámaras</h2>
        <canvas ref={qrRef} className="qr" />
        {sala && (
          <>
            <p className="pequeno">Sala: <code>{sala}</code></p>
            <button className="boton" onClick={() => navigator.clipboard.writeText(urlCamara(sala))}>
              Copiar enlace de cámara
            </button>
            <h2>Espectadores</h2>
            <p className="contador-espectadores">
              👀 {espectadores} {espectadores === 1 ? 'espectador' : 'espectadores'}
              <span className="pequeno"> (máx. {MAX_ESPECTADORES})</span>
            </p>
            {espectadores > 0 && (
              <p className="pequeno">Subida: {(calidad.subidaKbps / 1000).toFixed(1)} Mb/s</p>
            )}
            <button className="boton boton-secundario" onClick={() => navigator.clipboard.writeText(urlEspectador(sala))}>
              Copiar enlace para la familia
            </button>
          </>
        )}
      </aside>
    </main>
  )
}
