import { useEffect } from 'react'

/**
 * Evita que la pantalla se apague mientras `activa` sea true (Wake Lock API).
 * Si el móvil se bloquea solo, corta la cámara a mitad del partido.
 */
export function usePantallaEncendida(activa) {
  useEffect(() => {
    if (!activa) return
    let bloqueo = null
    let terminado = false

    async function pedir() {
      if (document.hidden) return
      try {
        const nuevo = await navigator.wakeLock.request('screen')
        if (terminado) nuevo.release()
        else bloqueo = nuevo
      } catch {
        // No disponible o con ahorro de batería: la pantalla se apagará como siempre
      }
    }

    // El navegador lo suelta al cambiar de app, así que se vuelve a pedir
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      terminado = true
      document.removeEventListener('visibilitychange', pedir)
      bloqueo?.release()
    }
  }, [activa])
}
