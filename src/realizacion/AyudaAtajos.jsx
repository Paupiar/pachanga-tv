// ─── realizacion/AyudaAtajos.jsx · Rol B (Realización) ──────────────────────
// Desplegable que enseña los atajos con la misma forma que tienen en el
// teclado. Agrupar las teclas por posición es más fácil de recordar que una
// lista larga: los puntos forman un bloque de 2×2 y el resto los rodea.
// ────────────────────────────────────────────────────────────────────────────

import Icono from '../ui/Icono.jsx'

// Cada fila ocupa las columnas físicas Q-A-Z, W-S-X, E-D-C y R-F-V.
// `null` deja un hueco para que las teclas queden alineadas como en el teclado.
const FILAS = [
  [
    null,
    null,
    { tecla: 'E', texto: 'Estadísticas' },
    { tecla: 'R', texto: 'Repetición' },
  ],
  [
    { tecla: 'A', texto: 'Micro' },
    { tecla: 'S', texto: 'Cerrar set' },
    { tecla: 'D', texto: '+1 local', tipo: 'suma' },
    { tecla: 'F', texto: '+1 visitante', tipo: 'suma' },
  ],
  [
    null,
    null,
    { tecla: 'C', texto: '−1 local', tipo: 'resta' },
    { tecla: 'V', texto: '−1 visitante', tipo: 'resta' },
  ],
]

const CAMARAS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

function Tecla({ tecla, texto, tipo = '' }) {
  return (
    <div className={`atajo-tecla ${tipo}`}>
      <kbd>{tecla}</kbd>
      <span>{texto}</span>
    </div>
  )
}

export default function AyudaAtajos({ futsal }) {
  return (
    <details className="ayuda-atajos">
      <summary><Icono nombre="teclado" /> Atajos de teclado</summary>

      <div className="ayuda-cuerpo">
        <div className="atajos-diagrama">
          <div className="atajos-camaras">
            <span className="atajos-camaras-texto">Cámaras</span>
            <span className="atajos-camaras-teclas">
              {CAMARAS.map((n) => <kbd key={n}>{n}</kbd>)}
            </span>
          </div>

          <div className="atajos-teclado" aria-label="Zona izquierda del teclado">
            {FILAS.map((fila, i) => (
              <div key={i} className="atajos-fila">
                {fila.map((tecla, j) => (
                  tecla
                    ? <Tecla key={tecla.tecla} {...tecla} texto={futsal && tecla.tecla === 'S' ? 'Reloj' : tecla.texto} />
                    : <span key={j} className="atajo-hueco" aria-hidden="true" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </details>
  )
}
