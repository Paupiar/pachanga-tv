import { useEffect, useState } from 'react'
import { EQUIPOS, fase, ganadorPartido, ganadorSet, nombreEquipo, numeroDeSet, textoReloj, tiempoRestante } from './marcador.js'

// Longitud máxima del nombre: cabe en el marcador del canvas sin apretarse.
const MAX_NOMBRE = 14

function Reloj({ marcador, enviar }) {
  const [ahora, actualizar] = useState(Date.now)
  const { fin, parte } = marcador
  const ms = tiempoRestante(marcador, ahora)
  const enMarcha = fin !== null && ms > 0

  // Solo se refresca el reloj del panel. El canvas calcula su propio tiempo.
  useEffect(() => {
    if (!enMarcha) return
    const id = setInterval(() => actualizar(Date.now()), 200)
    return () => clearInterval(id)
  }, [enMarcha])

  function terminarParte() {
    if (ms > 0 && !window.confirm(`¿Terminar la ${parte}.ª parte antes de llegar a 00:00?`)) return
    enviar({ tipo: parte === 1 ? 'segunda-parte' : 'finalizar' })
  }

  return (
    <>
      <div className="reloj-partido">
        <span>{fase(marcador, ms)}</span>
        <strong role="timer">{textoReloj(ms)}</strong>
      </div>
      <button className="boton" disabled={!ms} title="Atajo: S"
        onClick={() => enviar({ tipo: 'reloj', ahora: Date.now() })}>
        {enMarcha ? 'Pausar reloj' : 'Iniciar reloj'}
      </button>
      {!enMarcha && (parte === 1 || ms > 0) && (
        <button className="boton boton-secundario" onClick={terminarParte}>
          {parte === 1 ? 'Pasar a la 2.ª parte' : 'Finalizar partido'}
        </button>
      )}
    </>
  )
}

export default function PanelMarcador({ marcador, enviar, equipos = marcador.equipos ?? EQUIPOS, alMostrarEstadisticas }) {
  const futsal = marcador.deporte === 'futsal'
  const unidad = futsal ? 'gol' : 'punto'
  const set = ganadorSet(marcador)
  const partido = ganadorPartido(marcador)

  // Envía el cambio de nombre o color al reducer del marcador.
  const cambiarEquipo = (equipo, cambios) => enviar({ tipo: 'equipo', equipo, cambios })

  return (
    <section className="panel-marcador">
      <h2>Marcador{!futsal && (partido ? ' · Final' : ` · Set ${numeroDeSet(marcador)}`)}</h2>
      <select className="equipo-nombre" aria-label="Deporte" value={marcador.deporte}
        onChange={(e) => {
          if (window.confirm('¿Cambiar de deporte y reiniciar el partido? Se conservarán los nombres y colores.')) {
            enviar({ tipo: 'reiniciar', deporte: e.target.value })
          }
          e.target.blur()
        }}>
        <option value="futsal">Fútbol sala</option>
        <option value="voley">Vóley</option>
      </select>
      {futsal && <Reloj key={marcador.fin} marcador={marcador} enviar={enviar} />}
      {futsal && (
        <label className="pequeno">
          <input
            type="checkbox"
            checked={marcador.mostrarTiempo}
            onChange={(e) => {
              enviar({ tipo: 'mostrar-tiempo', visible: e.target.checked })
              e.target.blur() // Permite volver a usar S tras pulsar la casilla.
            }}
          /> Mostrar tiempo en la emisión
        </label>
      )}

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
                aria-label={`Restar un ${unidad} a ${visible}`}
                title={`Atajo: ${teclas.resta}`}
              >
                −1
              </button>
              <strong>{puntos}</strong>
              <button
                className="boton"
                onClick={() => enviar({ tipo: 'suma', equipo })}
                disabled={Boolean(partido)}
                aria-label={`Sumar un ${unidad} a ${visible}`}
                title={`Atajo: ${teclas.suma}`}
              >
                +1
              </button>
              <small>{futsal ? (puntos === 1 ? 'gol' : 'goles') : `${sets} ${sets === 1 ? 'set' : 'sets'}`}</small>
            </div>
          </div>
        )
      })}

      {set && <p className="aviso-set" role="status">Set para {nombreEquipo(equipos, set)}. ¿Lo cierras?</p>}
      {partido && <p className="aviso-set" role="status">Partido para {nombreEquipo(equipos, partido)}</p>}
      {!futsal && marcador.racha.puntos >= 3 && (
        <p className="pequeno racha">
          🔥 {marcador.racha.puntos} puntos seguidos de {nombreEquipo(equipos, marcador.racha.equipo)}
        </p>
      )}
      <button className="boton boton-secundario" onClick={alMostrarEstadisticas} title="Atajo: E">📊 Mostrar estadísticas (5 s)</button>
      <div className="fila-botones">
        {!futsal && <button className="boton" onClick={() => enviar({ tipo: 'cerrar-set' })} disabled={!set} title="Atajo: S">Cerrar set</button>}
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
