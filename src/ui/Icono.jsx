// ─── ui/Icono.jsx · Rol D (Producto) ────────────────────────────────────────
// Iconos de línea de la app. Sustituyen a los emojis, que cada móvil dibuja a su
// manera. Toman el color y el tamaño del texto que los rodea.
// ────────────────────────────────────────────────────────────────────────────
const TRAZOS = {
  camara: 'M15 10l5-3v10l-5-3M3 7h12v10H3z',
  descargar: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  movil: 'M7 3h10v18H7zM11 18h2',
  girar: 'M3 9h18v10H3zM8 5a6 6 0 0 1 8 0M16 2v3h-3',
  tele: 'M3 8h18v12H3zM8 3l4 5 4-5',
  sonido: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  silencio: 'M4 9h4l5-4v14l-5-4H4zM17 10l4 4M21 10l-4 4',
  micro: 'M9 4h6v9H9zM5 11a7 7 0 0 0 14 0M12 18v3M8 21h8',
  teclado: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
  repetir: 'M4 12a8 8 0 1 0 3-6.2M4 4v5h5',
  parar: 'M6 6h12v12H6z',
  ojo: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  grafica: 'M4 20h16M6 20v-6M12 20V5M18 20v-9',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v.01M14 20h2M19 18v2h1',
  compartir: 'M8 12l8-5M8 12l8 5M6 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  racha: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-3-1-6 2-9.500z',
  cerrar: 'M6 6l12 12M18 6L6 18',
}

export default function Icono({ nombre }) {
  return (
    <svg className="icono" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  )
}
