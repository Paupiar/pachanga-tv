import { Routes, Route, Link } from 'react-router-dom'
import Camara from './views/Camara.jsx'
import Realizador from './views/Realizador.jsx'
import Espectador from './views/Espectador.jsx'
import Privacidad from './views/Privacidad.jsx'
import { useInstalar } from './ui/instalar.js'
import Icono from './ui/Icono.jsx'

const PASOS = [
  { icono: 'qr', titulo: 'Escanea', texto: 'Cada móvil de la grada se une con un QR.' },
  { icono: 'camara', titulo: 'Realiza', texto: 'Elige el plano, suma goles y lanza repeticiones.' },
  { icono: 'compartir', titulo: 'Comparte', texto: 'La familia lo ve en directo con un enlace.' },
]

function Inicio() {
  const instalar = useInstalar()

  return (
    <main className="inicio claro">
      {/* Franja con las líneas de la pista, de adorno */}
      <svg className="inicio-pista" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M40 40H360V760H40ZM40 400H360M130 40a70 110 0 0 0 140 0M130 760a70 110 0 0 1 140 0" />
        <circle cx="200" cy="400" r="70" />
      </svg>
      <h1 className="logo">Pachanga TV</h1>
      <p className="lema">La tele de tu equipo, hecha con los móviles de la grada</p>
      <div className="inicio-botones">
        <Link className="boton boton-grande" to="/realizador"><Icono nombre="camara" /> Iniciar retransmisión</Link>
      </div>
      <ol className="pasos">
        {PASOS.map(({ icono, titulo, texto }) => (
          <li key={titulo}>
            <Icono nombre={icono} />
            <strong>{titulo}</strong>
            <span>{texto}</span>
          </li>
        ))}
      </ol>
      <p className="inicio-pie">
        {instalar && (
          <button className="boton boton-secundario" onClick={instalar}><Icono nombre="descargar" /> Instalar la app</button>
        )}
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
