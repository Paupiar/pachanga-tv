// ─── net/useSala.js · Rol A (Conexiones) ────────────────────────────────────
// Todo lo que el realizador necesita de la red: crea la sala, recibe las
// cámaras, les avisa de «EN DIRECTO» y emite a los espectadores.
// ────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { crearPeer, explicarError, idDeSala, nuevoIdDeSala } from './peer.js'
import { Emisora } from './emisora.js'
import { camarasReducer, camarasVacias } from './camaras.js'
import { mantenerSenal, vigilar } from './enlace.js'
import { useCalidad } from './calidad.js'

const REINTENTO_MS = 3000
const MAX_ID_OCUPADO = 5

export function useSala() {
  const [sala, setSala] = useState('')
  const [estado, setEstado] = useState('Creando la sala…')
  const [hayError, setHayError] = useState(false)
  const [camaras, enviar] = useReducer(camarasReducer, camarasVacias)
  const [espectadores, setEspectadores] = useState(0)
  const [emisora] = useState(() => new Emisora({ alCambiar: setEspectadores }))

  const [llamadas] = useState(() => new Map()) // id de cámara -> llamada PeerJS
  const calidad = useCalidad(llamadas, emisora)

  const canalesRef = useRef(new Map()) // id de cámara -> canal de datos
  const activaRef = useRef(null)

  useEffect(() => {
    const canales = canalesRef.current
    let peer = null
    let reintento = null
    let idOcupado = 0
    let desmontado = false

    function atenderCamara(conn) {
      const id = conn.metadata.idCamara ?? conn.peer
      const caida = () => {
        if (canales.get(id) === conn) canales.delete(id)
        enviar({ tipo: 'cae', peerId: conn.peer })
      }
      let parar = null
      conn.on('open', () => {
        canales.set(id, conn)
        conn.send({ tipo: 'en-directo', valor: id === activaRef.current })
        parar = vigilar(conn, () => { caida(); conn.close() })
      })
      conn.on('close', () => { parar?.(); caida() })
    }

    function abrir() {
      const mio = crearPeer(idDeSala())
      peer = mio
      let abierta = false
      mantenerSenal(mio)

      mio.on('open', (id) => {
        abierta = true
        idOcupado = 0
        setSala(id)
        setHayError(false)
        setEstado('Sala abierta')
      })

      mio.on('call', (call) => {
        if (call.metadata?.tipo !== 'camara') return
        call.answer() // Solo recibimos: contestamos sin enviar nada
        const id = call.metadata.idCamara ?? call.peer
        const caida = () => {
          if (llamadas.get(id) === call) llamadas.delete(id)
          enviar({ tipo: 'cae', peerId: call.peer })
        }
        call.on('stream', (stream) => {
          llamadas.set(id, call)
          enviar({ tipo: 'entra', id, peerId: call.peer, stream })
        })
        call.on('close', caida)
        call.on('error', caida)
      })

      mio.on('connection', (conn) => {
        if (conn.metadata?.tipo === 'camara') atenderCamara(conn)
        if (conn.metadata?.tipo === 'espectador') emisora.atender(mio, conn)
      })

      mio.on('error', (err) => {
        // Un espectador o cámara que ya se ha ido no es un error de la sala
        if (err.type === 'peer-unavailable') return
        setHayError(true)
        setEstado(explicarError(err))

        // Al recargar, el servidor tarda unos segundos en liberar el id de la
        // sala. Se reintenta para que las cámaras puedan volver a la misma.
        if (err.type === 'unavailable-id' && !abierta) {
          idOcupado += 1
          if (idOcupado >= MAX_ID_OCUPADO) nuevoIdDeSala()
        }
      })

      // PeerJS destruye el peer si falla antes de abrirse: se crea otro
      mio.on('close', () => {
        if (!desmontado && peer === mio) reintento = setTimeout(abrir, REINTENTO_MS)
      })
    }

    abrir()
    const alSalir = () => { desmontado = true; peer?.destroy() }
    window.addEventListener('pagehide', alSalir)
    return () => {
      window.removeEventListener('pagehide', alSalir)
      desmontado = true
      clearTimeout(reintento)
      peer?.destroy()
    }
  }, [emisora, llamadas])

  // Avisar a todas las cámaras de cuál está en directo
  useEffect(() => {
    activaRef.current = camaras.activa
    canalesRef.current.forEach((conn, id) => {
      if (conn.open) conn.send({ tipo: 'en-directo', valor: id === camaras.activa })
    })
  }, [camaras.activa])

  const elegirCamara = useCallback((id) => enviar({ tipo: 'elige', id }), [])
  const quitarCamara = useCallback((id) => enviar({ tipo: 'quita', id }), [])

  return {
    sala,
    estado,
    hayError,
    camaras: camaras.lista,
    enDirectoId: camaras.activa,
    elegirCamara,
    quitarCamara,
    espectadores,
    emisora,
    calidad,
  }
}
