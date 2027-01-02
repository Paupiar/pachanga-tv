import { useEffect, useState } from 'react'

const AVISO_MS = 2000

/** Botón que copia un texto y lo confirma unos segundos. */
export default function BotonCopiar({ texto, className = 'boton', children }) {
  const [resultado, setResultado] = useState('')

  useEffect(() => {
    if (!resultado) return
    const fin = setTimeout(() => setResultado(''), AVISO_MS)
    return () => clearTimeout(fin)
  }, [resultado])

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      setResultado('✓ Copiado')
    } catch {
      setResultado('No se ha podido copiar')
    }
  }

  return (
    <button className={className} onClick={copiar}>
      <span aria-live="polite">{resultado || children}</span>
    </button>
  )
}
