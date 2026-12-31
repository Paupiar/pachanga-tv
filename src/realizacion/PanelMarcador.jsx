import { EQUIPOS, ganadorPartido, ganadorSet, nombreEquipo, numeroDeSet } from './marcador.js'

// Longitud máxima del nombre: cabe en el marcador del canvas sin apretarse.
const MAX_NOMBRE = 14

export default function PanelMarcador({ marcador, enviar, equipos = marcador.equipos ?? EQUIPOS, alMostrarEstadisticas }) {
  const set = ganadorSet(marcador)
  const partido = ganadorPartido(marcador)

  // Envía el cambio de nombre o color al reducer del marcador.
  const cambiarEquipo = (equipo, cambios) => enviar({ tipo: 'equipo', equipo, cambios })

  return (
    <section className="panel-marcador">
      <h2>Marcador · {partido ? 'Final' : `Set ${numeroDeSet(marcador)}`}</h2>

      {['local', 'visitante'].map((equipo) => {
        const { nombre, color } = equipos[equipo]
        const { puntos, sets } = marcador[equipo]
        const visible = nombreEquipo(equipos, equipo) // Si el nombre está vacío, «Local»/«Visitante»
        const lado = equipo === 'local' ? 'local' : 'visitante'
        // Atajos: D/F suman y C/V restan, en la misma columna del teclado
        const teclas = equipo === 'local' ? { suma: 'D', resta: 'C' } : { suma: 'F', resta: 'V' }

        return (
          <div key={equipo} className="equipo-marcador" style={{ borderLeftColor: color }}>
            {/* Color y nombre editables del equipo */}
            <div className="equipo-config">
              <input
                type="color"
                className="equipo-color"
                value={color}
                title="Color del equipo"
                aria-label={`Color de ${visible}`}
                onChange={(e) => cambiarEquipo(equipo, { color: e.target.value })}
              />
              <input
                type="text"
                className="equipo-nombre"
                value={nombre}
                maxLength={MAX_NOMBRE}
                placeholder={equipo === 'local' ? 'Equipo local' : 'Equipo visitante'}
                aria-label={`Nombre del equipo ${lado}`}
                onChange={(e) => cambiarEquipo(equipo, { nombre: e.target.value })}
              />
            </div>

            {/* Puntos y sets del equipo */}
            <div className="equipo-puntos">
              <button
                className="boton boton-secundario"
                onClick={() => enviar({ tipo: 'resta', equipo })}
                disabled={puntos === 0}
                aria-label={`Restar un punto a ${visible}`}
                title={`Atajo: ${teclas.resta}`}
              >
                −1
              </button>
              <strong>{puntos}</strong>
              <button
                className="boton"
                onClick={() => enviar({ tipo: 'suma', equipo })}
                disabled={Boolean(partido)}
                aria-label={`Sumar un punto a ${visible}`}
                title={`Atajo: ${teclas.suma}`}
              >
                +1
              </button>
              <small>{sets} {sets === 1 ? 'set' : 'sets'}</small>
            </div>
          </div>
        )
      })}

      {set && <p className="aviso-set" role="status">Set para {nombreEquipo(equipos, set)}. ¿Lo cierras?</p>}
      {partido && <p className="aviso-set" role="status">Partido para {nombreEquipo(equipos, partido)}</p>}
      {marcador.racha.puntos >= 3 && (
        <p className="pequeno racha">
          🔥 {marcador.racha.puntos} puntos seguidos de {nombreEquipo(equipos, marcador.racha.equipo)}
        </p>
      )}
      <button className="boton boton-secundario" onClick={alMostrarEstadisticas} title="Atajo: E">📊 Mostrar estadísticas (5 s)</button>
      <div className="fila-botones">
        <button className="boton" onClick={() => enviar({ tipo: 'cerrar-set' })} disabled={!set} title="Atajo: S">Cerrar set</button>
        <button
          className="boton boton-secundario"
          onClick={() => window.confirm('¿Poner el marcador a cero?') && enviar({ tipo: 'reiniciar' })}
        >
          A cero
        </button>
      </div>
    </section>
  )
}
