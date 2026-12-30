import { EQUIPOS, ganadorPartido, ganadorSet, numeroDeSet } from './marcador.js'

export default function PanelMarcador({ marcador, enviar, equipos = EQUIPOS, alMostrarEstadisticas }) {
  const set = ganadorSet(marcador)
  const partido = ganadorPartido(marcador)

  return (
    <section className="panel-marcador">
      <h2>Marcador · {partido ? 'Final' : `Set ${numeroDeSet(marcador)}`}</h2>
      {['local', 'visitante'].map((equipo) => {
        const { nombre, color } = equipos[equipo]
        const { puntos, sets } = marcador[equipo]
        return (
          <div key={equipo} className="fila-marcador" style={{ borderColor: color }}>
            <span className="fila-nombre">{nombre} <small>({sets})</small></span>
            <button className="boton boton-secundario" onClick={() => enviar({ tipo: 'resta', equipo })} disabled={puntos === 0} aria-label={`Restar un punto a ${nombre}`}>−1</button>
            <strong>{puntos}</strong>
            <button className="boton" onClick={() => enviar({ tipo: 'suma', equipo })} disabled={Boolean(partido)} aria-label={`Sumar un punto a ${nombre}`}>+1</button>
          </div>
        )
      })}
      {set && <p className="aviso-set" role="status">Set para {equipos[set].nombre}. ¿Lo cierras?</p>}
      {partido && <p className="aviso-set" role="status">Partido para {equipos[partido].nombre}</p>}
      {marcador.racha.puntos >= 3 && (
        <p className="pequeno racha">🔥 {marcador.racha.puntos} puntos seguidos de {equipos[marcador.racha.equipo].nombre}</p>
      )}
      <button className="boton boton-secundario" onClick={alMostrarEstadisticas}>📊 Mostrar estadísticas (5 s)</button>
      <div className="fila-botones">
        <button className="boton" onClick={() => enviar({ tipo: 'cerrar-set' })} disabled={!set}>Cerrar set</button>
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
