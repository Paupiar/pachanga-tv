// ─── net/camaras.js · Rol A (Conexiones) ────────────────────────────────────
// Lista de cámaras de la sala y cuál está en directo, como reducer de React.
// Una cámara que se cae no se borra: se queda en gris esperando a que vuelva.
// ────────────────────────────────────────────────────────────────────────────

export const camarasVacias = {
  lista: [], // [{ id, peerId, nombre, stream, conectada }]
  activa: null, // id de la cámara en directo
  contador: 0, // para nombrarlas: Cam 1, Cam 2…
}

// La activa se mantiene mientras siga conectada. Si se cae, entra la primera
// disponible, y cuando vuelve NO le quita el directo a la que está saliendo.
function conActivaValida(estado) {
  const { lista, activa } = estado
  if (lista.some((c) => c.id === activa && c.conectada)) return estado
  return { ...estado, activa: lista.find((c) => c.conectada)?.id ?? null }
}

export function camarasReducer(estado, accion) {
  const { lista } = estado
  const cambiar = (nueva) => conActivaValida({ ...estado, lista: nueva })

  switch (accion.tipo) {
    case 'entra': {
      const datos = { peerId: accion.peerId, stream: accion.stream, conectada: true }
      if (lista.some((c) => c.id === accion.id)) {
        return cambiar(lista.map((c) => (c.id === accion.id ? { ...c, ...datos } : c)))
      }
      const contador = estado.contador + 1
      return conActivaValida({
        ...estado,
        contador,
        lista: [...lista, { id: accion.id, nombre: `Cam ${contador}`, ...datos }],
      })
    }
    // Se compara el peerId porque el aviso de caída de la conexión vieja puede
    // llegar después de que la cámara haya vuelto con una conexión nueva.
    case 'cae':
      return cambiar(lista.map((c) => (c.peerId === accion.peerId ? { ...c, conectada: false } : c)))
    case 'quita':
      return cambiar(lista.filter((c) => c.id !== accion.id))
    case 'elige':
      return lista.some((c) => c.id === accion.id && c.conectada)
        ? { ...estado, activa: accion.id }
        : estado
    default:
      return estado
  }
}
