import { useSyncExternalStore } from 'react'

// Solo cuenta en pantallas táctiles: una ventana estrecha en el portátil
// también es «portrait», pero su webcam ya graba en horizontal.
const VERTICAL = '(orientation: portrait) and (pointer: coarse)'

function suscribir(avisar) {
  const consulta = window.matchMedia(VERTICAL)
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

/** ¿El móvil está en vertical? */
export function useVertical() {
  return useSyncExternalStore(suscribir, () => window.matchMedia(VERTICAL).matches)
}
