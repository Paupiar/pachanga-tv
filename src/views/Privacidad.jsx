// ─── /privacidad · Aviso de privacidad y consentimiento ─────────────────────
// Página informativa (rol D). Explica qué se hace con la cámara y el micro,
// qué datos técnicos viajan por la red y cómo se pide el consentimiento.
// ────────────────────────────────────────────────────────────────────────────
import { Link } from 'react-router-dom'

export default function Privacidad() {
  return (
    <main className="privacidad claro">
      <h1>Aviso de privacidad</h1>
      <p className="pequeno">Pachanga TV · Proyecto de la asignatura EDAMM (MUTAV, UPV)</p>

      <h2>Qué hace la app con la cámara y el micrófono</h2>
      <p>
        La cámara y el micrófono de los móviles de la grada, y el micrófono del
        comentarista, solo se usan para construir la retransmisión en directo. El vídeo y el audio
        viajan cifrados (WebRTC: DTLS-SRTP) entre los dispositivos que participan
        en la emisión y no se graban ni se almacenan en ningún servidor.
      </p>
      <p>
        La repetición guarda temporalmente los últimos segundos de cada cámara
        en la memoria del dispositivo del realizador y se borra al terminar o al
        salir de la página. Esa copia no sale del portátil.
      </p>

      <h2>Qué datos técnicos se comparten</h2>
      <p>
        Para establecer las conexiones se usa PeerJS (servidor de señalización)
        y servidores STUN/TURN de respaldo. Estos servidores pueden ver
        direcciones IP y metadatos técnicos de la conexión (necesarios para
        enrutar el vídeo), pero no el contenido de la imagen ni del sonido.
      </p>

      <h2>Consentimiento y menores</h2>
      <p>
        Antes de encender una cámara hay que confirmar que se tiene permiso de
        las personas que aparecen en la imagen, con especial atención a los
        menores. En la demo solo deben salir los miembros del equipo. Cualquier
        persona puede pedir que no se le grabe y basta con cerrar la página de la
        cámara para dejar de emitir.
      </p>

      <h2>Cómo se usa el enlace</h2>
      <p>
        El enlace para la familia (<code>/ver?sala=…</code>) da acceso a la
        emisión en directo de esa sala. Compártelo solo con personas de confianza
        y no lo publiques abiertamente.
      </p>

      <h2>Almacenamiento local</h2>
      <p>
        La app guarda en la sesión del navegador el código de la sala y el
        marcador para no perderlos al recargar. No hay cuentas, perfiles,
        cookies de seguimiento ni se guardan vídeos. También guarda en el
        dispositivo los archivos de la propia app (código, estilos e iconos) para
        abrir más rápido y poder instalarse.
      </p>

      <p>
        <Link className="boton" to="/">Volver al inicio</Link>
      </p>
    </main>
  )
}
