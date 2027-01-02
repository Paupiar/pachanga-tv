// ─── ui/instalar.js · Rol D (Producto) ──────────────────────────────────────
// Registra el service worker y guarda el aviso de instalación del navegador,
// que puede llegar antes de que React haya pintado la portada.
// Safari no avisa: en iPhone se instala desde Compartir → Añadir a inicio.
// ────────────────────────────────────────────────────────────────────────────
import { useSyncExternalStore } from 'react'

let aviso = null
const oyentes = new Set()

function cambiar(nuevo) {
  aviso = nuevo
  oyentes.forEach((avisar) => avisar())
}

export function prepararInstalacion() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // El botón lo ponemos nosotros en la portada
    cambiar(e)
  })
  window.addEventListener('appinstalled', () => cambiar(null))

  // En desarrollo no: serviría archivos viejos mientras se programa
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => console.warn('Sin service worker', err))
    })
  }
}

function suscribir(avisar) {
  oyentes.add(avisar)
  return () => oyentes.delete(avisar)
}

/** Función que abre el diálogo de instalación, o null si no se puede instalar. */
export function useInstalar() {
  const disponible = useSyncExternalStore(suscribir, () => aviso)
  if (!disponible) return null
  return async () => {
    cambiar(null) // El navegador solo deja usar cada aviso una vez
    await disponible.prompt()
  }
}
