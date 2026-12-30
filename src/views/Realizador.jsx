import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { crearSala, urlCamara, urlEspectador, explicarError } from '../net/peer.js'
import { Emisora, MAX_ESPECTADORES } from '../net/emisora.js'
import { Compositor } from '../realizacion/compositor.js'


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

export default function Realizador() {
  const [sala, setSala] = useState('') // id de la sala creada
  const [estado, setEstado] = useState('Creando la sala…') // El mensaje de estado situada en la parte superior

  const [hayError, setHayError] = useState(false)

  const [camaras, setCamaras] = useState([]) // Lista de cámaras conectadas [{ id, nombre, stream }]
  const [activa, setActiva] = useState(null) // id de la cámara en directo

  const qrRef = useRef(null)
  const canvasRef = useRef(null)

  const compositorRef = useRef(null)
  const [espectadores, setEspectadores] = useState(0) // Cuántos están viendo la emisión
  const [emisora] = useState(() => new Emisora({ alCambiar: setEspectadores })) // Reparte la salida entre los espectadores
  const datosRef = useRef(new Map()) // Asocia cada id de cámara con su canal de datos
  const contadorRef = useRef(0) // Contador para ir nombrando las cámaras que llegan
  const activaRef = useRef(null) // Guarda el id de la cámara en directo actual

  // Usamos la cámara seleccionada o, si no hay ninguna, la primera cámara disponible
  const enDirectoId = camaras.some((c) => c.id === activa) ? activa : (camaras[0]?.id ?? null)
  // Obtener el objeto de la cámara activa
  const camaraActiva = camaras.find((c) => c.id === enDirectoId)

  useEffect(() => {
    // Crear e iniciar una instancia de Compositor
    const compositor = new Compositor(canvasRef.current, { fps: 30 })
    compositorRef.current = compositor
    compositor.iniciar()
    emisora.setSalida(compositor.stream) // Lo que se ve en el canvas es lo que se emite

    // Cuando cierra o desmonta el componente
    return () => {
      compositor.detener() // Detiene el Compositor
      // Borra la referencia de compositor
      if (compositorRef.current === compositor) compositorRef.current = null
    }
  }, [emisora])

  useEffect(() => {
    const compositor = compositorRef.current // Obtener el compositor
    if (!compositor) return

    // Creamos un conjunto con los id de todas las cámaras conectadas
    const idsActuales = new Set(camaras.map((c) => c.id))

    // Recorremos y registramos todas las cámaras del estado de React
    for (const camara of camaras) {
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

  useEffect(() => {
    // Crear un objeto peer que nos permite gestionar las conexiones
    const peer = crearSala()

    // Se ejecuta cuando PeerJS haya abierto correctamente la conexión
    peer.on('open', (id) => {
      setSala(id)
      setHayError(false)
      setEstado('Sala abierta. Escanea el QR con los móviles de la grada.')
    })

    // Se ejecuta cada vez que otro dispositivo intenta conectar
    peer.on('call', (call) => {
      // Si la conexión no es de tipo cámara, ignoramos esta llamada
      if (call.metadata?.tipo !== 'camara') return

      call.answer() // Aceptar la llamada

      // Se ejecuta cuando recibimos el stream multimedia
      call.on('stream', (stream) => {
        // Actualizar la lista de cámaras
        setCamaras((prev) => {
          // Comprobar si la cámara que conecta ya está registrada
          if (prev.some((c) => c.id === call.peer)) return prev // Devolvemos directamente sin registrar otra vez

          contadorRef.current += 1 // Incrementar el contador

          // Añadir la nueva cámara
          return [...prev, { id: call.peer, nombre: `Cam ${contadorRef.current}`, stream }]
        })
      })

      // La función local para eliminar una cámara del array cuando se desconecta
      const quitar = () => {
        // Actualizar la cámara, conservar todas cuyo id sea diferente del id de la cámara desconectada
        setCamaras((prev) => prev.filter((c) => c.id !== call.peer))
      }

      // Ejecutamos la función de quitar() cuando detectamos el cierre o errores de la llamada
      call.on('close', quitar)
      call.on('error', quitar)
    })

    // Se ejecuta cuando un dispositivo envia mensajes y datos
    peer.on('connection', (conn) => {
      if (conn.metadata?.tipo === 'espectador') {
        emisora.atender(peer, conn)
        return
      }
      if (conn.metadata?.tipo !== 'camara') return // Comprobar el tipo de conexión

      // Esperar a que la conexión esté abierta
      conn.on('open', () => {
        datosRef.current.set(conn.peer, conn) // Guardamos el canal de datos
        // Enviar un primer mensaje diciendole si está en directo o en espera (true/false)
        conn.send({ tipo: 'en-directo', valor: conn.peer === activaRef.current })
      })

      // Eliminar la conexión cuando se cierra el canal
      conn.on('close', () => datosRef.current.delete(conn.peer))
    })

    // Se ejecuta cuando hay cualquier problema
    peer.on('error', (err) => {
      setHayError(true)
      setEstado(explicarError(err))
    })

    // Cuando el usuario salga de la página, cierra la sala
    return () => peer.destroy()
  }, [emisora])

  // Dibujar el QR cuando ya tenemos sala
  useEffect(() => {
    // Si tenemos una sala y un canvas
    if (sala && qrRef.current) {
      // Generar el QR y dibujarlo dentro del canvas
      QRCode.toCanvas(qrRef.current, urlCamara(sala), { width: 180, margin: 1 })
    }
  }, [sala]) // Se ejecuta cada vez que cambia el id de la sala

  // Avisar a todas las cámaras de cuál está en directo
  useEffect(() => {
    activaRef.current = enDirectoId // Guardar el id de la cámara que actualmente está en directo

    // Recorrer todas las conexiones
    datosRef.current.forEach((conn, id) => {
      // Enviamos el mensaje si la conexión está abierta
      if (conn.open) conn.send({ tipo: 'en-directo', valor: id === enDirectoId })
    })
  }, [enDirectoId]) // Se ejecuta cada vez que cambia la cámara seleccionada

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
            <p className="contador-espectadores">
              👀 {espectadores} {espectadores === 1 ? 'espectador' : 'espectadores'}
              <span className="pequeno"> (máx. {MAX_ESPECTADORES})</span>
            </p>
            <button className="boton boton-secundario" onClick={() => navigator.clipboard.writeText(urlEspectador(sala))}>
              Copiar enlace para la familia
            </button>
          </>
        )}
      </aside>
    </main>
  )
}
