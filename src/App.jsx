import { Routes, Route, Link } from 'react-router-dom'
import Camara from './views/Camara.jsx'
import Realizador from './views/Realizador.jsx'
import Espectador from './views/Espectador.jsx'
import Privacidad from './views/Privacidad.jsx'
import { useInstalar } from './ui/instalar.js'

function Inicio() {
  const instalar = useInstalar()

  return (
    <main className="inicio">
      <h1>Pachanga TV</h1>
      <p className="lema">La tele de tu equipo, hecha con los móviles de la grada</p>
      <div className="inicio-botones">
        <Link className="boton boton-grande" to="/realizador">🎬 Soy el realizador</Link>
        <Link className="boton boton-grande boton-secundario" to="/ver">📺 Ver un partido</Link>
      </div>
      <p className="nota">
        ¿Vas a grabar desde la grada? Escanea el QR que te enseñe el realizador.
      </p>
      {instalar && (
        <button className="boton boton-secundario" onClick={instalar}>⬇ Instalar la app</button>
      )}
      <p className="inicio-pie">
        <Link to="/privacidad">Aviso de privacidad</Link>
      </p>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/camara" element={<Camara />} />
      <Route path="/realizador" element={<Realizador />} />
      <Route path="/ver" element={<Espectador />} />
      <Route path="/privacidad" element={<Privacidad />} />
      <Route path="*" element={<Inicio />} />
    </Routes>
  )
}
