// ─── /ver?sala=ID · Espectador en casa ──────────────────────────────────────
// Pendiente: tarjeta [A] «Enviar la salida del canvas a un espectador»
// y tarjeta [D] «Vista del espectador».
// ────────────────────────────────────────────────────────────────────────────
import { useSearchParams, Link } from 'react-router-dom'

export default function Espectador() {
  const [params] = useSearchParams()
  const sala = params.get('sala')

  return (
    <main className="centrado">
      <h1>📺 Pachanga TV</h1>
      {sala ? (
        <p>El partido de la sala <code>{sala}</code> empezará pronto.</p>
      ) : (
        <p>Abre el enlace que te ha pasado el realizador para ver el partido.</p>
      )}
      <Link className="boton" to="/">Volver al inicio</Link>
    </main>
  )
}
